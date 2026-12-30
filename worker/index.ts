import { DurableObject } from "cloudflare:workers";
import { GameState, InitialGameState, Team } from "../src/state/GameState";
import { roomLanguage } from "../src/state/Languages";
import { play, viewFor } from "../src/state/Play";
import { clientMessage, Snapshot } from "../src/state/RoomMessages";
import { corsHeaders, isAllowedOrigin } from "./http";
import { ensureDeck, handleCardsRequest } from "./spectrumCards";

const lifetime = 24 * 60 * 60 * 1000;
type StoredRoom = {
  game: GameState;
  sessions: Record<string, string>;
  step: number;
  expires: number;
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const headers = corsHeaders(request, url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (url.pathname.startsWith("/api/spectrum-cards/")) {
      return handleCardsRequest(request, env, url, headers);
    }
    const match = /^\/api\/rooms\/([A-Za-z0-9_-]{1,64})$/.exec(url.pathname);
    if (!match) return new Response("Not found", { status: 404 });
    if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket required", { status: 426 });
    }
    const origin = request.headers.get("Origin");
    if (!isAllowedOrigin(origin, url)) {
      return new Response("Origin not allowed", { status: 403 });
    }
    return ctx.exports.Room.getByName(match[1].toUpperCase()).fetch(request);
  },
} satisfies ExportedHandler<Env>;

export class Room extends DurableObject<Env> {
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    if (this.ctx.getWebSockets().length > 64) server.close(4001, "Room is full");
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    await this.ctx.blockConcurrencyWhile(async () => {
      try {
        await this.processWebSocketMessage(socket, raw);
      } catch (error) {
        console.error("Failed to process room message", error);
        try {
          socket.close(1011, "Internal error");
        } catch {
          // The socket may already be closed.
        }
      }
    });
  }

  private async processWebSocketMessage(
    socket: WebSocket,
    raw: string | ArrayBuffer
  ) {
    if (typeof raw !== "string" || raw.length > 4096) {
      return socket.close(4002, "Invalid message");
    }
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return socket.close(4002, "Invalid JSON");
    }
    const parsed = clientMessage.safeParse(data);
    if (!parsed.success) return socket.close(4002, "Invalid action");
    const msg = parsed.data;
    let room = this.ctx.storage.kv.get<StoredRoom>("room");
    let fresh = !room;
    let id: string | null = socket.deserializeAttachment();

    if (msg.type === "join") {
      if (id) return socket.close(4002, "Already joined");
      try {
        if (!room) {
          const revision = await ensureDeck(this.env.CARDS, msg.language);
          const current = this.ctx.storage.kv.get<StoredRoom>("room");
          if (current) {
            room = current;
            fresh = false;
          } else {
            room = {
              game: InitialGameState(msg.language, revision),
              sessions: {},
              step: 0,
              expires: 0,
            };
            fresh = true;
          }
        }
        if (typeof room.game.deckRevision !== "number") {
          await ensureDeck(
            this.env.CARDS,
            roomLanguage(room.game.deckLanguage)
          );
          const current = this.ctx.storage.kv.get<StoredRoom>("room") ?? room;
          room = current;
          fresh = false;
          if (typeof room.game.deckRevision !== "number") {
            // Rooms created before D1 decks existed used the bundled deck,
            // which matches the bootstrap revision.
            room.game.deckRevision = 1;
          }
        }
      } catch (error) {
        console.error("Failed to load spectrum cards for room", error);
        return socket.close(1011, "Unable to load cards");
      }
      id = socket.deserializeAttachment();
      if (id) return socket.close(4002, "Already joined");
      const players = room.game.players;
      const playerId = room.sessions[msg.token] ?? crypto.randomUUID();
      if (!players[playerId] && Object.keys(players).length >= 64) {
        return socket.close(4001, "Room is full");
      }
      room.sessions[msg.token] = playerId;
      players[playerId] = { name: msg.name, team: players[playerId]?.team ?? Team.Unset };
      socket.serializeAttachment(playerId);
    } else {
      if (!room || !id || !room.game.players[id]) return socket.close(4002, "Join first");
      if (msg.step !== room.step) return;
      let next: GameState;
      if (msg.action.type === "reset" && !msg.action.keepDeck) {
        let revision: number;
        try {
          revision = await ensureDeck(
            this.env.CARDS,
            roomLanguage(room.game.deckLanguage)
          );
        } catch (error) {
          console.error("Failed to load spectrum cards for room", error);
          return socket.close(1011, "Unable to load cards");
        }
        const current = this.ctx.storage.kv.get<StoredRoom>("room");
        const currentId: string | null = socket.deserializeAttachment();
        if (!current || !currentId || !current.game.players[currentId]) {
          return socket.close(4002, "Join first");
        }
        if (msg.step !== current.step) return;
        room = current;
        id = currentId;
        const played = play(room.game, id, msg.action);
        if (played === room.game) return;
        next = { ...played, deckRevision: revision };
      } else {
        const played = play(room.game, id, msg.action);
        if (played === room.game) return;
        next = played;
      }
      if (msg.action.type === "remove") {
        for (const [token, key] of Object.entries(room.sessions)) {
          if (key === msg.action.playerId) delete room.sessions[token];
        }
      }
      // Moves and roster updates can arrive concurrently within the same phase.
      if (next.roundPhase !== room.game.roundPhase || msg.action.type === "redraw" ||
          msg.action.type === "reset") room.step++;
      room.game = next;
    }

    room.expires = Date.now() + lifetime;
    this.ctx.storage.kv.put("room", room);
    const alarm = fresh ? this.ctx.storage.setAlarm(room.expires) : undefined;
    for (const peer of this.ctx.getWebSockets()) {
      const playerId: string | null = peer.deserializeAttachment();
      if (!playerId || peer.readyState !== WebSocket.OPEN) continue;
      if (!room.game.players[playerId]) {
        peer.close(4003, "Removed from room");
        continue;
      }
      const snapshot: Snapshot = { playerId, step: room.step, game: viewFor(room.game, playerId) };
      peer.send(JSON.stringify(snapshot));
    }
    await alarm;
  }

  async alarm() {
    const room = this.ctx.storage.kv.get<StoredRoom>("room");
    if (room && room.expires > Date.now()) {
      await this.ctx.storage.setAlarm(room.expires);
      return;
    }
    for (const peer of this.ctx.getWebSockets()) peer.close(4004, "Room expired");
    await this.ctx.storage.deleteAll();
  }

  async webSocketClose(socket: WebSocket) {
    socket.close();
  }
}
