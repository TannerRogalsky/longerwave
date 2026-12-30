import { expect, test } from "vitest";
import { spectrumDeckSchema } from "./SpectrumCards";

test("rejects published decks over the card limit", () => {
  const card = ["Left", "Right"];
  const tooManyBasic = {
    language: "en",
    revision: 1,
    basic: Array.from({ length: 1001 }, () => card),
    advanced: [card],
  };
  expect(spectrumDeckSchema.safeParse(tooManyBasic).success).toBe(false);
  expect(
    spectrumDeckSchema.safeParse({
      ...tooManyBasic,
      basic: [card],
    }).success
  ).toBe(true);
});
