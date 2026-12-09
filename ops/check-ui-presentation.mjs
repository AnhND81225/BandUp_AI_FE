// Verify that the visual migration leaves executable TSX behavior unchanged.
import { parsers } from "prettier/plugins/typescript";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const cwd = process.cwd();
const base = process.argv[2] || "origin/main";
const layout = process.argv.includes("--layout");
const files = execFileSync("git", ["diff", "--name-only", base], { cwd, encoding: "utf8" })
  .trim()
  .split("\n")
  .filter((f) => f.endsWith(".tsx"));
function normalize(n) {
  if (n === null || typeof n !== "object") return n;
  if (n.type === "JSXAttribute" && n.name?.name === "className") return undefined;
  if (n.type === "JSXText") {
    const text = n.value.replace(/\s+/g, " ").trim();
    return text ? { type: "JSXText", value: text } : undefined;
  }
  if (Array.isArray(n)) return n.map(normalize).filter((v) => v !== undefined);
  return Object.fromEntries(
    Object.entries(n)
      .filter(
        ([k]) =>
          !k.startsWith("__") &&
          !["loc", "range", "tokens", "comments", "raw", "rawText", "start", "end"].includes(k),
      )
      .map(([k, v]) => [k, normalize(v)])
      .filter(([, v]) => v !== undefined),
  );
}
function attributes(node, result = new Map()) {
  if (!node || typeof node !== "object") return result;
  if (node.type === "JSXAttribute" && node.name?.name !== "className") {
    const key = JSON.stringify(normalize(node));
    result.set(key, (result.get(key) || 0) + 1);
  }
  for (const [key, value] of Object.entries(node)) {
    if (["loc", "range", "tokens", "comments"].includes(key)) continue;
    if (Array.isArray(value)) value.forEach((child) => attributes(child, result));
    else if (value && typeof value === "object") attributes(value, result);
  }
  return result;
}
for (const file of files) {
  const before = execFileSync("git", ["show", `${base}:${file}`], { cwd, encoding: "utf8" });
  const after = fs.readFileSync(`${cwd}/${file}`, "utf8");
  if (layout) {
    // Approved DOM additions may add controls; existing behavior must stay reviewable.
    assert.ok(before.includes("\n  return ("), file + " has no supported render boundary");
    assert.equal(
      after.split("\n  return (", 1)[0],
      before.split("\n  return (", 1)[0],
      file + " changed pre-render logic",
    );
    const previous = attributes(parsers.typescript.parse(before));
    const current = attributes(parsers.typescript.parse(after));
    for (const [key, count] of previous)
      assert.ok(
        current.get(key) >= count,
        file + " dropped or changed an original attribute: " + key,
      );
  } else {
    assert.deepEqual(
      normalize(parsers.typescript.parse(after)),
      normalize(parsers.typescript.parse(before)),
      file + " changed beyond presentation",
    );
  }
}
console.log(
  layout
    ? `PASS ${files.length} TSX files: pre-render logic and every original non-style JSX attribute retained. Review new DOM and expressions with browser checks.`
    : `PASS ${files.length} TSX files: only className/formatting differ; JSX structure, text, handlers, validation, roles and disabled conditions preserved.`,
);
