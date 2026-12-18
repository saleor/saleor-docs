---
name: saleor-storefront
description: Build or debug a Saleor storefront. Use for GraphQL setup, catalog pages, channel pricing, variant selection, stock and shipping, carts, guest checkout, and payments.
license: MIT
---

# Build a Saleor storefront

Inspect the project's routing, package manager, GraphQL client, generated types, locale handling and components. Reuse its conventions. Resolve the API URL and channel slug from existing configuration before asking for missing values.

Read the guide for the requested task.

- [Connect a storefront and build catalog pages](rules/catalog.md) covers queries, pagination, prices, media and variant selection.
- [Diagnose availability](rules/channels-purchasability.md) covers products missing from a channel, stock, shipping and stock webhooks.
- [Implement cart and checkout](rules/checkout-lifecycle.md) covers guest and signed-in shoppers, delivery, payment and recovery.

## API access

Use anonymous requests for public catalog data. Use a customer JWT for `me`, saved addresses and order history. Keep customer sessions separate from public caches. Use an app token only for a server-side operation that needs it. Never send that token to a browser or use it to populate a shared storefront cache.

Validate operations against the target store's schema and regenerate types when documents or the schema change. Check field permissions and deprecations in the [API reference](https://docs.saleor.io/api-reference). Find guides through [llms.txt](https://docs.saleor.io/llms.txt) and append `.md` to a page URL to read Markdown.
