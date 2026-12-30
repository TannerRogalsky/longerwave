// @vitest-environment node
import { once } from "node:events";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { createServer } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import WebSocket from "ws";
import { GameType, RoundPhase } from "../src/state/GameState";

let server;
let origin;
const sockets = new Set();
beforeAll(async () => {
  server = await createServer({
    configFile: false,
    plugins: [cloudflare({ persistState: false, inspectorPort: false })],
    server: { host: "127.0.0.1", port: 0 },
    logLevel: "error",
  });
  await server.listen();
  origin = `http://127.0.0.1:${server.httpServer.address().port}`;
}, 15000);
afterEach(() => {
  for (const socket of sockets) socket.terminate();
  sockets.clear();
});
afterAll(() => server?.close());

async function connect(code, from = origin) {
  const socket = new WebSocket(`${origin}/api/rooms/${code}`, { origin: from });
  sockets.add(socket);
  await once(socket, "open");
  return socket;
}

async function request(socket, message) {
  const response = once(socket, "message");
  socket.send(JSON.stringify(message));
  const [data] = await response;
  return JSON.parse(data);
}

test("Pages and same-origin players share a room, without sharing the target or session token", async () => {
  const alice = await connect("demo", "https://tannerrogalsky.com");
  const bob = await connect("DEMO");
  const join = { type: "join", name: "Alice", token: crypto.randomUUID(), language: "en" };
  const first = await request(alice, join);
  const roster = once(alice, "message");
  const second = await request(bob, { ...join, token: crypto.randomUUID(), name: "Bob" });
  expect(JSON.parse((await roster)[0]).game.players).toEqual(second.game.players);
  expect(Object.keys(second.game.players)).toHaveLength(2);
  expect(JSON.stringify(second)).not.toContain(join.token);

  const play = (step, action) => ({ type: "play", step, action });
  const waiting = once(bob, "message");
  const start = await request(alice, play(first.step, { type: "setup", gameType: GameType.Cooperative }));
  const [data] = await waiting;
  expect(JSON.parse(data).game).not.toHaveProperty("spectrumTarget");
  expect(start.game.spectrumTarget).toBeDefined();

  const clue = once(bob, "message");
  await request(alice, play(start.step, { type: "clue", clue: "Tea" }));
  const guessing = JSON.parse((await clue)[0]);
  expect(guessing.game).not.toHaveProperty("spectrumTarget");
  bob.send(JSON.stringify(play(start.step, { type: "submit" })));
  const target = start.game.spectrumTarget;
  const move = (guess) => play(guessing.step, { type: "move", guess });
  if (target.x === 10 && target.y === 10) await request(bob, move({ x: 0, y: 0 }));
  const moved = await request(bob, move(target));
  expect(moved.game.roundPhase).toBe(RoundPhase.MakeGuess);
  const result = await request(bob, play(moved.step, { type: "submit" }));
  expect(result.game.spectrumTarget).toEqual(start.game.spectrumTarget);
  expect(result.game.coopScore).toBe(3);

  alice.close();
  const resumed = await request(await connect("demo"), { ...join, name: "Ada" });
  expect(resumed.playerId).toBe(first.playerId);
  expect(resumed.game.players[first.playerId].name).toBe("Ada");
  expect(resumed.game.coopScore).toBe(3);
  const separate = await request(await connect("OTHER"), join);
  expect(separate.game.roundPhase).toBe(RoundPhase.SetupGame);
  expect(Object.keys(separate.game.players)).toHaveLength(1);
});

test("rejects other origins, non-upgrades and legacy state writes", async () => {
  expect((await fetch(`${origin}/api/rooms/TEST`)).status).toBe(426);
  await expect(connect("TEST", "https://example.org")).rejects.toThrow(/403/);
  const socket = await connect("TEST");
  const closed = once(socket, "close");
  socket.send(JSON.stringify({ guess: 10, spectrumTarget: 4 }));
  expect((await closed)[0]).toBe(4002);
});
