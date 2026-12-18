# Authorize staff actions

Any staff member can open an installed app. Define permissions per operation, including routes that read locally synced data.

| Decision                                         | Check                                                                                                                                  |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| What the app may do in background jobs           | Permissions granted to its installed app token                                                                                         |
| Which extension a staff member sees              | The extension's manifest permissions                                                                                                   |
| What a staff member may do through your API      | Verified Dashboard JWT and the operation's required staff permissions                                                                  |
| What the iframe may request directly from Saleor | [Intersection of staff and app permissions](https://docs.saleor.io/developer/extending/apps/architecture/server-and-client-side-calls) |

## Protect each route

1. Send the current App Bridge token and Saleor API URL with [authenticated fetch](dashboard-appbridge.md). Resolve the URL against the APL. Reject an unknown installation.
2. Use [createProtectedHandler](https://docs.saleor.io/developer/extending/apps/developing-apps/app-sdk/protected-handlers) or call `verifyJWT` from `@saleor/app-sdk/auth` before accessing tenant data. Supply the stored app ID, its API URL, the incoming token and the route's required permissions. Verification covers signature, expiry and app identity.
3. Scope every query to the verified installation. If an operation needs the app token, use it server-side only after authorizing the staff action. Return only the permitted fields.

For example, a Next.js App Router endpoint reading synced order totals could use this guard.

```typescript
import { createProtectedHandler } from "@saleor/app-sdk/handlers/next-app-router";

export const GET = createProtectedHandler(
  async (_request, { authData }) => Response.json(await readOrderTotals(authData.saleorApiUrl)),
  saleorApp.apl,
  ["MANAGE_ORDERS"],
);
```

The SDK requires **all** listed permissions. If a route accepts either of two roles, verify the JWT first and explicitly check for at least one permitted role against verified user permissions. In shared middleware, state whether a route adds to or replaces a baseline. A customer export may require `MANAGE_USERS` in addition to the dashboard's `MANAGE_ORDERS`.

Mirror these checks in the UI and skip queries for hidden data. Test the endpoint directly with an allowed user, a user missing one required permission and a token from another installation. Only the first should reach the data layer.
