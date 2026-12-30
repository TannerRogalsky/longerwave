import {
  CounterGuess,
  GameState,
  RoundPhase,
  SpectrumValue,
  Team,
} from "./GameState";
import { GetScore } from "./GetScore";

export function ScoreCoopRound(gameState: GameState): Partial<GameState> {
  const effectivePointsScored = GetScore(
    gameState.spectrumTarget,
    gameState.guess
  );
  let finalState: Partial<GameState> = {
    roundPhase: RoundPhase.ViewScore,
  };

  if (effectivePointsScored === 4) {
    finalState.coopScore = gameState.coopScore + 3;
    finalState.coopBonusTurns = gameState.coopBonusTurns + 1;
  } else {
    finalState.coopScore = gameState.coopScore + effectivePointsScored;
  }

  return finalState;
}

export function IsCounterGuessCorrect(
  target: SpectrumValue,
  guess: SpectrumValue,
  counterGuess: CounterGuess
): boolean {
  const dx = target.x - guess.x;
  const dy = target.y - guess.y;

  // A perfect guess gives the opposing team no direction to guess.
  if (dx === 0 && dy === 0) {
    return false;
  }

  const horizontal = counterGuess.endsWith("left") ? "left" : "right";
  const vertical = counterGuess.startsWith("up") ? "up" : "down";

  const horizontalCorrect =
    dx === 0 || (horizontal === "left" ? dx < 0 : dx > 0);
  const verticalCorrect = dy === 0 || (vertical === "up" ? dy > 0 : dy < 0);

  return horizontalCorrect && verticalCorrect;
}

export function ScoreTeamRound(
  gameState: GameState,
  guessingTeam: Team,
  counterGuess: CounterGuess
): Partial<GameState> {
  const pointsScored = GetScore(gameState.spectrumTarget, gameState.guess);
  const wasCounterGuessCorrect = IsCounterGuessCorrect(
    gameState.spectrumTarget,
    gameState.guess,
    counterGuess
  );

  let finalState: Partial<GameState> = {
    roundPhase: RoundPhase.ViewScore,
    counterGuess,
  };

  if (guessingTeam === Team.Right) {
    finalState.rightScore = gameState.rightScore + pointsScored;
    finalState.leftScore =
      gameState.leftScore + (wasCounterGuessCorrect ? 1 : 0);
  }

  if (guessingTeam === Team.Left) {
    finalState.leftScore = gameState.leftScore + pointsScored;
    finalState.rightScore =
      gameState.rightScore + (wasCounterGuessCorrect ? 1 : 0);
  }

  return finalState;
}
