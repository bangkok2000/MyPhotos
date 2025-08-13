#!/bin/bash

set -e

echo "🚀 Setting up MyPhotos development environment..."

# Check prerequisites
echo "📋 Checking prerequisites..."
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed. Aborting." >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm is required but not installed. Aborting." >&2; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "❌ Docker is required but not installed. Aborting." >&2; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "❌ Docker Compose is required but not installed. Aborting." >&2; exit 1; }

echo "✅ Prerequisites check passed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build shared packages
echo "🔨 Building shared packages..."
npm run build --workspace=packages/types
npm run build --workspace=packages/ui
npm run build --workspace=packages/config

# Start infrastructure
echo "🐳 Starting infrastructure services..."
npm run docker:up

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Generate Prisma client
echo "🗄️ Generating Prisma client..."
cd apps/web
npm run db:generate

# Run database migrations
echo "🔄 Running database migrations..."
npm run db:migrate

# Seed database
echo "🌱 Seeding database..."
npm run db:seed

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "   1. Copy apps/web/env.example to apps/web/.env.local"
echo "   2. Update the environment variables as needed"
echo "   3. Run 'npm run dev' from the root directory"
echo "   4. Visit http://localhost:3000"
echo ""
echo "🔑 Default login credentials:"
echo "   Username: admin"
echo "   Password: admin123"
echo ""
echo "📊 Service URLs:"
echo "   - Web App: http://localhost:3000"
echo "   - MinIO Console: http://localhost:9001"
echo "   - Adminer: http://localhost:8080"
echo "   - Meilisearch: http://localhost:7700"
echo ""
echo "Happy coding! 🚀"
