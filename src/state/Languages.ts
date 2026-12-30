export const allLanguages = ["en", "de", "fr", "pt-BR", "it", "es"] as const;

export function roomLanguage(language: string) {
  return allLanguages.find((code) => code === language)
    ?? allLanguages.find((code) => code.split("-")[0] === language.split("-")[0])
    ?? "en";
}
