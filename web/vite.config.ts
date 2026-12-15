import { defineConfig } from "vite";
export default defineConfig({
  plugins: [
    {
      name: "version-offline-shell",
      apply: "build",
      enforce: "post",
      generateBundle(_, bundle) {
        const sw = bundle["sw.js"],
          entry = Object.values(bundle).find(
            (c) => c.type === "chunk" && c.isEntry && c.name === "index",
          );
        if (sw?.type === "chunk" && entry)
          sw.code = sw.code.replace(
            "duoplay-shell-v1",
            "duoplay-shell-" + entry.fileName,
          );
      },
    },
  ],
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
        manualChunks(id) {
          if (
            id.includes("commonjsHelpers") ||
            id.includes("vite/preload-helper") ||
            /node_modules\/(react|react-dom|scheduler)\//.test(id)
          )
            return "runtime";
        },
        entryFileNames: (c) =>
          c.name === "sw" ? "sw.js" : "assets/[name]-[hash].js",
      },
      onwarn(warn, log) {
        if (warn.code !== "MODULE_LEVEL_DIRECTIVE") log(warn);
      },
    },
  },
});
