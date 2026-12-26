import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { PDFDocument } from "pdf-lib";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

test("Every preliminary handout opens as a two-page PDF without activity data", async () => {
  const dir = mkdtempSync(join(tmpdir(), "manual-pdfs-"));
  try {
    const out = join(dir, "build.mjs");
    await build({
      stdin: {
        contents:
          "export {generateHandout} from './lib/handout'; export {seed} from './data/seed'",
        resolveDir: process.cwd(),
      },
      bundle: true,
      platform: "node",
      format: "esm",
      outfile: out,
    });
    const { seed, generateHandout } = await import(out);
    for (const [index, content] of seed.entries()) {
      const bytes = await generateHandout(content, index === 3);
      const pdf = await PDFDocument.load(bytes);
      assert.equal(pdf.getPageCount(), 2, content.title);
      assert.doesNotMatch(content.handout, /MM-\d{4}/);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
