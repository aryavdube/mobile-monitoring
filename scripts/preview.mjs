import { build } from "esbuild";
import { cpSync, writeFileSync } from "node:fs";
cpSync("public", "preview-build", { recursive: true });
await build({
  entryPoints: ["preview.tsx"],
  outdir: "preview-build",
  bundle: true,
  minify: true,
  jsx: "automatic",
  loader: { ".woff2": "file", ".woff": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
});
writeFileSync(
  "preview-build/index.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mobile Monitoring | Demo</title><link rel="stylesheet" href="./preview.css"><div id="app"></div><script>window.demoBase="__PORT_5000__"</script><script src="./preview.js"></script></html>',
);
