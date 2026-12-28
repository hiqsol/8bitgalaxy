// A seat at an online duel for a player outside the browser, e.g. an AI:
// keeps the connection, writes the view to files, sends moves from an inbox.
//
//   tsx src/seat.ts <roomId | new> [--name Claude] [--first] [--opening 'Warp Wake' | opening.json] [--scenario duel | galaxy] [--dir seat] [--server ws://localhost:2567]
//
// --opening: a named Opening of rules/Opening.md or a JSON file of one, else the random deal.
// --scenario: of a `new` room, the Duel by default, see rules/Scenario.md.
//
// Files in --dir: token to take the seat back after a drop; view.json and
// view.txt after every update; status, the line `act`, `wait` or `over`; a
// move is a JSON file put in inbox/, a Move or an array of Moves, its result
// lands in outbox/ under the same name.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Move, Opening, ScenarioId, View } from '@8bitgalaxy/engine';
import { Client, type Room } from '@colyseus/sdk';
import { colorEntry } from './color';
import { mustAct, render } from './render';

function flag(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
}

const roomId = process.argv[2];
if (!roomId || roomId.startsWith('--')) {
  console.error("usage: seat.ts <roomId | new> [--name Claude] [--first] [--opening 'Warp Wake' | opening.json] [--scenario duel | galaxy] [--dir seat] [--server ws://localhost:2567]");
  process.exit(2);
}
const name = flag('name', 'Claude')!;
const dir = flag('dir', 'seat')!;
const server = flag('server', 'ws://localhost:2567')!;
const first = process.argv.includes('--first');
const scenario = flag('scenario') as ScenarioId | undefined;
const openingArg = flag('opening');
const opening: Opening | undefined = openingArg?.endsWith('.json') ? JSON.parse(readFileSync(openingArg, 'utf8')) : openingArg ? { name: openingArg } : undefined;
for (const d of ['inbox', 'outbox']) mkdirSync(join(dir, d), { recursive: true });

const client = new Client(server);
const tokenFile = join(dir, 'token');

/** Take back the seat of a dropped connection: a fresh join is refused while the room holds it */
async function reconnect(): Promise<Room | null> {
  if (roomId === 'new' || !existsSync(tokenFile)) return null;
  const token = readFileSync(tokenFile, 'utf8').trim();
  if (!token.startsWith(`${roomId}:`)) return null;
  try {
    return await client.reconnect(token);
  } catch {
    return null;
  }
}

// `new` creates a room for the rival to join
const room: Room =
  (await reconnect()) ?? (roomId === 'new' ? await client.create('duel', { name, first, opening, scenario }) : await client.joinById(roomId, { name, first, opening }));
writeFileSync(tokenFile, room.reconnectionToken);
console.log(`joined ${room.roomId} as ${name}`);
let seq = 0;
/** the records the terminal has shown: a person watching sees the new ones in color */
let logged = -1;

room.onMessage('lobby', (lobby: { players: string[] }) => console.log(`lobby: ${lobby.players.join(', ')}`));
room.onMessage('view', (view: View) => {
  seq++;
  writeFileSync(join(dir, 'view.json'), JSON.stringify(view));
  writeFileSync(join(dir, 'view.txt'), render(view));
  const status = view.winner ? 'over' : mustAct(view) ? 'act' : 'wait';
  writeFileSync(join(dir, 'status'), `${status} ${seq} ${view.turn.number}\n`);
  console.log(`view ${seq}: turn ${view.turn.number}, ${status}`);
  if (process.stdout.isTTY) {
    // the first view shows the last few records, an undo shortens the log
    const from = logged < 0 ? Math.max(0, view.log.length - 5) : Math.min(logged, view.log.length);
    for (const e of view.log.slice(from)) console.log(colorEntry(view, e).map((l) => `  ${l}`).join('\n'));
    logged = view.log.length;
  }
});
room.onDrop(() => console.log('connection lost, reconnecting'));
room.onReconnect(() => {
  writeFileSync(tokenFile, room.reconnectionToken);
  console.log('reconnected');
});
room.onLeave((code: number) => {
  console.log(`left the room: ${code}`);
  process.exit(0);
});

let busy = false;
setInterval(async () => {
  if (busy) return;
  const files = readdirSync(join(dir, 'inbox')).filter((f) => f.endsWith('.json')).sort();
  if (!files.length) return;
  busy = true;
  for (const f of files) {
    const path = join(dir, 'inbox', f);
    let moves: Move[];
    try {
      const data = JSON.parse(readFileSync(path, 'utf8'));
      moves = Array.isArray(data) ? data : [data];
    } catch (e) {
      writeFileSync(join(dir, 'outbox', f), JSON.stringify([{ error: `bad JSON: ${(e as Error).message}` }]));
      renameSync(path, `${path}.done`);
      continue;
    }
    const results: { move: string; error: string | null }[] = [];
    for (const move of moves) {
      const error = ((await room.request('move', move)) as string | null) ?? null;
      results.push({ move: move.type, error });
      if (error) break;
    }
    renameSync(path, `${path}.done`);
    // the views of the moves arrive before the replies
    writeFileSync(join(dir, 'outbox', f), JSON.stringify(results));
    console.log(`${f}: ${results.map((r) => `${r.move} ${r.error ?? 'ok'}`).join(', ')}`);
  }
  busy = false;
}, 300);
