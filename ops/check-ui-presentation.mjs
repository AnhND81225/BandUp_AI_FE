// Verify that the visual migration leaves executable TSX behavior unchanged.
import { parsers } from "prettier/plugins/typescript";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const cwd = process.cwd();
const base = process.argv[2] || "origin/main";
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
for (const file of files) {
  const before = execFileSync("git", ["show", `${base}:${file}`], { cwd, encoding: "utf8" });
  const after = fs.readFileSync(`${cwd}/${file}`, "utf8");
  assert.deepEqual(
    normalize(parsers.typescript.parse(after)),
    normalize(parsers.typescript.parse(before)),
    file + " changed beyond presentation",
  );
}
console.log(
  `PASS ${files.length} TSX files: only className/formatting differ; JSX structure, text, handlers, validation, roles and disabled conditions preserved.`,
);
