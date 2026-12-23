# Agent Instructions

Initiate is an AI-assisted marketplace and collaboration platform where small and medium-sized enterprises find, compare, buy, and manage AI and digital services from solution providers. It runs as the `initiate-app` Cloudflare Worker at [initiate.dennise.me](https://initiate.dennise.me), deployed with Alchemy.

## Commands

- `just setup`: Install dependencies and generate the route tree.
- `just install`: Install dependencies from the frozen lockfile and generate the route tree.
- `just start`: Run the app through `alchemy dev` on port 3000, with local D1, R2, queues, Durable Objects, and workflows, applying migrations first.
- `just check`: Lint, format, and type check with Bun.
- `just test`: Run the Bun tests in `tests/`, which need no services.
- `just secure`: Scan for leaked secrets, vulnerable dependencies, unsafe workflows, and risky code. See [Security Checks](docs/guides/security-checks.md).
- `just plan`: Preview what `just deploy` would create, adopt, or change.
- `just drift`: Report drift between the `production` stage and the live account without repairing it. Exits 2 on drift. A weekly workflow runs it.
- `just deploy`: Create or update every resource, apply migrations, and deploy with Alchemy, using secrets from Infisical. Set `environment=<name>` to deploy another stage.
- `just destroy`: Delete every resource of a stage. Refuses to run without an explicit `environment`.

## Stack

TanStack Start with React 19 and Hono on Cloudflare Workers (D1, R2, Vectorize, Queues, Durable Objects, Workflows, Email, and RealtimeKit), deployed with Alchemy and Infisical, with Drizzle, Better Auth, the AI SDK with OpenRouter, shadcn/ui on Radix UI, Tailwind CSS 4, and Bun.

## Rules

- Declare Worker bindings and secrets in [`alchemy.run.ts`](alchemy.run.ts), list each secret in `.env.template`, and add it to the `dev` and `prod` environments of the `initiate` Infisical project. Keep production resource names unchanged, since they are the live data, and never give the App the name of a live Worker. Production data and the Worker are protected from replacement and deletion. See [0002](docs/decisions/0002-alchemy-and-infisical.md).
- Derive values that follow from the stage, such as the app's URLs and display name, in `alchemy.run.ts` instead of storing them as secrets. See [0007](docs/decisions/0007-derive-deployment-values.md).
- Never pass the deployment's `CLOUDFLARE_API_TOKEN` to the Worker. The app calls Cloudflare APIs, such as RealtimeKit, with its own `CLOUDFLARE_APP_TOKEN`, and a new call adds only the permission it needs to that token. See [0003](docs/decisions/0003-app-cloudflare-token.md).
- Sign-in and sign-up check a Turnstile token and every credential request counts against a per-IP rate limit. See [0006](docs/decisions/0006-protect-production-and-harden-auth.md).
- Guard every API route in `src/lib/server/routes/` with the caller's session and membership, return only public user columns with `publicUser`, and put `createLimitMiddleware` on any route that calls a model, creates an embedding, or stores a file. See [API Limits](docs/guides/deployment.md#api-limits).
- Pass the room ID when uploading a file for a conversation, or anyone with its link can open it. See [ADR 0010](docs/decisions/0010-limit-conversation-files.md).
- Do not export components from route files. The router cannot split them, and anything they share is loaded twice.
- Generate migrations into `migrations/` with `bun x drizzle-kit generate`, and never edit or rename one that has been deployed.
- Render stored HTML only through `sanitizeHtml` from [`src/lib/sanitize.ts`](src/lib/sanitize.ts). See [0004](docs/decisions/0004-sanitize-rich-text.md).

## Documentation

- [Product Specifications](PRODUCT.md)
- [Design System](DESIGN.md)
- [Documentation Guidelines](docs/README.md)
- [Local Development](docs/guides/development.md)
- [Deployment](docs/guides/deployment.md)
- [Security Checks](docs/guides/security-checks.md)
