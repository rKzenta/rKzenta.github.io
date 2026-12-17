import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { art } from "./tools/vite-art.ts";

export default defineConfig({
  plugins: [react(), tailwindcss(), art()],
});
