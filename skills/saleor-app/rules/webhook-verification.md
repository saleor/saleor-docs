# Authenticate a Saleor HTTP webhook

Use the SDK's webhook handler with the installation's APL and the expected event. Pass the original request through. In Next.js Pages Router, export `const config = { api: { bodyParser: false } }` from the route. In App Router, leave the request body unread for the handler.

For a custom handler, follow the [payload signature protocol](https://docs.saleor.io/developer/extending/webhooks/payload-signature).

1. Accept POST and check `saleor-event` against the route's event. Look up `saleor-api-url` in the APL. Reject unknown installations before fetching keys or processing data.
2. Preserve the exact request bytes. For a standard Saleor webhook, verify the detached RS256 JWS in `saleor-signature` (`header..signature`) with those bytes and the registered store's public keys from `/.well-known/jwks.json`. Refresh cached keys once on key rotation. Legacy webhooks configured with a secret key use HMAC-SHA256 instead.
3. Only after verification, parse the payload and act in the verified installation's scope. Check that the event shape matches the deployed subscription.

Verify a real delivery succeeds. Altering the body, switching the installation or sending the wrong event must leave application state unchanged. [Provider callbacks](webhook-external.md) use the provider's signature scheme.
