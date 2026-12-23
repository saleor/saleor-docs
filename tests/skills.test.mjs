import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { buildSchema, NoDeprecatedCustomRule, parse, specifiedRules, validate } from "graphql";
import { walk } from "../scripts/common.mjs";

const guides = new Map();
for (const file of await walk("skills")) {
  if (file.endsWith(".md") && !file.endsWith("README.md")) {
    guides.set(file, await readFile(file, "utf8"));
  }
}

test("each bundled guide is reachable from its skill through local links", () => {
  const reachable = new Set(
    [...guides.keys()].filter((file) => path.basename(file) === "SKILL.md"),
  );
  for (const file of reachable) {
    for (const [, href] of guides.get(file).matchAll(/\]\(([^)#]+\.md)\)/g)) {
      if (href.startsWith("https://")) continue;
      const target = path.join(path.dirname(file), href);
      assert(
        guides.has(target) && target.split(path.sep)[1] === file.split(path.sep)[1],
        `${file}: ${href} is outside the bundle or missing`,
      );
      reachable.add(target);
    }
  }
  assert.deepEqual(
    [...guides.keys()].filter((file) => !reachable.has(file)),
    [],
  );
});

test("skill examples use current Saleor operations and fields", async () => {
  const schema = buildSchema(await readFile("schema/saleor.graphql", "utf8"));
  const failures = [];
  for (const [file, source] of guides) {
    for (const [, query] of source.matchAll(/^```graphql\n([\s\S]+?)^```/gm)) {
      const errors = validate(schema, parse(query), [...specifiedRules, NoDeprecatedCustomRule]);
      for (const error of errors) failures.push(`${file}: ${error.message}`);
    }
  }
  assert.deepEqual(failures, []);
});
