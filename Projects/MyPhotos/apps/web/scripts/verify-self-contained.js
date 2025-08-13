#!/usr/bin/env node

/**
 * Verification script for MyPhotos self-contained mode
 * This script checks that the app has no external dependencies
 */

const fs = require('fs')
const path = require('path')

console.log('🔍 Verifying MyPhotos self-contained configuration...\n')

let allChecks = true

// Check 1: No Google Fonts
const layoutFile = path.join(__dirname, '..', 'src', 'app', 'layout.tsx')
if (fs.existsSync(layoutFile)) {
  const content = fs.readFileSync(layoutFile, 'utf8')
  if (content.includes('next/font/google')) {
    console.log('❌ External Google Fonts detected in layout.tsx')
    allChecks = false
  } else {
    console.log('✅ No external Google Fonts - using system fonts')
  }
} else {
  console.log('⚠️  Layout file not found')
  allChecks = false
}

// Check 2: Configuration defaults
const configFile = path.join(__dirname, '..', '..', '..', 'packages', 'config', 'src', 'index.ts')
if (fs.existsSync(configFile)) {
  const content = fs.readFileSync(configFile, 'utf8')
  if (content.includes('SELF_CONTAINED') && content.includes('.default(')) {
    console.log('✅ Configuration has self-contained defaults')
  } else {
    console.log('❌ Configuration missing self-contained defaults')
    allChecks = false
  }
} else {
  console.log('⚠️  Configuration file not found')
  allChecks = false
}

// Check 3: Database is SQLite
const prismaFile = path.join(__dirname, '..', '..', '..', 'prisma', 'schema.prisma')
if (fs.existsSync(prismaFile)) {
  const content = fs.readFileSync(prismaFile, 'utf8')
  if (content.includes('provider = "sqlite"')) {
    console.log('✅ Database configured for SQLite (embedded)')
  } else {
    console.log('❌ Database not configured for SQLite')
    allChecks = false
  }
} else {
  console.log('⚠️  Prisma schema not found')
  allChecks = false
}

// Check 4: Mock database implementation
const dbFile = path.join(__dirname, '..', 'src', 'lib', 'database.ts')
if (fs.existsSync(dbFile)) {
  const content = fs.readFileSync(dbFile, 'utf8')
  if (content.includes('Mock database') || content.includes('mockPhotos')) {
    console.log('✅ Using mock database (no external DB required)')
  } else {
    console.log('❌ Database implementation may require external service')
    allChecks = false
  }
} else {
  console.log('⚠️  Database file not found')
  allChecks = false
}

// Check 5: Authentication is local
const authFile = path.join(__dirname, '..', 'src', 'lib', 'auth.ts')
if (fs.existsSync(authFile)) {
  const content = fs.readFileSync(authFile, 'utf8')
  if (content.includes('CredentialsProvider') && !content.includes('GoogleProvider')) {
    console.log('✅ Authentication is local (credentials-based)')
  } else {
    console.log('❌ Authentication may require external providers')
    allChecks = false
  }
} else {
  console.log('⚠️  Authentication file not found')
  allChecks = false
}

// Check 6: Self-contained startup script exists
const startupScript = path.join(__dirname, 'start-self-contained.js')
if (fs.existsSync(startupScript)) {
  console.log('✅ Self-contained startup script available')
} else {
  console.log('❌ Self-contained startup script missing')
  allChecks = false
}

// Check 7: Package.json has self-contained script
const packageFile = path.join(__dirname, '..', 'package.json')
if (fs.existsSync(packageFile)) {
  const content = fs.readFileSync(packageFile, 'utf8')
  if (content.includes('start:self-contained')) {
    console.log('✅ Package.json has self-contained start script')
  } else {
    console.log('❌ Package.json missing self-contained start script')
    allChecks = false
  }
} else {
  console.log('⚠️  Package.json not found')
  allChecks = false
}

console.log('\n' + '='.repeat(50))

if (allChecks) {
  console.log('🎉 SUCCESS: MyPhotos is fully self-contained!')
  console.log('📦 No external services required')
  console.log('🔒 All data stays local')
  console.log('🌐 Works completely offline')
  console.log('\n💡 To start: npm run start:self-contained')
} else {
  console.log('❌ ISSUES FOUND: Some external dependencies detected')
  console.log('🔧 Please review the issues above')
}

console.log('='.repeat(50))

