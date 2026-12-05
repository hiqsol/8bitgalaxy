// A game session: hot-seat on this device, or online through the server.
// Components read `game.view` and call `send(move)`, the same for both.
import { actingPlayer, apply, createGame, type Move, type Opening, type PlayerId, type State, type View, viewFor } from '@8bitgalaxy/engine';
import { markRaw, reactive } from 'vue';
import { connectOnline, type Online, reconnectRoom } from './online';

const SAVE = '8bitgalaxy.local';
/** this tab plays the saved local game: a reload resumes it, Leave forgets it */
const PLAYING = '8bitgalaxy.playing';

export const game = reactive({
  kind: null as null | 'local' | 'online',
  view: null as View | null,
  /** whose eyes: the hot-seat player to act, or this online player */
  seat: null as PlayerId | null,
  error: '',
  /** hot-seat: the screen is covered until the next player is ready */
  cover: false,
  /** hot-seat: the cover came from a move on this screen, Cancel takes it back */
  cancelable: false,
  /** hot-seat: no secrets, both Hands and Hidden cards are open */
  openHands: false,
  roomId: '',
  status: '',
});

let local: State | null = null;
/** hot-seat: the state before the move that passed the screen, for Cancel */
let beforeCover: State | null = null;
let online: Online | null = null;

function refresh(): void {
  if (!local) return;
  const seat = game.seat!;
  // views are replaced, never changed: not deeply reactive
  game.view = markRaw(
    game.openHands ? { ...structuredClone(local), viewer: seat, undoable: local.undo.length, redoable: local.redo?.length ?? 0, undo: [], redo: [] } : viewFor(local, seat),
  );
}

function save(): void {
  try {
    localStorage.setItem(SAVE, JSON.stringify({ state: local, openHands: game.openHands }));
  } catch {
    // storage may be blocked, the game goes on
  }
}

/** A hot-seat game; a broken Opening is shown as the error, no game starts */
export function startLocal(names: [string, string], openHands: boolean, seed = Date.now(), openings: (Opening | undefined)[] = []): void {
  try {
    local = createGame({ seed, players: names.map((name, i) => ({ name, opening: openings[i] })) });
  } catch (e) {
    game.error = (e as Error).message;
    return;
  }
  openLocal(openHands);
}

function openLocal(openHands: boolean): void {
  game.kind = 'local';
  game.openHands = openHands;
  game.seat = actingPlayer(local!);
  game.cover = !openHands;
  game.cancelable = false;
  beforeCover = null;
  game.error = '';
  refresh();
  save();
  try {
    sessionStorage.setItem(PLAYING, 'local');
  } catch {
    // storage may be blocked, a reload shows the lobby
  }
}

export function savedLocal(): boolean {
  try {
    return !!localStorage.getItem(SAVE);
  } catch {
    return false;
  }
}

export function resumeLocal(): void {
  const saved = JSON.parse(localStorage.getItem(SAVE)!);
  local = saved.state;
  openLocal(saved.openHands);
}

export function exportLocal(): string {
  return JSON.stringify(local, null, 1);
}

/** Saves the local game as a file */
export function downloadLocal(): void {
  const blob = new Blob([exportLocal()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `8bitgalaxy-turn${game.view?.turn.number}.json`;
  a.click();
}

export function importLocal(json: string): void {
  local = JSON.parse(json);
  openLocal(game.openHands);
}

/** Send a move as the seat; returns the rule it breaks, or null */
export async function send(move: Move): Promise<string | null> {
  move = JSON.parse(JSON.stringify(move)); // plain data, not reactive proxies
  if (game.kind === 'online') return online!.send(move);
  if (!local || !game.seat) return 'no game';
  const res = apply(local, game.seat, move);
  if (!res.ok) {
    game.error = res.error;
    return res.error;
  }
  game.error = '';
  const before = local;
  local = res.state;
  const next = actingPlayer(local);
  if (next !== game.seat && !game.openHands && !local.winner) {
    game.cover = true;
    game.cancelable = true;
    beforeCover = before;
  }
  game.seat = next;
  refresh();
  save();
  return null;
}

/** Passes the hot-seat cover to the next player */
export function passCover(): void {
  game.cover = false;
  game.cancelable = false;
  beforeCover = null;
}

/** Hot-seat: takes back the move that passed the screen, say a Ctrl-Enter by accident, back to its player */
export function cancelCover(): void {
  if (!game.cover || !beforeCover) return;
  local = beforeCover;
  game.seat = actingPlayer(local);
  passCover();
  refresh();
  save();
}

/** Joins or creates a room; the Opening goes with the join, the server keeps it from the rival, see [[Opening]] 2 */
export async function startOnline(name: string, roomId?: string, rejoin = false, opening?: Opening): Promise<void> {
  game.error = '';
  game.status = 'connecting...';
  online = await connectOnline(name, roomId, {
    view: (view) => {
      game.kind = 'online';
      game.view = markRaw(view);
      game.seat = view.viewer;
    },
    error: (error) => (game.error = error),
    status: (status) => (game.status = status),
    room: (id) => (game.roomId = id),
  }, rejoin, opening);
}

/** After a reload: back to the game this tab was playing, the local one or the online room */
export function resumeSession(): void {
  try {
    const room = reconnectRoom();
    if (room) void startOnline(localStorage.getItem('8bitgalaxy.name') ?? 'Player', room, true).catch(() => undefined);
    else if (sessionStorage.getItem(PLAYING) === 'local' && savedLocal()) resumeLocal();
  } catch {
    // storage blocked or the save unreadable: the lobby
  }
}

export function leave(): void {
  try {
    sessionStorage.removeItem(PLAYING);
  } catch {
    // storage may be blocked
  }
  online?.leave();
  online = null;
  game.kind = null;
  game.view = null;
  game.seat = null;
  game.roomId = '';
  game.status = '';
}
