# Agent Instructions

Initiate is an AI-assisted marketplace and collaboration platform where small and medium-sized enterprises find, compare, buy, and manage AI and digital services from solution providers. It runs as a single Cloudflare Worker at [initiate.dennise.me](https://initiate.dennise.me), deployed with Alchemy.

## Commands

- `just setup`: Install dependencies and generate the route tree.
- `just install`: Install dependencies from the frozen lockfile and generate the route tree.
- `just start`: Run the app through `alchemy dev` on port 3000, with local D1, R2, queues, Durable Objects, and workflows, applying migrations first.
- `just check`: Lint, format, and type check with Bun.
- `just test`: Run the Bun tests in `tests/`, which need no services.
- `just secure`: Scan for leaked secrets, vulnerable dependencies, unsafe workflows, and risky code. See [Security Checks](docs/guides/security-checks.md).
- `just plan`: Preview what `just deploy` would create, adopt, or change.
- `just deploy`: Create or update every resource, apply migrations, and deploy with Alchemy, using secrets from Infisical. Set `environment=<name>` to deploy another stage.
- `just destroy`: Delete every resource of a stage. Refuses to run without an explicit `environment`.

## Stack

TanStack Start with React 19 and Hono on Cloudflare Workers (D1, R2, Vectorize, Queues, Durable Objects, Workflows, Email, and RealtimeKit), deployed with Alchemy and Infisical, with Drizzle, Better Auth, the AI SDK with OpenRouter, shadcn/ui on Radix UI, Tailwind CSS 4, and Bun.

## Rules

- Declare Worker bindings and secrets in [`alchemy.run.ts`](alchemy.run.ts), list each secret in `.env.template`, and add it to the `dev` and `prod` environments of the `initiate` Infisical project. Keep production resource names unchanged, since production adopts them. See [0002](docs/decisions/0002-alchemy-and-infisical.md).
- Never pass the deployment's `CLOUDFLARE_API_TOKEN` to the Worker. RealtimeKit uses the Realtime-only `REALTIMEKIT_API_TOKEN`. See [0003](docs/decisions/0003-realtimekit-token.md).
- Generate migrations into `migrations/` with `bun x drizzle-kit generate`, and never edit or rename one that has been deployed.
- Render stored HTML only through `sanitizeHtml` from [`src/lib/sanitize.ts`](src/lib/sanitize.ts). See [0004](docs/decisions/0004-sanitize-rich-text.md).

## Documentation

- [Product Specifications](PRODUCT.md)
- [Design System](DESIGN.md)
- [Documentation Guidelines](docs/README.md)
- [Local Development](docs/guides/development.md)
- [Deployment](docs/guides/deployment.md)
- [Security Checks](docs/guides/security-checks.md)
