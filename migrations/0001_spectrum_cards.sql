CREATE TABLE IF NOT EXISTS spectrum_decks (
  language TEXT PRIMARY KEY,
  current_revision INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS spectrum_deck_revisions (
  language TEXT NOT NULL,
  revision INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (language, revision),
  FOREIGN KEY (language) REFERENCES spectrum_decks(language) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS spectrum_deck_cards (
  language TEXT NOT NULL,
  revision INTEGER NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('basic', 'advanced')),
  position INTEGER NOT NULL,
  left_term TEXT NOT NULL,
  right_term TEXT NOT NULL,
  PRIMARY KEY (language, revision, tier, position),
  FOREIGN KEY (language, revision) REFERENCES spectrum_deck_revisions(language, revision) ON DELETE CASCADE
);
