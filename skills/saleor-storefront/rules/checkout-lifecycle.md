# Cart and checkout

Saleor uses a checkout as the cart. Follow the [Checkout API guide](https://docs.saleor.io/developer/checkout/api-guide) and the selected payment app's storefront instructions.

## Create and update a cart

1. On the first add, call `checkoutCreate` with the channel slug and a line containing the variant ID and quantity. Guests can add lines and complete checkout without a customer JWT. For signed-in shoppers, send their customer JWT when creating the checkout.
2. Keep the checkout ID private and scoped to the shopper and channel. Restore the checkout on reload. If a guest signs in, use `checkoutCustomerAttach` when appropriate. Keep carts separate when changing accounts or channels.
3. Use `checkoutLinesAdd` for more items and `checkoutLinesUpdate` to change quantities. Read both GraphQL errors and mutation payload errors. Render the returned totals and handle stock changes.
4. Set a guest email with `checkoutEmailUpdate` before payment if missing. For shippable lines, update the shipping address, fetch eligible delivery options and submit the selected ID with `checkoutDeliveryMethodUpdate`. Recheck options after address or line changes. Set the billing address as required.

## Pay and complete

Fetch current totals before initiating payment. Shipping price is zero when no delivery method is selected. Check delivery selection separately.

Follow the gateway's instructions for initialization, additional actions and confirmation. Call `transactionProcess` when the integration requires it. On a timeout, check the existing attempt before retrying. A new cart can hide an outstanding payment.

Call `checkoutComplete` when the checkout is ready. Handle errors or additional confirmation before clearing the saved checkout ID. Clear it after receiving the order. If completion times out, reconcile the outcome before starting another checkout.

## Diagnose payment failures

Read the checkout as the shopper. This query requires no privileged transaction fields.

```graphql
query Cart($id: ID!) {
  checkout(id: $id) {
    id
    lines {
      quantity
      variant {
        id
        name
      }
    }
    delivery {
      __typename
    }
    shippingPrice {
      gross {
        amount
        currency
      }
    }
    totalPrice {
      gross {
        amount
        currency
      }
    }
  }
}
```

Compare the total with the amount submitted to the gateway. For privileged diagnostics, [Checkout.transactions](https://docs.saleor.io/api-reference/checkout/objects/checkout#transactions) requires `MANAGE_CHECKOUTS` or `HANDLE_PAYMENTS`. Inspect the payment app and provider from an authorized environment. Keep these credentials out of the storefront.
