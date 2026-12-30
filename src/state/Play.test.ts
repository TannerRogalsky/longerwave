import { GameState, GameType, InitialGameState, RoundPhase, Team } from "./GameState";
import { nextTeam, play, viewFor } from "./Play";
import { clientMessage } from "./RoomMessages";

function room(): GameState {
  const game = InitialGameState("en");
  for (const name of ["alice", "bob", "cara", "dan"]) {
    game.players[name] = { name, team: Team.Unset };
  }
  return game;
}

test("teams can only guess, counter and draw on their own turns", () => {
  let game = play(room(), "alice", { type: "setup", gameType: GameType.Teams });
  expect(play(game, "alice", { type: "start" })).toBe(game);
  for (const id of ["alice", "bob"]) game = play(game, id, { type: "team", team: Team.Left });
  for (const id of ["cara", "dan"]) game = play(game, id, { type: "team", team: Team.Right });
  game = play(game, "alice", { type: "start" });
  expect(game.rightScore).toBe(1);
  expect(play(game, "bob", { type: "clue", clue: "Oops" })).toBe(game);
  game = play(game, "alice", { type: "clue", clue: "Tea" });
  const move = { type: "move", guess: { x: 8, y: 11 } } as const;
  expect(play(game, "alice", move)).toBe(game);
  expect(play(game, "cara", move)).toBe(game);
  game = play({ ...game, spectrumTarget: { x: 9, y: 12 } }, "bob", move);
  game = play(game, "bob", { type: "submit" });
  expect(viewFor(game, "cara")).not.toHaveProperty("spectrumTarget");
  const counter = { type: "counter", direction: "up-right" } as const;
  expect(play(game, "bob", counter)).toBe(game);
  game = play(game, "dan", counter);
  expect(game).toMatchObject({ leftScore: 3, rightScore: 2, roundPhase: RoundPhase.ViewScore });
  expect(play(game, "cara", counter)).toBe(game);
  expect(play(game, "bob", { type: "draw" })).toBe(game);
  const next = play(game, "cara", { type: "draw" });
  expect(next.previousTurn).toMatchObject({ clue: "Tea", deckIndex: game.deckIndex });
  expect(next.clueGiver).toBe("cara");
  expect(viewFor(next, "alice")).not.toHaveProperty("spectrumTarget");
  expect(nextTeam({ ...game, leftScore: 10 })).toBeNull();
});

test("free play supports redraw and reset while keeping the roster", () => {
  let game = play(room(), "alice", { type: "setup", gameType: GameType.Freeplay });
  const index = game.deckIndex;
  game = play(game, "alice", { type: "redraw" });
  expect(game.deckIndex).toBe(index + 2);
  expect(play(game, "bob", { type: "remove", playerId: "alice" })).toBe(game);
  game = play(game, "alice", { type: "clue", clue: "Tea" });
  game = play(game, "bob", { type: "submit" });
  expect(game.roundPhase).toBe(RoundPhase.ViewScore);
  expect(play(game, "alice", { type: "draw" })).toBe(game);
  const reset = play(game, "bob", { type: "reset", keepDeck: true });
  expect(reset.players).toEqual(game.players);
  expect(reset.deckSeed).toBe(game.deckSeed);
  expect(reset.roundPhase).toBe(RoundPhase.SetupGame);
});

test.each([12, { x: -1, y: 10 }, { x: 10, y: 21 }, { x: 0.1, y: 0 }])(
  "rejects invalid coordinates %j",
  (guess) => {
    const parsed = clientMessage.safeParse({ type: "play", step: 1, action: { type: "move", guess } });
    expect(parsed.success).toBe(false);
  }
);
