export function workerApiUrl(path: string): string {
  const base = import.meta.env.VITE_WORKER_URL || location.origin;
  return new URL(path, base).toString();
}
