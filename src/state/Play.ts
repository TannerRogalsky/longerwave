import { GameState, GameType, GameView, InitialGameState, RoundPhase, Team, TeamReverse } from "./GameState";
import { GetScore } from "./GetScore";
import { NewTeamGame } from "./NewGame";
import { NewRound } from "./NewRound";
import { RandomSpectrumTarget } from "./RandomSpectrumTarget";
import type { GameAction } from "./RoomMessages";
import { ScoreCoopRound, ScoreTeamRound } from "./ScoreRound";

export function viewFor(game: GameState, id: string): GameView {
  const { spectrumTarget, ...publicState } = game;
  return game.roundPhase === RoundPhase.ViewScore || id === game.clueGiver
    ? game
    : publicState;
}

export function nextTeam(game: GameView): Team | null {
  if (game.gameType === GameType.Cooperative) {
    return game.turnsTaken >= 7 + game.coopBonusTurns ? null : Team.Unset;
  }
  if (game.gameType === GameType.Freeplay) return Team.Unset;
  const { leftScore, rightScore, spectrumTarget, guess } = game;
  if (Math.max(leftScore, rightScore) >= 10 && leftScore !== rightScore) return null;
  const current = game.players[game.clueGiver].team;
  const behind = current === Team.Left ? leftScore < rightScore : rightScore < leftScore;
  if (behind && spectrumTarget && GetScore(spectrumTarget, guess) === 4) return current;
  return TeamReverse(current);
}

// Every action is applied to the latest room state, never a client-supplied snapshot.
export function play(game: GameState, id: string, action: GameAction): GameState {
  const player = game.players[id];
  if (!player) return game;
  const { roundPhase: phase, gameType, players, clueGiver } = game;
  const teams = gameType === GameType.Teams;
  const giver = players[clueGiver];
  const canGuess = phase === RoundPhase.MakeGuess && id !== clueGiver &&
    (!teams || player.team === giver.team);

  switch (action.type) {
    case "setup":
      if (phase !== RoundPhase.SetupGame) return game;
      return action.gameType === GameType.Teams
        ? { ...game, roundPhase: RoundPhase.PickTeams }
        : { ...game, ...NewRound(id, game), gameType: action.gameType };
    case "team":
      if (!teams || phase === RoundPhase.SetupGame ||
          (phase !== RoundPhase.PickTeams && player.team !== Team.Unset)) return game;
      return { ...game, players: { ...players, [id]: { ...player, team: action.team } } };
    case "start":
      if (phase !== RoundPhase.PickTeams || player.team === Team.Unset) return game;
      return { ...game, ...NewTeamGame(id, game) };
    case "redraw":
      if (phase !== RoundPhase.GiveClue || id !== clueGiver || gameType === GameType.Cooperative) return game;
      return { ...game, deckIndex: game.deckIndex + 2, spectrumTarget: RandomSpectrumTarget() };
    case "clue":
      if (phase !== RoundPhase.GiveClue || id !== clueGiver) return game;
      return { ...game, clue: action.clue, roundPhase: RoundPhase.MakeGuess };
    case "move":
      if (!canGuess || (game.guess.x === action.guess.x && game.guess.y === action.guess.y)) return game;
      return { ...game, guess: action.guess };
    case "submit":
      if (!canGuess) return game;
      if (teams) return { ...game, roundPhase: RoundPhase.CounterGuess };
      if (gameType === GameType.Cooperative) return { ...game, ...ScoreCoopRound(game) };
      return { ...game, roundPhase: RoundPhase.ViewScore };
    case "counter":
      if (phase !== RoundPhase.CounterGuess || player.team !== TeamReverse(giver.team)) return game;
      return { ...game, ...ScoreTeamRound(game, giver.team, action.direction) };
    case "draw":
      if (phase !== RoundPhase.ViewScore || id === clueGiver || nextTeam(game) !== player.team) return game;
      return { ...game, ...NewRound(id, game) };
    case "remove": {
      if (action.playerId === clueGiver || !players[action.playerId]) return game;
      const remaining = { ...players };
      delete remaining[action.playerId];
      return { ...game, players: remaining };
    }
    case "reset": {
      const reset = InitialGameState(game.deckLanguage, game.deckRevision);
      for (const [key, p] of Object.entries(players)) {
        reset.players[key] = { name: p.name, team: Team.Unset };
      }
      if (action.keepDeck) {
        reset.deckSeed = game.deckSeed;
        reset.deckIndex = game.deckIndex;
      }
      return reset;
    }
  }
}
