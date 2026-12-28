// One duel: the room holds the full game, every player gets only their view.
import { apply, createGame, type Move, type Opening, type PlayerId, resolveOpening, scenario, type ScenarioId, type State, viewFor } from '@8bitgalaxy/engine';
import { type Client, Room } from 'colyseus';

interface Seat {
  player: PlayerId;
  name: string;
  /** the connected client, null while away */
  client: Client | null;
  /** asked to move first */
  first?: boolean;
  /** the Opening sent with the join, kept from the rival until both are in, see [[Opening]] 2 */
  opening?: Opening;
}

const RECONNECT_SECONDS = 300;

export class DuelRoom extends Room {
  maxClients = 2;
  private game: State | null = null;
  private seats: Seat[] = [];
  /** the [[Scenario]] the creator of the room chose, the Duel by default */
  private scenario?: ScenarioId;

  onCreate(options: { scenario?: ScenarioId } = {}) {
    if (options.scenario && !scenario.SCENARIOS.some((s) => s.id === options.scenario)) throw new Error(`no Scenario ${options.scenario}`);
    this.scenario = options.scenario;
    this.onMessage('move', (client: Client, move: Move) => this.move(client, move));
  }

  onJoin(client: Client, options: { name?: string; first?: boolean; opening?: Opening } = {}) {
    const name = String(options.name ?? 'Player').slice(0, 24) || 'Player';
    // a player who left takes back the seat with the same name
    const back = this.seats.find((s) => !s.client && s.name === name);
    if (back) back.client = client;
    else {
      // a broken Opening refuses the join, before it can stop the game from starting
      const opening = options.opening ? resolveOpening(options.opening) : undefined;
      this.seats.push({ player: `p${this.seats.length + 1}`, name, client, first: !!options.first, opening });
    }
    if (!this.game && this.seats.length === 2) {
      // one seat asked to move first, else the engine picks at random
      const asked = this.seats.filter((s) => s.first);
      const first = asked.length === 1 ? asked[0].player : undefined;
      this.game = createGame({ scenario: this.scenario, players: this.seats.map((s) => ({ name: s.name, opening: s.opening })), first });
      void this.lock();
    }
    this.sendViews();
  }

  async onDrop(client: Client) {
    await this.allowReconnection(client, RECONNECT_SECONDS);
  }

  onReconnect(client: Client) {
    this.sendView(client);
  }

  onLeave(client: Client) {
    const seat = this.seat(client);
    if (seat) seat.client = null;
    if (this.game) void this.unlock();
  }

  private seat(client: Client): Seat | undefined {
    return this.seats.find((s) => s.client?.sessionId === client.sessionId);
  }

  /** Apply a move of the client's player, reply with the rule it breaks or null */
  private move(client: Client, move: Move): string | null {
    const seat = this.seat(client);
    if (!seat || !this.game) return 'the game has not started';
    const res = apply(this.game, seat.player, move);
    if (!res.ok) return res.error;
    this.game = res.state;
    this.sendViews();
    return null;
  }

  private sendView(client: Client) {
    const seat = this.seat(client);
    if (!this.game || !seat) {
      client.send('lobby', { players: this.seats.map((s) => s.name) });
      return;
    }
    client.send('view', viewFor(this.game, seat.player));
  }

  private sendViews() {
    for (const s of this.seats) if (s.client) this.sendView(s.client);
  }
}
