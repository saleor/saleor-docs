# Diagnose app failures

Start with the failing installation, operation and response. Use request or delivery IDs to correlate records. Redact credentials, signatures and customer data.

| Symptom                   | First check                                                                                                                                                                                    | Confirm recovery                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Installation fails        | Fetch the [manifest](protocol-manifest.md) through the public HTTPS URL. Check installer permissions, tunnel origin and registration allowlist.                                                | The Dashboard loads the iframe and any configured [registration](protocol-auth.md) persists the correct app ID. |
| Installation missing      | Compare the exact `saleor-api-url`, including trailing slash, with the APL record and deployment environment.                                                                                  | A fresh handler reads that installation after restart.                                                          |
| Expired or rejected JWT   | Check [App Bridge](dashboard-appbridge.md) readiness, token refresh, app ID and [required staff permissions](permissions-access-scopes.md).                                                    | The intended user succeeds and an unauthorized user is denied.                                                  |
| Browser blocks a request  | Inspect the actual origin, preflight response and allowed headers. Distinguish a browser policy error from a GraphQL permission error.                                                         | The intended request works inside the Dashboard.                                                                |
| Signature fails           | Check [original bytes, event, installation and signing keys](webhook-verification.md).                                                                                                         | A new authentic delivery passes verification.                                                                   |
| No webhook or old payload | Compare installed events, activation, subscription and target URL with the current manifest. Inspect [delivery attempts](https://docs.saleor.io/developer/extending/webhooks/troubleshooting). | A new event reaches the handler with the expected fields.                                                       |

## Inspect a payload before delivery

Use an authenticated staff session with the event's permission. Pass the relevant object ID and the deployed subscription text to `webhookDryRun`. It serializes the first event in the query. Inspect both payload and errors.

```graphql
mutation PreviewWebhook($objectId: ID!, $query: String!) {
  webhookDryRun(objectId: $objectId, query: $query) {
    payload
    errors {
      field
      message
    }
  }
}
```

A dry run checks serialization. Trigger a real sandbox event to verify transport, signature handling and the business effect. Before using `eventDeliveryRetry`, check whether a previous attempt already applied the change.
