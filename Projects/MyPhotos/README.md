# MyPhotos

A privacy-first, self-hostable photo management webapp with elegant UX and rock-solid architecture.

## Features

- **Privacy-First**: Self-hosted with no external dependencies
- **High Performance**: Virtualized grids, efficient search, background processing
- **Smart Organization**: Albums, tags, face detection (opt-in), location clustering
- **Advanced Search**: Full-text, EXIF, metadata, and similarity search
- **Secure Sharing**: Password-protected links with expiry options
- **PWA Support**: Offline-capable progressive web app

## Quick Start

### Prerequisites

- Node.js 18+ and npm 9+
- Docker and Docker Compose
- 4GB+ RAM available

### 1. Clone and Setup

```bash
git clone <your-repo>
cd MyPhotos
npm install
```

### 2. Start Infrastructure

```bash
npm run docker:up
```

This starts:
- PostgreSQL database
- Redis for caching/queues
- MinIO (S3-compatible storage)
- Meilisearch for search
- OpenTelemetry collector

### 3. Configure Environment

```bash
cp apps/web/.env.example apps/web/.env.local
# Edit .env.local with your settings
```

### 4. Setup Database

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 5. Start Development

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Project Structure

```
MyPhotos/
├── apps/
│   └── web/                 # Next.js web application
├── packages/
│   ├── ui/                  # Shared UI components
│   ├── config/              # Shared configuration
│   └── types/               # Shared TypeScript types
├── infra/                   # Infrastructure configuration
├── prisma/                  # Database schema and migrations
└── scripts/                 # Utility scripts
```

## Development

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend**: tRPC API + Prisma ORM + PostgreSQL
- **Storage**: S3-compatible (MinIO) with local fallback
- **Search**: Meilisearch + optional vector search
- **Testing**: Vitest + Playwright + k6

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests and documentation
5. Submit a pull request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Support

- [Documentation](docs/)
- [Architecture Decisions](docs/adr/)
- [Contributing Guide](CONTRIBUTING.md)
