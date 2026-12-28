import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  // Fora do fuso de São Paulo de propósito: a agenda não pode depender do computador
  test: { include: ["src/**/*.test.ts"], env: { TZ: "Asia/Tokyo" } },
});
