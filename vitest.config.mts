import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Chaque test part de variables d'environnement propres (voir vi.stubEnv)
    unstubEnvs: true,
    unstubGlobals: true,
    restoreMocks: true,
  },
});
