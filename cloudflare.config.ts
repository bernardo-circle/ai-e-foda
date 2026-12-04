import { bindings, defineConfig } from "cf/config";

const preview = process.env.DEPLOY_TARGET === "preview";
const database = preview
  ? { id: "a8fa9106-93bc-431e-8930-6ac242384f3a", name: "programacao-consagrados-preview" }
  : { id: "fd1f1c2e-2c73-4da7-8f37-364d8d186572", name: "programacao-consagrados" };

export default defineConfig({
  worker: {
    name: preview ? "programacao-consagrados-preview" : "programacao-consagrados",
    entrypoint: "src/index.ts",
    compatibilityDate: "2026-09-18",
    workersDev: true,
    previewUrls: false,
    assets: { runWorkerFirst: true, htmlHandling: "none" },
    env: {
      DB: bindings.d1(database),
      ASSETS: bindings.assets(),
    },
  },
});
