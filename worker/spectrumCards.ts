import {
  isDeckLanguage,
  spectrumDeckSchema,
  type DeckCards,
  type DeckLanguage,
  type SpectrumDeck,
} from "../src/state/SpectrumCards";
import { jsonResponse } from "./http";
import { seedDecks } from "./seedDecks";

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS spectrum_decks (
    language TEXT PRIMARY KEY,
    current_revision INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS spectrum_deck_revisions (
    language TEXT NOT NULL,
    revision INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (language, revision),
    FOREIGN KEY (language) REFERENCES spectrum_decks(language) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS spectrum_deck_cards (
    language TEXT NOT NULL,
    revision INTEGER NOT NULL,
    tier TEXT NOT NULL CHECK (tier IN ('basic', 'advanced')),
    position INTEGER NOT NULL,
    left_term TEXT NOT NULL,
    right_term TEXT NOT NULL,
    PRIMARY KEY (language, revision, tier, position),
    FOREIGN KEY (language, revision) REFERENCES spectrum_deck_revisions(language, revision) ON DELETE CASCADE
  )`,
];

let schemaReady: Promise<void> | undefined;

function ensureSpectrumSchema(db: D1Database): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      for (const statement of SCHEMA_STATEMENTS) {
        await db.prepare(statement).run();
      }
    })().catch((error) => {
      schemaReady = undefined;
      throw error;
    });
  }
  return schemaReady;
}

type CardRow = {
  tier: "basic" | "advanced";
  position: number;
  left_term: string;
  right_term: string;
};

function rowsToCards(rows: CardRow[]): DeckCards {
  const cards: DeckCards = { basic: [], advanced: [] };
  for (const row of rows) {
    cards[row.tier].push([row.left_term, row.right_term]);
  }
  return cards;
}

function publishedCardsStatement(db: D1Database) {
  return db.prepare(
    `SELECT tier, position, left_term, right_term
     FROM spectrum_deck_cards
     WHERE language = ? AND revision = ?
     ORDER BY CASE tier WHEN 'basic' THEN 0 ELSE 1 END, position`
  );
}

async function seedDeck(
  db: D1Database,
  language: DeckLanguage
): Promise<number> {
  const cards = seedDecks[language];
  const now = Date.now();
  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO spectrum_decks (language, current_revision, updated_at)
         VALUES (?, 1, ?)`
      )
      .bind(language, now),
    db
      .prepare(
        `INSERT INTO spectrum_deck_revisions (language, revision, created_at)
         VALUES (?, 1, ?)`
      )
      .bind(language, now),
  ];
  const publishedStatement = db.prepare(
    `INSERT INTO spectrum_deck_cards
     (language, revision, tier, position, left_term, right_term)
     VALUES (?, 1, ?, ?, ?, ?)`
  );
  for (const tier of ["basic", "advanced"] as const) {
    cards[tier].forEach(([left, right], position) => {
      statements.push(publishedStatement.bind(language, tier, position, left, right));
    });
  }
  await db.batch(statements);
  return 1;
}

export async function ensureDeck(
  db: D1Database,
  language: DeckLanguage
): Promise<number> {
  await ensureSpectrumSchema(db);
  const row = await db
    .prepare("SELECT current_revision FROM spectrum_decks WHERE language = ?")
    .bind(language)
    .first<{ current_revision: number }>();
  if (row) return row.current_revision;
  try {
    return await seedDeck(db, language);
  } catch (error) {
    const retry = await db
      .prepare("SELECT current_revision FROM spectrum_decks WHERE language = ?")
      .bind(language)
      .first<{ current_revision: number }>();
    if (retry) return retry.current_revision;
    throw error;
  }
}

export async function readDeckRevision(
  db: D1Database,
  language: DeckLanguage,
  revision: number
): Promise<SpectrumDeck | null> {
  await ensureSpectrumSchema(db);
  const meta = await db
    .prepare(
      "SELECT revision FROM spectrum_deck_revisions WHERE language = ? AND revision = ?"
    )
    .bind(language, revision)
    .first();
  if (!meta) return null;
  const rows = await publishedCardsStatement(db)
    .bind(language, revision)
    .all<CardRow>();
  return spectrumDeckSchema.parse({
    language,
    revision,
    ...rowsToCards(rows.results),
  });
}

async function currentDeck(
  db: D1Database,
  language: DeckLanguage
): Promise<SpectrumDeck> {
  const revision = await ensureDeck(db, language);
  const deck = await readDeckRevision(db, language, revision);
  if (!deck) throw new Error(`Deck revision ${revision} is missing`);
  return deck;
}

export async function handleCardsRequest(
  request: Request,
  env: Env,
  url: URL,
  headers: Headers
): Promise<Response> {
  if (request.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, headers, 405);
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] !== "api" || parts[1] !== "spectrum-cards" || !parts[2]) {
    return jsonResponse({ error: "Not found" }, headers, 404);
  }
  let language: string;
  try {
    language = decodeURIComponent(parts[2]);
  } catch {
    return jsonResponse({ error: "Invalid language" }, headers, 400);
  }
  if (!isDeckLanguage(language)) {
    return jsonResponse({ error: "Unknown language" }, headers, 404);
  }
  try {
    if (parts.length === 3) {
      const responseHeaders = new Headers(headers);
      responseHeaders.set("Cache-Control", "no-cache");
      return jsonResponse(await currentDeck(env.CARDS, language), responseHeaders);
    }
    if (parts.length === 4 && /^\d+$/.test(parts[3])) {
      const revision = Number(parts[3]);
      if (!Number.isSafeInteger(revision) || revision < 1) {
        return jsonResponse({ error: "Deck not found" }, headers, 404);
      }
      await ensureDeck(env.CARDS, language);
      const deck = await readDeckRevision(env.CARDS, language, revision);
      if (!deck) return jsonResponse({ error: "Deck not found" }, headers, 404);
      const responseHeaders = new Headers(headers);
      responseHeaders.set(
        "Cache-Control",
        "public, max-age=31536000, immutable"
      );
      return jsonResponse(deck, responseHeaders);
    }
    return jsonResponse({ error: "Not found" }, headers, 404);
  } catch (error) {
    console.error("Failed to serve spectrum cards", error);
    return jsonResponse({ error: "Unable to load cards" }, headers, 500);
  }
}
