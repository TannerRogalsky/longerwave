declare module "color-scheme" {
  const ColorScheme: any;
  export default ColorScheme;
}

declare module "seedrandom" {
  export default function seedrandom(seed?: string): () => number;
}
