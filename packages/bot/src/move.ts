// Send moves through a running seat, or try them on the view without sending.
//
//   tsx src/move.ts [--dir seat] [--dry] '<moves in Notation, one per line>'
//   tsx src/move.ts [--dir seat] [--dry] '<Move or [Move, ...] as JSON>'
//   tsx src/move.ts [--dir seat] --view      print the current view
//   tsx src/move.ts [--dir seat] --wait      wait until I must act, print the view
//
// A move in Notation is the first line of its record, an Action with its
// Participants line after it, the starter first, see meta/Notation.md Reading:
//   Takeoff: S2m -> S21u1
//   Explore: S12o3
//   S2s@Hand:Explore + S1m@Hand:1r
// --dry applies the moves to the saved view with the engine: it shows the rule
// a move breaks or the view after it; Explore and Draw show placeholders there,
// and an End turn may report a false game over: the view hides own Reserve Heroes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { apply, type Move, readMoves, type State, type View } from '@8bitgalaxy/engine';
import { render } from './render';

const args = process.argv.slice(2);
const i = args.indexOf('--dir');
const dir = i >= 0 ? args.splice(i, 2)[1] : 'seat';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const view = (): View => JSON.parse(readFileSync(join(dir, 'view.json'), 'utf8'));
const status = () => (existsSync(join(dir, 'status')) ? readFileSync(join(dir, 'status'), 'utf8').split(' ')[0] : 'none');

if (args.includes('--view')) {
  console.log(readFileSync(join(dir, 'view.txt'), 'utf8'));
} else if (args.includes('--wait')) {
  while (status() !== 'act' && status() !== 'over') await sleep(1000);
  console.log(readFileSync(join(dir, 'view.txt'), 'utf8'));
} else {
  const dry = args.includes('--dry');
  const text = args.find((a) => !a.startsWith('--'));
  if (!text) throw new Error('give moves in Notation, as `Takeoff: S2m -> S21u1`');
  let moves: Move[];
  if (/^\s*[[{]/.test(text)) {
    const data = JSON.parse(text);
    moves = Array.isArray(data) ? data : [data];
  } else {
    try {
      moves = readMoves(view(), view().viewer!, text);
    } catch (e) {
      console.log(`not read: ${(e as Error).message}`);
      process.exit(1);
    }
  }
  if (dry) {
    let v = view();
    let s: State = v;
    for (const m of moves) {
      const res = apply(s, v.viewer!, m);
      if (!res.ok) {
        console.log(`${m.type}: ${res.error}`);
        process.exit(1);
      }
      s = res.state;
      console.log(`${m.type}: ok`);
    }
    v = { ...(s as View), viewer: v.viewer, undoable: 0, redoable: 0 };
    console.log(render(v));
  } else {
    const name = `${Date.now()}.json`;
    writeFileSync(join(dir, 'inbox', name), JSON.stringify(moves));
    const out = join(dir, 'outbox', name);
    for (let t = 0; t < 600 && !existsSync(out); t++) await sleep(100);
    if (!existsSync(out)) throw new Error('no reply from the seat: is it running?');
    for (const r of JSON.parse(readFileSync(out, 'utf8'))) console.log(`${r.move ?? ''}: ${r.error ?? 'ok'}`);
    await sleep(300);
    console.log(readFileSync(join(dir, 'view.txt'), 'utf8'));
  }
}
