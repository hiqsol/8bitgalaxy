// A game session: hot-seat on this device, or online through the server.
// Components read `game.view` and call `send(move)`, the same for both.
import { actingPlayer, apply, createGame, type GameRecord, isCurrent, isGameRecord, type Move, type Opening, type PlayerId, type RecordedMove, type Replay, replay as replayOf, type ScenarioId, type State, VERSION, type View, viewFor } from '@8bitgalaxy/engine';
import { markRaw, reactive } from 'vue';
import { connectOnline, type Online, reconnectRoom } from './online';

const SAVE = '8bitgalaxy.local';
/** a saved game of other rules: no game goes on from it */
const OTHER_VERSION = 'a game saved by another version of the engine, it plays no more';
/** this tab plays the saved local game: a reload resumes it, Leave forgets it */
const PLAYING = '8bitgalaxy.playing';

export const game = reactive({
  kind: null as null | 'local' | 'online' | 'replay',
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
/** hot-seat: the state the game started from, or was imported at, and the moves since, for a replay */
let history: { start: State; moves: RecordedMove[] } | null = null;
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
    localStorage.setItem(SAVE, JSON.stringify({ state: local, openHands: game.openHands, start: history?.start, moves: history?.moves }));
  } catch {
    // storage may be blocked, the game goes on
  }
}

