import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = resolve(process.argv[2] ?? "target/site");
const htmlFiles = [];

function collectHtml(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) collectHtml(path);
    else if (entry.name.endsWith(".html")) htmlFiles.push(path);
  }
}

collectHtml(root);
assert.ok(htmlFiles.length > 0, `No exported HTML files found under ${root}`);

for (const htmlFile of htmlFiles) {
  const html = readFileSync(htmlFile, "utf8");
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  const baseUrl = pathToFileURL(htmlFile);

  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const value = match[1];
    if (value.startsWith("#")) {
      assert.ok(ids.has(value.slice(1)), `Broken anchor ${value} in ${htmlFile}`);
      continue;
    }

    const url = new URL(value, baseUrl);
    if (url.protocol !== "file:") continue;
    const target = fileURLToPath(url);
    assert.ok(existsSync(target), `Broken local asset or link ${value} in ${htmlFile}`);
  }
}
