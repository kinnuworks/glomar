// Every inline script in the generated pages must parse.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function html(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? html(p) : p.endsWith(".html") ? [p] : [];
  });
}

test("inline scripts in public/ pages parse", () => {
  for (const file of html("public")) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => new Function(m[1]), `${file}: inline script does not parse`);
    }
  }
});
