// @vitest-environment node
import { once } from "node:events";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { createServer } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import WebSocket from "ws";

let server;
let origin;
let stateDir;
const sockets = new Set();

beforeAll(async () => {
  stateDir = await mkdtemp(join(tmpdir(), "longwave-cards-test-"));
  server = await createServer({
    configFile: false,
    plugins: [
      cloudflare({
        persistState: { path: stateDir },
        inspectorPort: false,
      }),
    ],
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

afterAll(async () => {
  await server?.close();
  if (stateDir) await rm(stateDir, { recursive: true, force: true });
});

async function openSocket(code) {
  const socket = new WebSocket(`${origin}/api/rooms/${code}`, {
    origin: "https://tannerrogalsky.com",
  });
  sockets.add(socket);
  await once(socket, "open");
  return socket;
}

async function send(socket, message) {
  const response = once(socket, "message");
  socket.send(JSON.stringify(message));
  const [data] = await response;
  return JSON.parse(data);
}

async function connect(code, language) {
  const socket = await openSocket(code);
  const snapshot = await send(socket, {
    type: "join",
    name: "Card Tester",
    token: crypto.randomUUID(),
    language,
  });
  return { socket, snapshot };
}

function waitForSnapshot(socket, predicate) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for snapshot"));
    }, 2000);
    function cleanup() {
      clearTimeout(timeout);
      socket.off("message", onMessage);
      socket.off("close", onClose);
    }
    function onMessage(raw) {
      const snapshot = JSON.parse(raw.toString());
      if (predicate(snapshot)) {
        cleanup();
        resolve(snapshot);
      }
    }
    function onClose(code, reason) {
      cleanup();
      reject(new Error(`Socket closed: ${code} ${reason}`));
    }
    socket.on("message", onMessage);
    socket.on("close", onClose);
  });
}

async function publishCardsRevision(language, cards) {
  const d1Dir = join(stateDir, "v3", "d1", "miniflare-D1DatabaseObject");
  const files = await readdir(d1Dir);
  const dbFile = files.find(
    (name) => name.endsWith(".sqlite") && name !== "metadata.sqlite"
  );
  if (!dbFile) throw new Error("D1 database file not found");
  const db = new DatabaseSync(join(d1Dir, dbFile));
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("BEGIN IMMEDIATE");
    try {
      const row = db
        .prepare("SELECT current_revision FROM spectrum_decks WHERE language = ?")
        .get(language);
      if (!row) throw new Error(`Deck ${language} is not seeded`);
      const revision = Number(row.current_revision) + 1;
      const now = Date.now();
      db.prepare(
        "INSERT INTO spectrum_deck_revisions (language, revision, created_at) VALUES (?, ?, ?)"
      ).run(language, revision, now);
      const insertCard = db.prepare(
        "INSERT INTO spectrum_deck_cards (language, revision, tier, position, left_term, right_term) VALUES (?, ?, ?, ?, ?, ?)"
      );
      for (const tier of ["basic", "advanced"]) {
        cards[tier].forEach(([left, right], position) => {
          insertCard.run(language, revision, tier, position, left, right);
        });
      }
      db.prepare(
        "UPDATE spectrum_decks SET current_revision = ?, updated_at = ? WHERE language = ?"
      ).run(revision, now, language);
      db.exec("COMMIT");
      return revision;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } finally {
    db.close();
  }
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
  expect(revisionResponse.headers.get("Vary")).toBe("Origin");
  expect(await revisionResponse.json()).toEqual(current);

  const disallowedOrigin = await fetch(
    `${origin}/api/spectrum-cards/en/${current.revision}`,
    { headers: { Origin: "https://example.org" } }
  );
  expect(disallowedOrigin.status).toBe(200);
  expect(disallowedOrigin.headers.get("Vary")).toBe("Origin");
  expect(disallowedOrigin.headers.get("Access-Control-Allow-Origin")).toBeNull();

  expect((await fetch(`${origin}/api/spectrum-cards/en/999`)).status).toBe(404);
  expect((await fetch(`${origin}/api/spectrum-cards/xx/1`)).status).toBe(404);
  expect((await fetch(`${origin}/api/spectrum-cards/en/0`)).status).toBe(404);
  expect(
    (await fetch(`${origin}/api/spectrum-cards/en`, { method: "POST" })).status
  ).toBe(405);

  const malformed = await fetch(`${origin}/api/spectrum-cards/%E0%A4%A/1`);
  expect(malformed.status).toBe(400);
  expect(await malformed.json()).toEqual({ error: "Invalid language" });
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

test("rooms pin their deck language and revision across resets and reconnects", async () => {
  const language = "fr";
  const seeded = await fetch(`${origin}/api/spectrum-cards/${language}`).then(
    (response) => response.json()
  );
  expect(seeded.revision).toBe(1);

  const first = await connect("PIN-FR-OLD", language);
  expect(first.snapshot.game.deckLanguage).toBe(language);
  expect(first.snapshot.game.deckRevision).toBe(1);

  const nextCards = {
    basic: [["Fresh Left", "Fresh Right"]],
    advanced: [["Fresh Up", "Fresh Down"]],
  };
  const publishedRevision = await publishCardsRevision(language, nextCards);
  expect(publishedRevision).toBe(2);

  const current = await fetch(`${origin}/api/spectrum-cards/${language}`).then(
    (response) => response.json()
  );
  expect(current.revision).toBe(2);
  expect(current.basic).toEqual(nextCards.basic);
  expect(current.advanced).toEqual(nextCards.advanced);

  first.socket.close();
  await once(first.socket, "close");
  const reconnected = await connect("PIN-FR-OLD", language);
  expect(reconnected.snapshot.game.deckRevision).toBe(1);

  const kept = await send(reconnected.socket, {
    type: "play",
    step: reconnected.snapshot.step,
    action: { type: "reset", keepDeck: true },
  });
  expect(kept.game.deckRevision).toBe(1);

  const reset = await send(reconnected.socket, {
    type: "play",
    step: kept.step,
    action: { type: "reset", keepDeck: false },
  });
  expect(reset.game.deckRevision).toBe(2);

  const newRoom = await connect("PIN-FR-NEW", language);
  expect(newRoom.snapshot.game.deckRevision).toBe(2);

  const oldRevision = await fetch(
    `${origin}/api/spectrum-cards/${language}/1`
  ).then((response) => response.json());
  expect(oldRevision.basic).toEqual(seeded.basic);
  expect(oldRevision.advanced).toEqual(seeded.advanced);
});

test("concurrent first joins keep both players", async () => {
  const a = await openSocket("RACE-ES");
  const b = await openSocket("RACE-ES");
  const twoPlayers = (snapshot) =>
    snapshot.game && Object.keys(snapshot.game.players).length === 2;
  const waitA = waitForSnapshot(a, twoPlayers);
  const waitB = waitForSnapshot(b, twoPlayers);
  a.send(
    JSON.stringify({
      type: "join",
      name: "Alice",
      token: crypto.randomUUID(),
      language: "es",
    })
  );
  b.send(
    JSON.stringify({
      type: "join",
      name: "Bob",
      token: crypto.randomUUID(),
      language: "es",
    })
  );
  const [snapshotA, snapshotB] = await Promise.all([waitA, waitB]);
  expect(Object.keys(snapshotA.game.players)).toHaveLength(2);
  expect(Object.keys(snapshotB.game.players)).toHaveLength(2);
  expect(
    Object.values(snapshotA.game.players)
      .map((player) => player.name)
      .sort()
  ).toEqual(["Alice", "Bob"]);
  expect(snapshotA.game.deckLanguage).toBe("es");
});
