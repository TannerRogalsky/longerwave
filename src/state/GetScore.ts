import { SpectrumValue } from "./GameState";

export function GetScore(target: SpectrumValue, guess: SpectrumValue) {
  const difference = Math.hypot(target.x - guess.x, target.y - guess.y);
  if (difference > 2) {
    return 0;
  }
  return 4 - Math.floor(difference);
}
