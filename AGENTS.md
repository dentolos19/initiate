# Agent Instructions

Initiate is an AI-assisted marketplace where small and medium-sized enterprises find, compare, buy, and manage AI and digital services. It runs as one Cloudflare Worker, deployed with Alchemy.

## Commands

- `just check`: Lints, formats, and type checks. It can rewrite files, and it needs the route tree: run `bun x tsr generate` after adding, moving, or removing a route file.
- `just test`: Runs every test. It needs no services.
- `bun test tests/<topic>.test.ts`: Runs one test file.
- `just secure`: Runs the [security checks](docs/guides/security-checks.md). It needs Docker and uv.

## Rules

- Pushing to `main` deploys production.
- Production resource names in [`alchemy.run.ts`](alchemy.run.ts) are the live data, so never change them, and never give the App the name of another live Worker. See [0002](docs/decisions/0002-alchemy-and-infisical.md).
- Derive values that follow from the stage, such as URLs and display names, in `alchemy.run.ts` instead of storing them as secrets. See [0007](docs/decisions/0007-derive-deployment-values.md).
- Never pass the deployment's `CLOUDFLARE_API_TOKEN` to the Worker. The app has its own `CLOUDFLARE_APP_TOKEN`, which holds only the permissions its calls need. See [0003](docs/decisions/0003-app-cloudflare-token.md).
- Guard every API route with the caller's session and the checks in `src/lib/server/access/`, and return only public user columns with `publicUser`. Guard a page with `beforeLoad: requireSession`.
- Put `createLimitMiddleware` on any route that calls a model, creates an embedding, or stores a file. Rate limiter `namespaceId`s are shared by every Worker in the Cloudflare account. Initiate uses the 1100s.
- Pass the room ID when uploading a file for a conversation, or anyone with its link can open it. See [0010](docs/decisions/0010-limit-conversation-files.md).
- Render stored HTML only through `sanitizeHtml` from [`src/lib/sanitize.ts`](src/lib/sanitize.ts). See [0004](docs/decisions/0004-sanitize-rich-text.md).
- End the name of a server-only module outside `src/lib/server/` in `.server.ts`. See [0011](docs/decisions/0011-one-home-for-shared-code.md).
- Do not export components from route files. The router cannot split them, and anything they share is loaded twice.

## Documentation

- [Product Specifications](PRODUCT.md)
- [Design System](DESIGN.md)
- [Documentation Guidelines](docs/README.md)
- [Local Development](docs/guides/development.md)
- [Deployment](docs/guides/deployment.md)
- [Security Checks](docs/guides/security-checks.md)
