# APL Implementations

## FileAPL (Development)

```typescript
import { FileAPL } from "@saleor/app-sdk/APL/file";
const apl = new FileAPL();
```

Stores in `.saleor-app-auth.json`. Single-tenant. Overwrites on each `set()`.

## EnvAPL (Single-Tenant Static)

```typescript
import { EnvAPL } from "@saleor/app-sdk/APL/env";
const apl = new EnvAPL({
  env: {
    appId: process.env.SALEOR_APP_ID,
    token: process.env.SALEOR_APP_TOKEN,
    saleorApiUrl: process.env.SALEOR_API_URL,
  },
});
```

Supply validated environment values. Keep `printAuthDataOnRegister` disabled to avoid logging credentials.

## UpstashAPL (Serverless)

```typescript
import { UpstashAPL } from "@saleor/app-sdk/APL/upstash";
const apl = new UpstashAPL();
// Reads: UPSTASH_URL, UPSTASH_TOKEN from env
```

Supports multiple installations. Look up a tenant by its Saleor API URL. Calling `getAll()` throws in SDK 1.19.0.

## RedisAPL (Self-Hosted)

```typescript
import { RedisAPL } from "@saleor/app-sdk/APL/redis";
const apl = new RedisAPL({ client: redisClient });
```

Uses `redis` library. Default hash key: `"saleor_app_auth"`. Multi-tenant.

## VercelKvApl (Vercel)

```typescript
import { VercelKvApl } from "@saleor/app-sdk/APL/vercel-kv";
const apl = new VercelKvApl();
// Reads: KV_URL, KV_REST_API_URL, KV_REST_API_TOKEN, KV_STORAGE_NAMESPACE from env
```

Requires `@vercel/kv` peer dependency.

## Custom APL

Implement the `APL` interface:

```typescript
import type { APL } from "@saleor/app-sdk/APL";

const customApl: APL = {
  get: async (saleorApiUrl) => db.findOne({ saleorApiUrl }),
  set: async (authData) => db.upsert(authData.saleorApiUrl, authData),
  delete: async (saleorApiUrl) => db.remove({ saleorApiUrl }),
  getAll: async () => db.findAll(),
  isReady: async () => ({ ready: true }),
  isConfigured: async () => ({ configured: true }),
};
```

## Selection Guide

| Scenario                       | APL                       |
| ------------------------------ | ------------------------- |
| Local development              | FileAPL                   |
| Single-tenant, env-only deploy | EnvAPL                    |
| Vercel + serverless            | UpstashAPL or VercelKvApl |
| Self-hosted, multi-tenant      | RedisAPL                  |
