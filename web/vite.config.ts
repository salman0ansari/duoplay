import { defineConfig } from "vite";
export default defineConfig({
  server: {
    proxy: {
      "/live": { target: "ws://localhost:8080", ws: true },
      "/duos": "http://localhost:8080",
    },
  },
  build: {
    rollupOptions: {
      onwarn(warn, log) {
        if (warn.code !== "MODULE_LEVEL_DIRECTIVE") log(warn);
      },
    },
  },
});
