<img alt="Initiate" src="docs/banner.png">

[![Website: initiate.dennise.me](https://img.shields.io/badge/Website-initiate.dennise.me-3b7dd8?style=flat-square)](https://initiate.dennise.me)

---

Initiate is a marketplace where small and medium-sized businesses find, compare, and buy AI and digital services. Buyers describe what they need, and an AI advisor helps them narrow it down.

> [!NOTE]
> This is a concept project and is not for use in real situations.

<img alt="The Initiate marketplace" src="docs/demo.png">

## Features

- **Marketplace**: Search by keyword or meaning, and compare up to five services.
- **AI Advisor**: Describe a problem and get options that fit.
- **Orders**: Track milestones, invoices, payments, and refunds.
- **Messaging**: Chat, share files, and hold voice or video calls.
- **Community**: Post problems and receive proposals.
- **Providers**: Publish services with plans and pricing, and review their performance.

## Development

You need:

- [Bun](https://bun.sh) 1.5 or newer
- [Node.js](https://nodejs.org) 22.23 or newer
- [Just](https://just.systems)
- A Cloudflare account ID and API token, for semantic search

```sh
just setup
just start
```

Then open http://localhost:3000.

Secrets come from Infisical or a `.env` file. Set them up first by following [Local Development](docs/guides/development.md).

## Documentation

- [Local Development](docs/guides/development.md)
- [Deployment](docs/guides/deployment.md)
- [Security Checks](docs/guides/security-checks.md)
- [Agent Instructions](AGENTS.md)

## License

Licensed under the [MIT License](LICENSE).
