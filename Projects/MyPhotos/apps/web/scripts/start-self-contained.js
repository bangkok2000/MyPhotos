#!/usr/bin/env node

/**
 * Self-contained startup script for MyPhotos
 * This script ensures the app runs completely offline with no external dependencies
 */

const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

console.log('🚀 Starting MyPhotos in self-contained mode...')

// Create data directories
const dataDir = path.join(__dirname, '..', 'data')
const storageDir = path.join(dataDir, 'storage')

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
  console.log('✅ Created data directory')
}

if (!fs.existsSync(storageDir)) {
  fs.mkdirSync(storageDir, { recursive: true })
  console.log('✅ Created storage directory')
}

// Create self-contained environment file if it doesn't exist
const envFile = path.join(__dirname, '..', '.env.local')
if (!fs.existsSync(envFile)) {
  const envContent = `# Self-contained MyPhotos Configuration
DATABASE_URL="file:./data/myphotos.db"
REDIS_URL="memory://localhost"
S3_ENDPOINT="file://./data/storage"
S3_BUCKET="photos"
S3_ACCESS_KEY="local"
S3_SECRET_KEY="local"
S3_REGION="local"
S3_FORCE_PATH_STYLE="true"
MEILISEARCH_URL="local://search"
MEILISEARCH_MASTER_KEY="local"
NEXTAUTH_SECRET="myphotos-self-contained-secret-key-for-local-development-only-change-in-production"
NEXTAUTH_URL="http://localhost:3000"
PRIVACY_MODE="strict"
FEATURES_FACES="false"
FEATURES_VECTORS="false"
FEATURES_ML="false"
RATE_LIMIT_MAX="100"
RATE_LIMIT_WINDOW="900000"
SELF_CONTAINED="true"
`
  fs.writeFileSync(envFile, envContent)
  console.log('✅ Created self-contained environment configuration')
}

console.log('✅ MyPhotos is configured for self-contained operation')
console.log('📦 No external services required (PostgreSQL, Redis, MinIO, Meilisearch)')
console.log('🔒 All data stored locally in ./data directory')
console.log('🌐 Starting web server...')

// Start the Next.js application
try {
  execSync('npm run dev', { stdio: 'inherit', cwd: path.join(__dirname, '..') })
} catch (error) {
  console.error('❌ Failed to start the application:', error.message)
  process.exit(1)
}

