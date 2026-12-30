import { deckCardsSchema, type DeckCards, type DeckLanguage } from "../src/state/SpectrumCards";
import en from "../seed/spectrum-cards/en.json";
import de from "../seed/spectrum-cards/de.json";
import es from "../seed/spectrum-cards/es.json";
import fr from "../seed/spectrum-cards/fr.json";
import it from "../seed/spectrum-cards/it.json";
import ptBR from "../seed/spectrum-cards/pt-BR.json";

export const seedDecks: Record<DeckLanguage, DeckCards> = {
  en: deckCardsSchema.parse(en),
  de: deckCardsSchema.parse(de),
  es: deckCardsSchema.parse(es),
  fr: deckCardsSchema.parse(fr),
  it: deckCardsSchema.parse(it),
  "pt-BR": deckCardsSchema.parse(ptBR),
};
