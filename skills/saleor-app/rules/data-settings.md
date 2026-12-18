# Store installation settings

Use app `privateMetadata` for small settings tied to the installation. Keep data that must survive uninstall, large records and payment reconciliation state in durable external storage.

Create the [settings manager](https://docs.saleor.io/developer/extending/apps/developing-apps/app-sdk/settings-manager) with a client bound to the verified installation. Its cache must have the same scope. The optional `domain` parameter namespaces keys within that store. It cannot authenticate a tenant.

## Connect the SDK callbacks

Implement the installed SDK's `MetadataManagerConfig` from `@saleor/app-sdk/settings-manager`.

- `fetchMetadata` reads the installed app's `privateMetadata` and returns the key/value entries.
- `mutateMetadata` calls `updatePrivateMetadata` with that app's ID and returns the updated entries from the mutation. The manager consumes the returned array to refresh its cache.
- `deleteMetadata` calls `deletePrivateMetadata` with the app ID and keys. Resolve after checking the [mutation errors](data-graphql.md).

For example, return `updatePrivateMetadata.item.privateMetadata` from the write callback after checking for errors and a missing item. Keep the result server-side.

```graphql
mutation SaveAppSettings($appId: ID!, $entries: [MetadataInput!]!) {
  updatePrivateMetadata(id: $appId, input: $entries) {
    item {
      privateMetadata {
        key
        value
      }
    }
    errors {
      field
      code
      message
    }
  }
}
```

Use `MetadataManager` for preferences. For credentials, use a secret store or `EncryptedMetadataManager` with a stable server-side encryption key stored separately. Plan decryption and re-encryption before rotating the key.

Verify set, read and delete with a fresh manager. Use the same key on a second installation and confirm that changing the first leaves the second untouched.
