import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { buildSchema, NoDeprecatedCustomRule, parse, specifiedRules, validate } from "graphql";

test("storefront examples use current Saleor operations and fields", async () => {
  const schema = buildSchema(await readFile("schema/saleor.graphql", "utf8"));
  const directory = "skills/saleor-storefront/rules";
  for (const file of await readdir(directory)) {
    const source = await readFile(`${directory}/${file}`, "utf8");
    for (const [, query] of source.matchAll(/^```graphql\n([\s\S]+?)^```/gm)) {
      const errors = validate(schema, parse(query), [...specifiedRules, NoDeprecatedCustomRule]);
      assert.deepEqual(
        errors.map((error) => error.message),
        [],
        file,
      );
    }
  }
});
