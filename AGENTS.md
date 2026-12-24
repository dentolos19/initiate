# Agent Instructions

Initiate is an AI-assisted marketplace and collaboration platform where small and medium-sized enterprises find, compare, buy, and manage AI and digital services from solution providers. It runs as the `initiate-app` Cloudflare Worker at [initiate.dennise.me](https://initiate.dennise.me), deployed with Alchemy.

## Commands

- `just start`: Runs the app on port 3000 through `alchemy dev`. It needs Cloudflare credentials in the shell, because semantic search has no local version. See [Local Development](docs/guides/development.md).
- `just check`: Lints, formats, and type checks. It can rewrite files.
- `just test`: Runs every test. They need no services.
- `bun test tests/<topic>.test.ts`: Runs one test file.
- `just secure`: Scans for leaked secrets, vulnerable dependencies, unsafe workflows, and risky code. See [Security Checks](docs/guides/security-checks.md).
- `just plan`: Previews what `just deploy` would change in production. A push to `main` deploys, so there is rarely a reason to run `just deploy` by hand. See [Deployment](docs/guides/deployment.md).
- `just drift`: Reports differences between production and the stack without repairing them. Exits 2 when it finds one.
- `bun x tsr generate`: Writes the route tree, which is not in Git. Run it after adding, moving, or removing a route file, or `just check` fails.

## Rules

- Declare Worker bindings and secrets in [`alchemy.run.ts`](alchemy.run.ts), list each secret in `.env.template`, and add it to the `dev` and `prod` environments of the `initiate` Infisical project. Keep production resource names unchanged, since they are the live data, and never give the App the name of a live Worker. Production data and the Worker are protected from replacement and deletion. See [0002](docs/decisions/0002-alchemy-and-infisical.md).
- Derive values that follow from the stage, such as the app's URLs and display name, in `alchemy.run.ts` instead of storing them as secrets. See [0007](docs/decisions/0007-derive-deployment-values.md).
- Never pass the deployment's `CLOUDFLARE_API_TOKEN` to the Worker. The app calls Cloudflare APIs, such as RealtimeKit, with its own `CLOUDFLARE_APP_TOKEN`, and a new call adds only the permission it needs to that token. See [0003](docs/decisions/0003-app-cloudflare-token.md).
- Sign-in and sign-up check a Turnstile token and every credential request counts against a per-IP rate limit. See [0006](docs/decisions/0006-protect-production-and-harden-auth.md).
- Put shared hooks in `src/hooks/`, browser code that calls the API in `src/lib/client/`, and server code in `src/lib/server/`. A server-only module outside that folder ends in `.server.ts`. See [0011](docs/decisions/0011-one-home-for-shared-code.md).
- Guard every API route in `src/lib/server/routes/` with the caller's session and membership through the checks in `src/lib/server/access/`, return only public user columns with `publicUser`, and put `createLimitMiddleware` on any route that calls a model, creates an embedding, or stores a file. See [API Limits](docs/guides/deployment.md#api-limits).
- Pass the room ID when uploading a file for a conversation, or anyone with its link can open it. See [0010](docs/decisions/0010-limit-conversation-files.md).
- Guard a page that needs a signed-in visitor with `beforeLoad: requireSession`.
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
