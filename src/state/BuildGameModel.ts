import { GameState, Team } from "./GameState";
import memoize from "lodash/memoize";
import { TFunction } from "i18next";
import seedrandom from "seedrandom";

type Player = {
  id: string;
  name: string;
  team: Team;
};

export interface GameModel {
  gameState: GameState;
  localPlayer: Player;
  clueGiver: Player | null;
  spectrumCardX: [string, string];
  spectrumCardY: [string, string];
  setGameState: (newState: Partial<GameState>) => void;
  setPlayerName: (newName: string) => void;
}

type SpectrumCard = [string, string];

function seededShuffle<T>(cards: T[], seed: string): T[] {
  const rng = seedrandom(seed);
  const remaining = cards.map((_, index) => index);
  const shuffled: T[] = [];

  while (remaining.length > 0) {
    const r = Math.floor(rng() * remaining.length);
    const [index] = remaining.splice(r, 1);
    shuffled.push(cards[index]);
  }

  return shuffled;
}

const getSeededDeck = memoize(
  (seed: string, cards: SpectrumCard[]) => seededShuffle(cards, seed),
  (seed: string, cards: SpectrumCard[]) =>
    `${seed}|${cards.length}|${cards[0]?.[0] ?? ""}|${
      cards[cards.length - 1]?.[1] ?? ""
    }`
);

export function BuildGameModel(
  gameState: GameState,
  setGameState: (newState: Partial<GameState>) => void,
  localPlayerId: string,
  tSpectrumCards: TFunction<"spectrum-cards">,
  setPlayerName: (newName: string) => void
): GameModel {
  const clueGiver = gameState.players[gameState.clueGiver]
    ? {
        ...gameState.players[gameState.clueGiver],
        id: gameState.clueGiver,
      }
    : null;

  const basicCards = tSpectrumCards("basic", {
    returnObjects: true,
  }) as SpectrumCard[];
  const advancedCards = tSpectrumCards("advanced", {
    returnObjects: true,
  }) as SpectrumCard[];
  const AllCards = [...basicCards, ...advancedCards];
  const spectrumDeck = getSeededDeck(gameState.deckSeed, AllCards);

  return {
    gameState,
    localPlayer: {
      ...gameState.players[localPlayerId],
      id: localPlayerId,
    },
    clueGiver,
    spectrumCardX: spectrumDeck[gameState.deckIndex % spectrumDeck.length],
    spectrumCardY:
      spectrumDeck[(gameState.deckIndex + 1) % spectrumDeck.length],
    setGameState,
    setPlayerName,
  };
}
