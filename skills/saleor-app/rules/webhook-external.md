# Receive a provider callback

Expose a separate endpoint for the provider. Register it with the provider using a stable installation or account identifier. Keep Saleor's own webhook routes for events sent by Saleor.

1. Resolve the incoming identifier against stored installations to select a candidate signing secret. Treat query parameters, including `saleorApiUrl`, as routing hints only. Reject unknown installations.
2. Verify the provider's signature over the original request body according to its protocol. Confirm that the signed event belongs to the expected provider account and maps to the stored operation before using Saleor credentials.
3. Deduplicate by provider account and event ID. Handle early, repeated and out-of-order deliveries. Apply only valid state transitions. For [payments](payment-app.md), reconcile against the original attempt.
4. Acknowledge with a 2xx after processing or durable storage. When a matching operation is still being created and no queue accepted the event, use the provider's retry mechanism, such as a 503 for providers that retry server errors.

Verify a duplicate produces one effect and a callback signed for another account cannot update this store.
