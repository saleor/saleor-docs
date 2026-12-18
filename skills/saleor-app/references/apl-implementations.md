# Choose an auth persistence layer

Use the same APL instance or backing store for every handler. Inspect the installed `@saleor/app-sdk` exports for adapter paths and peer dependencies. The following paths apply to 1.19.0.

| Deployment                     | Adapter                                            | Constraint                                                                                                 |
| ------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Local development              | `FileAPL` from `@saleor/app-sdk/APL/file`          | Each registration replaces the previous entry in `.saleor-app-auth.json`. Exclude it from version control. |
| One preconfigured installation | `EnvAPL` from `@saleor/app-sdk/APL/env`            | Supply `appId`, `token` and `saleorApiUrl` in the `env` option. Keep credential logging disabled.          |
| Serverless with Upstash        | `UpstashAPL` from `@saleor/app-sdk/APL/upstash`    | Configure `UPSTASH_URL` and `UPSTASH_TOKEN`. Lookup by API URL works, but `getAll()` throws.               |
| Self-hosted Redis              | `RedisAPL` from `@saleor/app-sdk/APL/redis`        | Supply a connected Redis client. Isolate storage across apps and environments.                             |
| Existing Vercel KV deployment  | `VercelKvApl` from `@saleor/app-sdk/APL/vercel-kv` | Requires `@vercel/kv`.                                                                                     |

For local development, create the app once and import it wherever the handlers need its APL.

```typescript
import { FileAPL } from "@saleor/app-sdk/APL/file";
import { SaleorApp } from "@saleor/app-sdk/saleor-app";

export const saleorApp = new SaleorApp({ apl: new FileAPL() });
```

For custom storage, implement the SDK's `APL` interface from `@saleor/app-sdk/APL`. Key `get`, `set` and `delete` by Saleor API URL. Persist the complete auth record, including cached keys when provided. If a scheduled job needs `getAll`, confirm the adapter can enumerate installations. Test registration, replacement and deletion across two stores before using shared storage.
