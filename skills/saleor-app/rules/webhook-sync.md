# Return a synchronous decision

Choose the [event and response schema](https://docs.saleor.io/developer/extending/webhooks/synchronous-events/overview) for the operation. Saleor waits for this result before completing the API request.

1. Define a subscription with the inputs needed for the decision. Check the event's allowed fields to avoid recursively triggering the same calculation. Generate the payload type and subscription document as in the [async example](webhook-async.md).
2. Use `SaleorSyncWebhook` with that document, the expected event, webhook path and APL. Register its manifest entry and apply [request verification](webhook-verification.md).
3. Return HTTP 200 and the event's JSON response directly. For [shipping filters](https://docs.saleor.io/developer/extending/webhooks/synchronous-events/shipping), use method IDs from the request. An empty `excluded_methods` array keeps all methods. For taxes, supply the required amounts for every line in request order. For transactions, follow the [payment flow](payment-app.md).

For example, an `ORDER_FILTER_SHIPPING_METHODS` handler can return this decision when the supplied method missed its cutoff.

```json
{
  "excluded_methods": [
    { "id": "U2hpcHBpbmdNZXRob2Q6MQ==", "reason": "Same-day delivery has closed." }
  ]
}
```

Each HTTP call has a [20-second round-trip limit](https://docs.saleor.io/developer/extending/webhooks/overview), including connection time. Multiple calls can exhaust the caller's timeout. Bound provider calls and move unrelated work off the request path.

Verify the result through the triggering Saleor operation. For a filter, check the method is excluded when the condition holds and available when it clears. A successful HTTP response alone cannot establish that Saleor applied the decision.
