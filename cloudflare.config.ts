import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "longerwave",
    entrypoint,
    compatibilityDate: "2026-12-17",
    workersDev: true,
    observability: { enabled: true, traces: { enabled: true } },
    env: {
      CARDS: bindings.d1({ name: "longwave-cards" }),
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    exports: { Room: exports.durableObject({ storage: "sqlite" }) },
  },
});
