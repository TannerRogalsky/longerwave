import { useEffect, useState } from "react";
import { spectrumDeckSchema, type SpectrumDeck } from "../../state/SpectrumCards";
import { workerApiUrl } from "../../state/WorkerApi";

const cache = new Map<string, Promise<SpectrumDeck>>();

function loadSpectrumDeck(language: string, revision: number) {
  const key = `${language}:${revision}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = fetch(
      workerApiUrl(
        `/api/spectrum-cards/${encodeURIComponent(language)}/${revision}`
      )
    )
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Unable to load cards (${response.status})`);
        }
        return spectrumDeckSchema.parse(await response.json());
      })
      .catch((error) => {
        cache.delete(key);
        throw error;
      });
    cache.set(key, pending);
  }
  return pending;
}

export function useSpectrumDeck(
  language: string | undefined,
  revision: number | undefined
) {
  const key =
    language !== undefined && revision !== undefined
      ? `${language}:${revision}`
      : undefined;
  const [state, setState] = useState<{
    key: string;
    deck?: SpectrumDeck;
    error?: string;
  }>();

  useEffect(() => {
    if (language === undefined || revision === undefined || key === undefined) {
      return;
    }
    let cancelled = false;
    loadSpectrumDeck(language, revision)
      .then((deck) => {
        if (!cancelled) setState({ key, deck });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            key,
            error: error instanceof Error ? error.message : "Unable to load cards",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, language, revision]);

  if (!state || state.key !== key) {
    return {};
  }
  return { deck: state.deck, error: state.error };
}
