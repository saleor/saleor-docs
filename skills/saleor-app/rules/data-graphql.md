# Call Saleor's GraphQL API

Select the caller before building the client.

- For direct Dashboard requests, use the current [App Bridge](dashboard-appbridge.md) user token. A staff action routed through your backend still needs [server authorization](permissions-access-scopes.md).
- For a verified webhook or authenticated background job, use the matching APL record's `saleorApiUrl` and `token`. Keep credentials and client caches isolated by installation and caller.

Saleor accepts `Authorization: Bearer <token>`. If a proxy uses that header, send `Authorization-Bearer: <token>` instead. These are [Saleor API headers](https://docs.saleor.io/api-usage/authentication). Your app's protected endpoints have their own header contract.

## Add an operation

Check fields and required permissions against the target schema. Put the operation in the project's GraphQL document paths, run its code generator and import the generated document. Use a GraphQL client that accepts document nodes or serialize the operation with `print` before sending it as a query string.

Check transport failures, top-level GraphQL errors and mutation payload errors before accepting a write. Read back the changed fields as the intended caller. If an app token works but an iframe request fails, compare the staff and installation permissions before requesting additional access.
