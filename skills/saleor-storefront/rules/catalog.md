# Catalog pages and variant selection

Connect the project's GraphQL client to the store's API endpoint. If the project uses code generation, include these operations in its document paths and run its generation command. The examples target Saleor 3.23.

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

Pass `endCursor` as `after` while `hasNextPage` is true. For a category URL, resolve the slug to an ID before filtering with `where.category.eq`. Distinguish an empty result from a failed request. Check publication and channel settings when expected products are missing.

## Product details

```graphql
query ProductDetails($channel: String!, $slug: String!, $after: String) {
  product(channel: $channel, slug: $slug) {
    id
    name
    description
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

- Handle GraphQL errors before rendering a missing product as a 404. Parse the optional EditorJS description with a safe block renderer. Render supported media types, falling back to the thumbnail and then a placeholder.
- Format prices with `Intl.NumberFormat(locale, { style: "currency", currency })`. Follow the channel's tax display policy (the examples request gross prices). Preserve zero prices and omit missing ones. Show the selected variant's price in place of the listing minimum.
- Load remaining variant pages before ruling out combinations. Match selection attribute IDs to the variant's assigned values. Show other attributes as details. Let shoppers change an option by clearing incompatible selections.
- Keep sold-out options visible and disable combinations with zero available quantity. A null count can mean untracked stock with no checkout limit. Never invent a count. Check purchase eligibility separately and handle checkout errors.
- Resolve the selection to a specific variant ID before adding to cart. Auto-select a sole variant with no choices. Use a variant ID in the URL to restore a valid selection when sharing a link.

Verify a list and a detail page in the configured channel. Try a missing image, a sold-out combination and a change of variant price. For cart integration, follow the [checkout guide](checkout-lifecycle.md).
