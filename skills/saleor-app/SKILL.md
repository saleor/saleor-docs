---
name: saleor-app
description: Build or troubleshoot Saleor apps. Use for manifests, installation, App SDK authentication, Dashboard extensions and permissions, GraphQL calls, settings, Saleor and provider webhooks, and payment processing.
license: MIT
metadata:
  author: saleor
  version: "1.1.0"
---

# Build a Saleor app

Check the target Saleor version and the project's existing routes, GraphQL generation and SDK exports. For a new project, start with the [app quickstart](https://docs.saleor.io/developer/extending/apps/quickstart). Follow the guide for the operation you're implementing.

## Install or update

- [Manifest and updates](rules/protocol-manifest.md) — choose a frontend-only or backend app, declare extensions and webhooks, or update an existing installation.
- [Registration and credentials](rules/protocol-auth.md) — accept an installation token and persist it per Saleor instance.
- [Troubleshooting](rules/dev-debug.md) — diagnose failed installs, rejected requests, missing deliveries and stale payloads.

## Work with staff and store data

- [Permissions](rules/permissions-access-scopes.md) — authorize each staff action before reading data or using app credentials.
- [App Bridge](rules/dashboard-appbridge.md) — initialize the Dashboard iframe, handle token refresh, sync navigation and request access.
- [GraphQL](rules/data-graphql.md) — choose credentials, generate operations and handle errors.
- [Settings](rules/data-settings.md) — isolate installation settings and encrypt secrets.

## Handle events and payments

- [Async webhooks](rules/webhook-async.md) — process notifications, queue work and handle retries.
- [Sync webhooks](rules/webhook-sync.md) — return a result during a Saleor request, such as a shipping or tax decision.
- [External webhooks](rules/webhook-external.md) — authenticate provider callbacks and route them to the right installation.
- [Payments](rules/payment-app.md) — initialize transactions, reconcile uncertain outcomes, capture and refund.

Use [the documentation index](https://docs.saleor.io/llms.txt) to find versioned fields and event contracts. Append `.md` to a documentation page URL to read Markdown.
