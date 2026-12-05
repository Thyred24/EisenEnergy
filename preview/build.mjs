import { createRequire } from "module";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import path from "path";
const require = createRequire("/opt/npm-tools/node_modules/");
const esbuild = require("esbuild");
const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "preview/dist");
mkdirSync(out, { recursive: true });
const alias = {
  "next/link": path.join(root, "preview/shims/link.tsx"),
  "next/navigation": path.join(root, "preview/shims/navigation.ts"),
  "server-only": path.join(root, "preview/shims/empty.ts"),
  "@": path.join(root, "src"),
  react: "/opt/npm-tools/node_modules/react",
  "react-dom": "/opt/npm-tools/node_modules/react-dom",
};
const r = await esbuild.build({
  entryPoints: [path.join(root, "preview/main.tsx")],
  bundle: true, minify: true, format: "iife", target: "es2020", jsx: "automatic",
  outdir: out, entryNames: "app", alias, nodePaths: ["/opt/npm-tools/node_modules"],
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_CURRENCY": '"TRY"', "process.env.NEXT_PUBLIC_LOCALE": '"tr-TR"', "process.env.NEXT_PUBLIC_PREVIEW": '"1"' },
  loader: { ".css": "css" }, logLevel: "warning", metafile: true,
});
let js = readFileSync(path.join(out, "app.js"), "utf8");
let css = readFileSync(path.join(out, "app.css"), "utf8");
const brand = path.join(root, "public/brand");
const assets = { "eisen-mark.webp": "image/webp", "eisen-wordmark.webp": "image/webp", "eisen-lockup.webp": "image/webp", "eisen-mark-96.png": "image/png" };
for (const [f, mime] of Object.entries(assets)) {
  const uri = `data:${mime};base64,${readFileSync(path.join(brand, f)).toString("base64")}`;
  js = js.split(`/brand/${f}`).join(uri);
}
const fonts = `:root{--font-sora:"Sora";--font-plex:"IBM Plex Sans";--font-plex-mono:"IBM Plex Mono"}`;
const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Eisen Energy Önizleme</title>
<meta name="description" content="Eisen Energy web platformu tarayıcı önizlemesi">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap" rel="stylesheet">
<style>${fonts}${css}</style></head><body><div id="root"></div><script>${js.replace(/<\/script/g, "<\\/script")}</script></body></html>`;
writeFileSync(path.join(out, "index.html"), html);
console.log("ok", (html.length / 1024).toFixed(0) + " KB", r.warnings.length, "uyarı");
