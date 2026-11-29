import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  test: {
    environment: "jsdom",
    globals: true,
    testTimeout: 15000,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    env: {
      NEXT_PUBLIC_GOOGLE_SCRIPT_URL:
        "https://script.google.com/macros/s/AKfycbxEtJYskeSzJZJIwhouHdeiMM7WrJOoJCjQ-Z8WdqqTLGFBikrddVIfhK-7XThfvxZL/exec",
    },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
