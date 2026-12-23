# Catalog pages and variant selection

Connect the project's GraphQL client to the store's API endpoint. For a new storefront, start with an anonymous HTTP POST containing `query` and `variables` as JSON. Run the catalog query below with a configured channel slug. Confirm the response has no GraphQL errors and compare a published item's price and currency with the Dashboard.

For a typed project, point code generation at the target schema and include the operation files in its document paths. Run the project's generation command and import the generated documents into the client. The examples target Saleor 3.23.

## Product list

Pass the channel slug from the current route or store configuration. Include the channel and locale in cache keys. Reset pagination on channel or filter changes.

```graphql
query Catalog($channel: String!, $after: String, $where: ProductWhereInput) {
  products(channel: $channel, first: 20, after: $after, where: $where) {
    edges {
      node {
        id
        slug
        name
        thumbnail {
          url
          alt
        }
        category {
          name
          slug
        }
        pricing {
          priceRange {
            start {
              gross {
                amount
                currency
              }
            }
          }
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}
```

Pass `endCursor` as `after` while `hasNextPage` is true. For category and collection URLs, resolve the slug to an ID before filtering with `where.category.eq` or `where.collection.eq`. Distinguish an empty result from a failed request. Check publication and channel settings when expected products are missing.

## Product details

```graphql
query ProductDetails($channel: String!, $slug: String!, $after: String) {
  product(channel: $channel, slug: $slug) {
    id
    name
    description
    isAvailableForPurchase
    isAvailable
    thumbnail {
      url
      alt
    }
    media {
      type
      url
      alt
    }
    productType {
      assignedVariantAttributes(variantSelection: VARIANT_SELECTION) {
        attribute {
          id
          name
        }
      }
    }
    productVariants(first: 50, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          id
          name
          quantityAvailable
          media {
            type
            url
            alt
          }
          pricing {
            price {
              gross {
                amount
                currency
              }
            }
            priceUndiscounted {
              gross {
                amount
                currency
              }
            }
          }
          assignedAttributes {
            attribute {
              id
              name
            }
            ... on AssignedSingleChoiceAttribute {
              choice: value {
                name
                slug
              }
            }
            ... on AssignedSwatchAttribute {
              swatch: value {
                name
                slug
                hexColor
              }
            }
            ... on AssignedBooleanAttribute {
              boolean: value
            }
            ... on AssignedNumericAttribute {
              number: value
            }
          }
        }
      }
    }
  }
}
```

- Handle GraphQL errors before rendering a missing product as a 404. Parse the optional EditorJS description with a safe block renderer. Prefer the selected variant’s media, then the product gallery, thumbnail and a placeholder. Render each supported media type with appropriate controls.
- Format prices with `Intl.NumberFormat(locale, { style: "currency", currency })`. Follow the channel's tax display policy (the examples request gross prices). Preserve zero prices and omit missing ones. Show the selected variant's price in place of the listing minimum. Show a discount only when the current price is below the undiscounted price in the same currency and on the same tax basis.
- Load remaining variant pages before ruling out combinations. Match selection attribute IDs to the variant's assigned values. Show other attributes as details. Let shoppers change an option by clearing incompatible selections.
- Keep sold-out options visible and disable combinations with zero available quantity. A null count can mean untracked stock with no checkout limit. Never invent a count. Block purchase when `isAvailableForPurchase` is false even with stock. Product-level `isAvailable` cannot guarantee a particular variant or delivery method. Handle checkout errors.
- Resolve the selection to a specific variant ID before adding to cart. Auto-select a sole variant with no choices. Use a variant ID in the URL to restore a valid selection when sharing a link.

If an attribute is missing, check its assignment on the product type and storefront visibility in the Dashboard. Reproduce the query signed out. Saleor filters public data, and requesting the privileged `Attribute.visibleInStorefront` field itself can cause permission errors.

Verify a list and a detail page in the configured channel. Try a missing image, a sold-out combination and a change of variant price. For cart integration, follow the [checkout guide](checkout-lifecycle.md).
