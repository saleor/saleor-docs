# Register an installation

Use this flow when the [manifest](protocol-manifest.md) declares `tokenTargetUrl`. The app's auth persistence layer (APL) stores the credentials issued to each installation. Choose an [APL implementation](../references/apl-implementations.md) shared by registration, webhooks and protected routes.

## Receive the token

Use `createAppRegisterHandler` for the project's framework. For Next.js App Router, export a POST handler from the registration route. Supply the configured APL and approved Saleor API URLs.

```typescript
import { createAppRegisterHandler } from "@saleor/app-sdk/handlers/next-app-router";

export const POST = createAppRegisterHandler({
  apl: saleorApp.apl,
  allowedSaleorUrls: [storeApiUrl],
});
```

For Pages Router, import the factory from `@saleor/app-sdk/handlers/next` and export the resulting handler as the route’s default export. For multiple stores, apply the project's [installation policy](https://docs.saleor.io/developer/extending/apps/installation-protection) before contacting any supplied URL.

## Implement the handshake without the SDK

1. Validate the `saleor-api-url` header against the installation policy. Read `auth_token` from the POST body. Keep credentials and request bodies out of logs.
2. Send the following [authenticated query](data-graphql.md) to that API using the received token. Reject GraphQL errors or a missing app ID.

```graphql
query InstalledApp {
  app {
    id
    permissions {
      code
    }
  }
}
```

3. Persist `saleorApiUrl`, `appId` and `token` together under the exact API URL. Use that installation's signing keys for [Dashboard JWTs](permissions-access-scopes.md) and [Saleor webhooks](webhook-verification.md). Refresh cached keys on rotation.
4. Return success only after the credentials are durable. Verify a fresh request can load the same app ID after restart and that an unknown store cannot read its credentials.
