import { z } from "zod";
import { allLanguages } from "./Languages";

export type DeckLanguage = (typeof allLanguages)[number];

export function isDeckLanguage(value: string): value is DeckLanguage {
  return (allLanguages as readonly string[]).includes(value);
}

export const spectrumCardSchema = z.tuple([
  z.string().trim().min(1).max(120),
  z.string().trim().min(1).max(120),
]);

export type SpectrumCard = z.infer<typeof spectrumCardSchema>;

export const deckCardsSchema = z.object({
  basic: z.array(spectrumCardSchema).min(1).max(1000),
  advanced: z.array(spectrumCardSchema).min(1).max(1000),
});

export type DeckCards = z.infer<typeof deckCardsSchema>;

export const spectrumDeckSchema = z.object({
  language: z.enum(allLanguages),
  revision: z.int().positive(),
  basic: z.array(spectrumCardSchema).min(1),
  advanced: z.array(spectrumCardSchema).min(1),
});

export type SpectrumDeck = z.infer<typeof spectrumDeckSchema>;
