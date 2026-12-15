// Bundles everything (server + inlined frontend) into ONE file: worker.js  (paste into the Cloudflare dashboard editor)
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const clientFiles = ["core", "auth", "chat", "social", "apps", "settings", "main"].map((n) => read(`client/${n}.js`));
const ASSETS = { html: read("client/index.html"), css: read("client/app.css"), js: '"use strict";\n' + clientFiles.join("\n"), icon: read("client/favicon.svg") };
writeFileSync(new URL("src/assets.js", import.meta.url), "export const ASSETS = " + JSON.stringify(ASSETS) + ";\n");
await build({ entryPoints: ["src/index.js"], bundle: true, format: "esm", outfile: "worker.js", target: "es2022", legalComments: "none", minify: false });
const out = readFileSync("worker.js", "utf8");
console.log("worker.js:", (out.length / 1024).toFixed(0) + " KB");
