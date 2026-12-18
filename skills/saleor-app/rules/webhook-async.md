# Process an asynchronous event

Use an [async webhook](https://docs.saleor.io/developer/extending/webhooks/asynchronous-events) for notifications, indexing and background sync. If the caller needs an immediate decision, use a [sync webhook](webhook-sync.md).

## Define the payload once

Select the fields the worker consumes. Name the payload fragment so code generation produces both the fragment type and the subscription document.

```graphql
subscription OrderCreated {
  event {
    ...OrderCreatedPayload
  }
}

fragment OrderCreatedPayload on OrderCreated {
  order {
    id
    number
  }
}
```

Run the project's generator. Import the generated type and document in a shared module, then use the same webhook definition in the [manifest](protocol-manifest.md) and handler. For Next.js App Router, the definition can use the following SDK adapter.

```typescript
import { SaleorAsyncWebhook } from "@saleor/app-sdk/handlers/next-app-router";

export const orderCreatedWebhook = new SaleorAsyncWebhook<OrderCreatedPayloadFragment>({
  name: "Order created",
  webhookPath: "api/webhooks/order-created",
  event: "ORDER_CREATED",
  apl: saleorApp.apl,
  query: OrderCreatedDocument,
});
```

Export the POST handler from the route matching `webhookPath`. Supply a durable queue that handles duplicates by installation and order ID for this creation event.

```typescript
export const POST = orderCreatedWebhook.createHandler(async (_request, { payload, authData }) => {
  if (!payload.order) return new Response("Missing order", { status: 400 });
  await enqueueOrderSync(authData.saleorApiUrl, payload.order.id);
  return new Response(null, { status: 200 });
});
```

## Handle delivery failures

Apply [Saleor verification](webhook-verification.md). Acknowledge with HTTP 200 after processing or durable acceptance. Return a 5xx for a temporary queue failure. Saleor retries timeouts, unreachable endpoints and 5xx responses with exponential backoff. Redirects and 4xx responses stop retries. Keep HTTP handling within the 20-second round trip.

For events with deferred payload generation, the object can change between the triggering action and serialization. If consumers need an event-time snapshot, check the event's `payloadGeneration` support and queue the required fields with the order ID. A later API read returns the current order. [Inspect the installed subscription](dev-debug.md) and replay a delivery in a sandbox to verify one business effect across duplicate deliveries.
