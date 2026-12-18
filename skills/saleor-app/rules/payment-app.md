# Implement a payment app

Follow the [payment app walkthrough](https://docs.saleor.io/developer/extending/apps/building-payment-app) for subscription fields and result types. Register [sync webhooks](webhook-sync.md) for the operations the integration supports.

## Initialize an attempt

Handle gateway setup through `PAYMENT_GATEWAY_INITIALIZE_SESSION` when needed. For `TRANSACTION_INITIALIZE_SESSION`, take the action, amount and currency from Saleor. The storefront supplies the payment method and opaque provider input. Keep short-lived payment tokens out of persistent storage and logs.

Before contacting the provider, persist a pending attempt with the installation, Saleor transaction, provider account and a stable reference. Reuse Saleor's `idempotencyKey` or a deterministic provider-safe equivalent for retries. Give separate funding sources, such as a gift card and a card payment, separate Saleor transactions.

Use a consistent `pspReference` for the attempt. If the provider returns a separate payment ID, persist its mapping to the attempt. For shopper authentication or further processing, handle `TRANSACTION_PROCESS_SESSION` against the same attempt.

## Capture, cancel or refund

Handle `TRANSACTION_CHARGE_REQUESTED`, `TRANSACTION_CANCELATION_REQUESTED` and `TRANSACTION_REFUND_REQUESTED` against the original transaction. Resolve the original provider payment and account even after channel configuration changes. Match current credentials by the stored provider account ID. If the account is unavailable, pause the action until access is restored. A local configuration ID can change when credentials are recreated.

Use the requested amount and a stable key per follow-up action. For granted refunds, preserve the granted refund ID across retries. Track the provider refund ID separately so two legitimate partial refunds of the same amount remain distinct.

## Reconcile uncertain outcomes

A timeout can occur after money moves. Keep the attempt pending while checking provider state. Verify the object ID, final status, amount, currency and relationship to the original payment before reporting success. An HTTP success alone is insufficient.

Process [provider callbacks](webhook-external.md) idempotently and report confirmed changes with `transactionEventReport`. Reconcile delayed responses with previously recorded events so older callbacks cannot reverse a final outcome.

If the report times out, check the Saleor transaction's events for the same type, `pspReference` and amount. If missing, retry the same report and inspect `errors` and `alreadyProcessed`. Never repeat the provider charge or refund to repair a missing Saleor event.

```graphql
mutation ReportCharge($id: ID!, $reference: String!, $amount: PositiveDecimal!) {
  transactionEventReport(id: $id, pspReference: $reference, type: CHARGE_SUCCESS, amount: $amount) {
    alreadyProcessed
    errors {
      field
      code
      message
    }
  }
}
```

Exercise a timeout followed by a successful callback, a duplicate callback and a partial refund after a channel configuration change. Confirm the provider performed each requested action once and the Saleor transaction reflects the same amounts.
