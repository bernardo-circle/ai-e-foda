import { describe, expect, test } from "bun:test";
import config from "./cloudflare.config";

describe("Cloudflare Worker environments", () => {
  test("production keeps the production Worker and D1 binding", () => {
    const production = config({ isPreview: false });

    expect(production.worker.name).toBe("ai-eh-foda-meu-consagrado");
    expect(production.worker.env.DB.id).toBe("fd1f1c2e-2c73-4da7-8f37-364d8d186572");
  });

  test("branch previews use the test D1 without changing the Worker name", () => {
    const preview = config({ isPreview: true });

    expect(preview.worker.name).toBe("ai-eh-foda-meu-consagrado");
    expect(preview.worker.env.DB.id).toBe("a8fa9106-93bc-431e-8930-6ac242384f3a");
    expect(preview.worker.env.DB.id).not.toBe("fd1f1c2e-2c73-4da7-8f37-364d8d186572");
  });
});