/** A hot-seat game; a broken Opening is shown as the error, no game starts */
export function startLocal(names: [string, string], openHands: boolean, seed = Date.now(), openings: (Opening | undefined)[] = [], scenario?: ScenarioId): void {
  try {
    local = createGame({ seed, scenario, players: names.map((name, i) => ({ name, opening: openings[i] })) });
  } catch (e) {
    game.error = (e as Error).message;
    return;
  }
  history = { start: local, moves: [] };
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

/** This browser holds a hot-seat game this engine plays */
export function savedLocal(): boolean {
  try {
    return isCurrent(JSON.parse(localStorage.getItem(SAVE) ?? '{}').state);
  } catch {
    return false;
  }
}

export function resumeLocal(): void {
  const saved = JSON.parse(localStorage.getItem(SAVE)!);
  local = saved.state;
  history = { start: saved.start ?? saved.state, moves: saved.start ? (saved.moves ?? []) : [] };
  openLocal(saved.openHands);
}

/** The hot-seat game as a file: the state, and the start with the moves since, for a replay */
function record(): GameRecord {
  return { game: '8bitgalaxy', version: VERSION, state: local!, start: history?.start ?? local!, moves: history?.moves ?? [] };
}

export function exportLocal(): string {
  return JSON.stringify(record(), null, 1);
}

/** Saves the local game as a file */
export function downloadLocal(): void {
  const blob = new Blob([exportLocal()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `8bitgalaxy-turn${game.view?.turn.number}.json`;
  a.click();
}

/** A saved game: a record with its moves, or a bare state, its moves from here on */
export function importLocal(json: string): void {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (e) {
    game.error = `not a saved game: ${(e as Error).message}`;
    return;
  }
  if (isGameRecord(data)) {
    local = data.state;
    history = { start: data.start, moves: [...data.moves] };
  } else if (isCurrent(data)) {
    local = data;
    history = { start: data, moves: [] };
  } else {
    game.error = OTHER_VERSION;
    return;
  }
  openLocal(game.openHands);
}

/** Send a move as the seat; returns the rule it breaks, or null */
export async function send(move: Move): Promise<string | null> {
  move = JSON.parse(JSON.stringify(move)); // plain data, not reactive proxies
  if (game.kind === 'online') return online!.send(move);
  if (game.kind === 'replay') return (game.error = 'a replay: no moves, Play from here goes on playing');
  if (!local || !game.seat) return 'no game';
  const res = apply(local, game.seat, move);
  if (!res.ok) {
    game.error = res.error;
    return res.error;
  }
  game.error = '';
  const before = local;
  local = res.state;
  history?.moves.push({ player: game.seat, move });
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
  history?.moves.pop();
  game.seat = actingPlayer(local);
  passCover();
  refresh();
  save();
}

/** Joins or creates a room; the Opening goes with the join, the server keeps it from the rival, see [[Opening]] 2 */
export async function startOnline(name: string, roomId?: string, rejoin = false, opening?: Opening, scenario?: ScenarioId): Promise<void> {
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
  }, rejoin, opening, scenario);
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
  closeReplay();
  game.kind = null;
  game.view = null;
  game.seat = null;
  game.roomId = '';
  game.status = '';
}

// A replay: a saved game played again from its start, a step at a time; a bare state, an older Export, or a
// view a seat of the bot wrote, has no moves, only its own position and its log.

export const replay = reactive({
  step: 0,
  /** the steps there are: the start and the position after every move */
  count: 0,
  /** no secrets: both Hands and Hidden cards are open, else the view of `game.seat` */
  open: true,
  playing: false,
  /** the move the engine of today refuses */
  error: '',
  /** the game has no moves: the position is the saved one */
  still: false,
  /** a game, not a seat's view: any side at the bottom, open or not, and Play from here */
  playable: false,
});

let replaying: { rp: Replay; view?: View; record?: GameRecord } | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

/** The replay's steps, not reactive: `replay.count` tells when they change */
export const replaySteps = () => replaying?.rp.steps ?? [];

/** Opens a saved game, a file or the hot-seat save, for a replay; the error is shown, no replay starts */
export function startReplay(json: string): void {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (e) {
    game.error = `not a saved game: ${(e as Error).message}`;
    return;
  }
  const saved = data as { state?: State; start?: State; moves?: RecordedMove[] } & Partial<View>;
  const states = [saved.state, saved.start, saved.players ? data : undefined].filter((x) => !!x);
  if (states.some((x) => !isCurrent(x))) {
    game.error = OTHER_VERSION;
    return;
  }
  let record: GameRecord | undefined;
  let view: View | undefined;
  if (isGameRecord(data)) record = data;
  // the hot-seat save of this browser: the state with its start and moves
  else if (saved.state?.players && saved.start) record = { game: '8bitgalaxy', version: VERSION, state: saved.state, start: saved.start, moves: saved.moves ?? [] };
  else if (saved.state?.players) record = { game: '8bitgalaxy', version: VERSION, state: saved.state, start: saved.state, moves: [] };
  else if (saved.players && saved.log && 'viewer' in saved) view = data as View;
  else if (saved.players && saved.log) record = { game: '8bitgalaxy', version: VERSION, state: data as State, start: data as State, moves: [] };
  if (!record && !view) {
    game.error = 'not a saved game of 8-bit Galaxy';
    return;
  }
  let rp: Replay;
  try {
    rp = view ? { steps: [{ added: [], removed: 0, turn: view.turn.number, saved: true }], stateAt: () => view } : replayOf(record!.start, record!.moves, record!.state);
  } catch (e) {
    game.error = `the replay fails: ${(e as Error).message}`;
    return;
  }
  stopReplay();
  replaying = { rp, view, record };
  replay.count = rp.steps.length;
  replay.error = rp.error ? `move ${rp.error.at} is refused by the engine of today: ${rp.error.message}; the replay stops before it, the saved position comes last` : '';
  replay.still = rp.steps.length === 1;
  replay.open = !view;
  replay.playable = !view;
  game.kind = 'replay';
  game.cover = false;
  game.error = '';
  game.seat = view?.viewer ?? rp.stateAt(0).players[0].id;
  goReplay(rp.steps.length - 1);
}

/** The hot-seat save of this browser has moves to replay */
export function replayableLocal(): boolean {
  try {
    return isCurrent(JSON.parse(localStorage.getItem(SAVE) ?? '{}').start);
  } catch {
    return false;
  }
}

export function replayLocal(): void {
  startReplay(localStorage.getItem(SAVE)!);
}

/** Shows a step: the position after its move, as the open table or as `game.seat` sees it */
export function goReplay(step: number): void {
  if (!replaying) return;
  replay.step = Math.max(0, Math.min(replay.count - 1, step));
  if (replay.step === replay.count - 1) stopReplay();
  if (replaying.view) {
    game.view = markRaw(replaying.view);
    return;
  }
  let state: State;
  try {
    state = replaying.rp.stateAt(replay.step);
  } catch (e) {
    game.error = (e as Error).message;
    return;
  }
  const seat = game.seat!;
  // a copy: the replay keeps its positions, the board may not change them
  game.view = markRaw(replay.open ? { ...structuredClone(state), viewer: seat, undoable: 0, redoable: 0, undo: [], redo: [] } : viewFor(state, seat));
}

/** The first step of the next Turn, or of this one when back */
export function replayTurn(dir: 1 | -1): void {
  const steps = replaySteps();
  const turn = steps[replay.step]?.turn;
  if (dir > 0) {
    const i = steps.findIndex((s, k) => k > replay.step && s.turn !== turn);
    goReplay(i < 0 ? replay.count - 1 : i);
    return;
  }
  // back: to the start of this Turn, or of the one before when already there
  let i = replay.step;
  while (i > 0 && steps[i - 1].turn === turn) i--;
  if (i === replay.step && i > 0) {
    const prev = steps[i - 1].turn;
    while (i > 0 && steps[i - 1].turn === prev) i--;
  }
  goReplay(i);
}

/** Whose side is at the bottom and, when not open, whose eyes */
export function replaySeat(seat: PlayerId, open = replay.open): void {
  game.seat = seat;
  replay.open = open;
  goReplay(replay.step);
}

export function playReplay(on = !replay.playing): void {
  stopReplay();
  if (!on || replay.count < 2) return;
  if (replay.step >= replay.count - 1) goReplay(0);
  replay.playing = true;
  timer = setInterval(() => goReplay(replay.step + 1), 900);
}

function stopReplay(): void {
  clearInterval(timer);
  replay.playing = false;
}

/** A hot-seat game from the step shown on: the moves after it are gone, the saved hot-seat game too */
export function playFromHere(): void {
  if (!replaying?.record) return;
  const { rp, record } = replaying;
  const step = rp.steps[replay.step];
  local = rp.stateAt(replay.step);
  // the saved position of a replay that does not reach it: its moves are unknown, it starts again here
  history = step.saved ? { start: local, moves: [] } : { start: record.start, moves: record.moves.slice(0, replay.step) };
  const open = replay.open;
  closeReplay();
  openLocal(open);
}

function closeReplay(): void {
  stopReplay();
  replaying = null;
  replay.count = 0;
  replay.step = 0;
  replay.error = '';
}
