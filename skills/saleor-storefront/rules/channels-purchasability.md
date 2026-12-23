# Diagnose availability by channel

Reproduce the problem with the shopper's channel slug, destination and public credentials. An app with product permissions can see unpublished data. A channel can serve multiple countries. Use the store's configured channel mapping. The `channels` query requires an authenticated app or staff user.

## Check the product and variant

1. Check that the channel is active, the product is published in it, and the publication date has passed. Check visibility in listings separately from access by slug.
2. Check the available-for-purchase date, variant channel listing and price. A listing alone does not make a product purchasable.
3. For tracked inventory, check stock, allocations, reservations and the warehouse's channel assignment. Check preorder limits separately. [quantityAvailable](https://docs.saleor.io/api-reference/products/objects/product-variant#quantity-available) describes the quantity available for one checkout.

## Check the stock mode

On Saleor 3.23 and later, query the shop setting. Earlier versions use shipping zones for stock availability.

```graphql
query StockAvailabilityMode {
  shop {
    id
    useLegacyShippingZoneStockAvailability
  }
}
```

- **Legacy mode (`true`)** applies to existing stores upgraded to 3.23 by default. Check that a warehouse with stock belongs to the channel and a shipping zone covering the destination in that channel. Check stock for the actual destination. Keep destination-dependent results out of shared caches across addresses.
- **Direct mode (`false`)** is the default for new installations. The warehouse-channel link determines stock availability independently of the destination. A shopper can add an item and still have no shipping method for their address.

For shippable orders, check the destination, zone, warehouse, channel, shipping method limits and external shipping apps. Show an actionable delivery message when the checkout has no eligible method. Keep that state separate from sold-out messaging.

## Diagnose silent stock webhooks

On Saleor 3.23 the following events require direct mode, even when the subscription was accepted.

- `PRODUCT_VARIANT_BACK_IN_STOCK_IN_CHANNEL`
- `PRODUCT_VARIANT_OUT_OF_STOCK_IN_CHANNEL`
- `PRODUCT_VARIANT_BACK_IN_STOCK_FOR_CLICK_AND_COLLECT`
- `PRODUCT_VARIANT_OUT_OF_STOCK_FOR_CLICK_AND_COLLECT`

The warehouse events `PRODUCT_VARIANT_BACK_IN_STOCK` and `PRODUCT_VARIANT_OUT_OF_STOCK` work in both modes. See the [stock guide](https://docs.saleor.io/developer/stock/overview).
