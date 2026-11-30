// Unit tests for the matcher and the statement writer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RECORDS, bestGuess, statement, distance } from "../lib/glomar.js";

const paths = RECORDS.map((r) => r.path);

test("swapped letters count as one edit", () => {
  assert.equal(distance("records", "recrods"), 1);
});

test("a misspelling of every record leads back to it", () => {
  const typos = {
    "/recrods": "/records",
    "/records/glomer-explorer": "/records/glomar-explorer",
    "/records/rfc9110": "/records/rfc-9110",
    "/records/procedur": "/records/procedure",
    "/colofon": "/colophon",
  };
  for (const [typo, want] of Object.entries(typos)) {
    assert.equal(bestGuess(typo, paths)?.candidate, want, typo);
  }
});

test("a mistyped section with an unknown tail still points at the section", () => {
  assert.equal(bestGuess("/recrods/2019/old-post.php", paths)?.candidate, "/records");
});

test("nonsense gets no guess rather than a wrong one", () => {
  for (const p of ["/ghost", "/deep/lost/page", "/x", "/.env"]) assert.equal(bestGuess(p, paths), null, p);
});

test("the same path always gets the same statement, and paths differ", () => {
  assert.deepEqual(statement("/ghost"), statement("/ghost"));
  const set = new Set();
  const samples = ["/a", "/b/c/d", "/2019/x", "/x.php", "/.env", "/wp-login.php", "/" + "z".repeat(70), "/caf%C3%A9", "/moon", "/lost/again"];
  for (const p of samples) set.add(statement(p).join(" "));
  assert.ok(set.size >= 8, `only ${set.size} distinct statements`);
});

test("every statement neither confirms nor denies", () => {
  for (const p of ["/a", "/b/c/d", "/.env"]) assert.match(statement(p)[0], /NEITHER CONFIRM NOR DENY/);
});
