# Connect a Dashboard iframe

Initialize one [App Bridge](https://docs.saleor.io/developer/extending/apps/developing-apps/app-sdk/app-bridge) instance in the browser. With React, mount `AppBridgeProvider` around the app and read `appBridgeState` through `useAppBridge`. Wait for the handshake and `ready` before starting authenticated requests. When automatic ready notification is disabled, dispatch `actions.NotifyReady()` once the UI can respond.

## Send requests

Use `useAuthenticatedFetch` for the app's [protected routes](permissions-access-scopes.md). It sends `saleor-api-url` and `authorization-bearer` with the user JWT. For [direct GraphQL calls](data-graphql.md), use `appBridgeState.saleorApiUrl` and read `appBridgeState.token` at request time so `tokenRefresh` takes effect. Keep app credentials on the server.

Check `user.permissions` for staff access and `appPermissions` for installation grants. If the app needs a new grant, use the SDK's permission request action and recheck the result on return.

```typescript
appBridge.dispatch(actions.RequestPermissions(["MANAGE_ORDERS"], "/settings"));
```

## Keep the iframe in sync

Use the router integration supported by the project or dispatch `actions.UpdateRouting` when the in-app path changes. Use `actions.Redirect` for Dashboard navigation and `actions.Notification` for user feedback. Apply theme and locale on handshake and respond to `theme` and `localeChanged` events. Unsubscribe custom listeners on unmount.

Open the app inside the Dashboard. Verify a deep link survives reload, a token refresh permits the next request, and staff without permission see the appropriate restricted state.
