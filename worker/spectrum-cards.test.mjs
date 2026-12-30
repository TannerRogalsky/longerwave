// @vitest-environment node
import { once } from "node:events";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { createServer } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import WebSocket from "ws";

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

async function connect(code, language) {
  const socket = new WebSocket(`${origin}/api/rooms/${code}`, {
    origin: "https://tannerrogalsky.com",
  });
  sockets.add(socket);
  await once(socket, "open");
  const response = once(socket, "message");
  socket.send(
    JSON.stringify({
      type: "join",
      name: "Card Tester",
      token: crypto.randomUUID(),
      language,
    })
  );
  const [data] = await response;
  return { socket, snapshot: JSON.parse(data) };
}

test("serves seeded decks publicly with CORS and caching", async () => {
  const currentResponse = await fetch(`${origin}/api/spectrum-cards/en`, {
    headers: { Origin: "https://tannerrogalsky.com" },
  });
  expect(currentResponse.status).toBe(200);
  expect(currentResponse.headers.get("Access-Control-Allow-Origin")).toBe(
    "https://tannerrogalsky.com"
  );
  expect(currentResponse.headers.get("Cache-Control")).toBe("no-cache");
  const current = await currentResponse.json();
  expect(current.language).toBe("en");
  expect(current.revision).toBe(1);
  expect(current.basic.length).toBeGreaterThan(0);
  expect(current.advanced.length).toBeGreaterThan(0);

  const revisionResponse = await fetch(
    `${origin}/api/spectrum-cards/en/${current.revision}`
  );
  expect(revisionResponse.status).toBe(200);
  expect(revisionResponse.headers.get("Cache-Control")).toContain("immutable");
  expect(await revisionResponse.json()).toEqual(current);

  expect((await fetch(`${origin}/api/spectrum-cards/en/999`)).status).toBe(404);
  expect((await fetch(`${origin}/api/spectrum-cards/xx/1`)).status).toBe(404);
  expect((await fetch(`${origin}/api/spectrum-cards/en/0`)).status).toBe(404);
  expect(
    (await fetch(`${origin}/api/spectrum-cards/en`, { method: "POST" })).status
  ).toBe(405);
});

test("does not expose an admin API", async () => {
  expect(
    (await fetch(`${origin}/api/admin/spectrum-cards/en`)).status
  ).toBe(404);
  expect(
    (
      await fetch(`${origin}/api/admin/spectrum-cards/en`, {
        method: "PUT",
        headers: { Authorization: "Bearer anything" },
      })
    ).status
  ).toBe(404);
});

test("rooms pin their deck language and revision", async () => {
  const deck = await fetch(`${origin}/api/spectrum-cards/it`).then((response) =>
    response.json()
  );
  const room = await connect("PINS-IT", "it");
  expect(room.snapshot.game.deckLanguage).toBe("it");
  expect(room.snapshot.game.deckRevision).toBe(deck.revision);
});
