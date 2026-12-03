import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "programacao-consagrados",
    entrypoint: "src/index.ts",
    compatibilityDate: "2026-09-18",
    workersDev: true,
    previewUrls: false,
    assets: { runWorkerFirst: true, htmlHandling: "none" },
    env: {
      DB: bindings.d1({ id: "fd1f1c2e-2c73-4da7-8f37-364d8d186572", name: "programacao-consagrados" }),
      ASSETS: bindings.assets(),
    },
  },
});
