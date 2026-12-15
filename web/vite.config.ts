import { defineConfig } from "vite";
export default defineConfig({
  server: {
    proxy: {
      "/live": { target: "ws://localhost:8080", ws: true },
      "/duos": "http://localhost:8080",
      "/push-key": "http://localhost:8080",
    },
  },
  build: {
    rollupOptions: {
      input: { index: "index.html", sw: "src/services/sw.ts" },
      output: {
        entryFileNames: (c) =>
          c.name === "sw" ? "sw.js" : "assets/[name]-[hash].js",
      },
      onwarn(warn, log) {
        if (warn.code !== "MODULE_LEVEL_DIRECTIVE") log(warn);
      },
    },
  },
});
