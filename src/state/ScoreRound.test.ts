import { GetScore } from "./GetScore";
import { IsCounterGuessCorrect } from "./ScoreRound";

test("Scores a perfect 2D guess as 4 points", () => {
  expect(GetScore({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe(4);
  expect(GetScore({ x: 5, y: 5 }, { x: 6, y: 5 })).toBe(3);
  expect(GetScore({ x: 5, y: 5 }, { x: 6, y: 6 })).toBe(3);
  expect(GetScore({ x: 5, y: 5 }, { x: 7, y: 5 })).toBe(2);
  expect(GetScore({ x: 5, y: 5 }, { x: 7, y: 6 })).toBe(0);
});

test("Checks counter guesses using 2D quadrants", () => {
  const target = { x: 1, y: 9 };
  const guess = { x: 3, y: 10 };

  expect(IsCounterGuessCorrect(target, guess, "down-left")).toBe(true);
  expect(IsCounterGuessCorrect(target, guess, "up-left")).toBe(false);
  expect(IsCounterGuessCorrect(target, guess, "down-right")).toBe(false);
});

test("Treats an equal axis as matching either side of the counter guess", () => {
  const target = { x: 1, y: 10 };
  const guess = { x: 3, y: 10 };

  expect(IsCounterGuessCorrect(target, guess, "up-left")).toBe(true);
  expect(IsCounterGuessCorrect(target, guess, "down-left")).toBe(true);
  expect(IsCounterGuessCorrect(target, guess, "up-right")).toBe(false);
});

test("Gives no counter guess point for an exact guess", () => {
  const target = { x: 3, y: 10 };
  const guess = { x: 3, y: 10 };

  expect(IsCounterGuessCorrect(target, guess, "up-left")).toBe(false);
  expect(IsCounterGuessCorrect(target, guess, "down-right")).toBe(false);
});
