---
name: saleor-configurator
description: Use Saleor Configurator to write config.yml, inspect a store, preview a diff, deploy configuration, or troubleshoot a sync.
license: MIT
---

# Configure a Saleor store

Use the project's installed `@saleor/configurator` version. When choosing a version, match the store's Saleor minor version (for example, Configurator 3.23.x for Saleor 3.23.x). Check the target URL before each store operation. Keep `SALEOR_TOKEN` in a secret store or an ignored environment file alongside `SALEOR_URL`.

## Choose the operation

- **Inspect an existing store.** Run `npx @saleor/configurator introspect --config snapshot.yml` with an unused filename to preserve local edits to `config.yml`. Compare the snapshot with the managed file. Exclude integration-owned metadata keys before copying changes back.
- **Edit configuration.** Run `npx @saleor/configurator schema` and check keys against that version's schema. Run `npx @saleor/configurator validate` offline to catch invalid fields and references. Unsupported keys can disappear during validation. Check that the intended fields survive in the diff.
- **Preview.** Run `npx @saleor/configurator diff` and review the target, changed fields and unexpected creations. Use `npx @saleor/configurator deploy --plan` to inspect deployment stages without writing. Remote-only entities can appear in the diff. Deploy creates and updates entities and leaves remote-only entities in place.
- **Apply an approved change.** Run `npx @saleor/configurator deploy` against the same target and file. Non-interactive runs can skip prompts. Run `diff` again to verify the intended changes took effect. After partial failure, earlier writes can remain. Inspect the report and compare again before retrying.

For a partial deployment, keep the same `--config` and `--include` or `--exclude` selection across diff, plan, deploy and verification. Include dependencies or confirm they already exist on the target store.

## Model a product type

Define shared product and variant attributes under `productAttributes`. Use `inputType` for the definition and an `attribute` object for the assignment. For example, on Saleor 3.23:

```yaml
shop:
  headerText: "Summer collection"
categories:
  - name: "Shoes"
    slug: "shoes"
productAttributes:
  - name: "Color"
    inputType: DROPDOWN
    values:
      - name: "Red"
productTypes:
  - name: "Running Shoe"
    isShippingRequired: true
    variantAttributes:
      - attribute: "Color"
```

A product references its `category` by slug (`shoes`) and its `productType` by name (`Running Shoe`). Changing an identifier can create another entity. To rename an existing entity, update it in the Dashboard and introspect into a separate directory to reconcile the file.

## Detailed guidance

Read the relevant guide maintained with [Configurator](https://github.com/saleor/configurator). Check the installed version's CLI help and schema when they differ from the latest guide.

- [Commands and flags](https://github.com/saleor/configurator/blob/main/skills/configurator-cli/SKILL.md)
- [Schema and identifiers](https://github.com/saleor/configurator/blob/main/SCHEMA.md)
- [Deployment workflow](https://github.com/saleor/configurator/blob/main/skills/configurator-workflow/SKILL.md)
- [Troubleshooting](https://github.com/saleor/configurator/blob/main/skills/configurator-troubleshoot/SKILL.md)
