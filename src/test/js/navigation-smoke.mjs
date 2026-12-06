import assert from "node:assert/strict";
import { hrefWithCurrentHash } from "../../main/resources/static/js/navigation.mjs";

const current = "https://portfolio.example/ru/index.html#chess";
assert.equal(
  hrefWithCurrentHash("../en/index.html", current, "#chess"),
  "https://portfolio.example/en/index.html#chess"
);
assert.equal(
  hrefWithCurrentHash("../tt/index.html", current, "#music"),
  "https://portfolio.example/tt/index.html#music"
);
assert.equal(
  hrefWithCurrentHash("../ru/index.html", current, ""),
  "https://portfolio.example/ru/index.html"
);
