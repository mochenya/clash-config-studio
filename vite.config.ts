import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  root: "src",
  base: "./",
  plugins: [react(), tailwind()],
  publicDir: "../.generated",
  build: { target: "es2025", outDir: "../dist", emptyOutDir: true },
  server: {
    fs: { deny: ["**/configs/**", "**/*.deploy.yaml", "**/.env*", "**/.git/**", "**/*.{crt,pem}"] },
  },
});
