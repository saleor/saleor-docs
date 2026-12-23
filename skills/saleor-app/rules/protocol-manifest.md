# Install or update an app

Serve a public GET endpoint returning the [manifest](https://docs.saleor.io/developer/extending/apps/architecture/manifest) as JSON. Keep the app ID stable across releases. Declare the minimum permissions required by the app and its extensions. The installer needs `MANAGE_APPS` and every requested permission.

## Choose the installation flow

- A [frontend-only app](https://docs.saleor.io/developer/extending/apps/architecture/app-requirements) can serve an iframe and use the [App Bridge](dashboard-appbridge.md) user token. Omit `tokenTargetUrl` when the app needs no service token.
- For server-side API access, set `tokenTargetUrl` to the [registration endpoint](protocol-auth.md). Derive URLs from the deployment configuration. When using a tunnel, verify the browser can load `appUrl` and Saleor can reach the registration and webhook URLs over HTTPS.

### Frontend-only order popup

```json
{
  "id": "example.order-view",
  "version": "1.0.0",
  "name": "Order viewer",
  "appUrl": "https://example.com",
  "permissions": ["MANAGE_ORDERS"],
  "extensions": [
    {
      "label": "View order",
      "identifier": "view-order",
      "mount": "ORDER_DETAILS_MORE_ACTIONS",
      "target": "POPUP",
      "url": "/order",
      "permissions": ["MANAGE_ORDERS"]
    }
  ]
}
```

Read `orderId` from the popup's query parameters. Fetch that order with the current staff token so Saleor enforces the user's access.

### Backend order sync

An order integration using the SDK's `createManifestHandler` can return this object from its manifest factory. The [order webhook](webhook-async.md) supplies the event, target and subscription.

```typescript
import type { AppManifest } from "@saleor/app-sdk/types";

function manifest(appBaseUrl: string): AppManifest {
  return {
    id: "example.orders",
    name: "Order sync",
    version: "1.0.0",
    appUrl: appBaseUrl,
    tokenTargetUrl: `${appBaseUrl}/api/register`,
    permissions: ["MANAGE_ORDERS"],
    webhooks: [
      { ...orderCreatedWebhook.getWebhookManifest(appBaseUrl), identifier: "order-created" },
    ],
  };
}
```

Check the installed SDK's `AppManifest` and the target Saleor version before choosing fields. Set `requiredSaleorVersion` when the app depends on a particular version. Give extensions (3.23.19+) and webhooks (3.23.23+) stable, unique identifiers. For each [Dashboard extension](https://docs.saleor.io/developer/extending/apps/extending-dashboard-with-apps), check the mount's supported targets, URL format and [visibility permissions](permissions-access-scopes.md).

## Update an existing installation

Editing the served manifest leaves installed webhooks unchanged. Compare the live installation with the intended permissions, extensions, active events, target URLs and subscription fields.

1. For permission changes, obtain approval for the complete desired set through `appUpdate` or the Dashboard. Check what the installation actually granted.
2. Follow the [webhook migration guide](https://docs.saleor.io/developer/extending/apps/updating-app-webhooks). Match each existing webhook by ID or, on 3.23.27+, by identifier. Use `webhookUpdate` for changes and `webhookCreate` for missing entries. Keep handlers compatible with old deliveries during rollout.
3. Read back the installed configuration and [test a delivery](dev-debug.md). Repeating the migration should create no duplicates.

To replace a subscription, pass the complete subscription document as `query`. Staff must use the webhook ID. Only an app updating its own webhook can substitute `identifier` for `id`.

```graphql
mutation UpdateOrderSubscription($id: ID!, $query: String!) {
  webhookUpdate(id: $id, input: { query: $query }) {
    webhook {
      id
      subscriptionQuery
    }
    errors {
      field
      code
      message
    }
  }
}
```

Reinstalling changes the installation ID and can erase app metadata. Reserve it for disposable installations or a planned migration with a recovery path.
