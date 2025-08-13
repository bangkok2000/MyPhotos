import { z } from 'zod'

// Environment variable schema - self-contained by default
export const envSchema = z.object({
  // Database (defaults to SQLite for self-contained operation)
  DATABASE_URL: z.string().default('file:./data/myphotos.db'),
  
  // Redis (defaults to memory for self-contained operation)
  REDIS_URL: z.string().default('memory://localhost'),
  
  // Storage (defaults to local filesystem for self-contained operation)
  S3_ENDPOINT: z.string().default('file://./data/storage'),
  S3_BUCKET: z.string().default('photos'),
  S3_ACCESS_KEY: z.string().default('local'),
  S3_SECRET_KEY: z.string().default('local'),
  S3_REGION: z.string().default('local'),
  S3_FORCE_PATH_STYLE: z.string().transform(val => val === 'true').default('true'),
  
  // Search (defaults to local search for self-contained operation)
  MEILISEARCH_URL: z.string().default('local://search'),
  MEILISEARCH_MASTER_KEY: z.string().default('local'),
  
  // App (defaults for self-contained operation)
  NEXTAUTH_SECRET: z.string().min(32).default('myphotos-self-contained-secret-key-for-local-development-only-change-in-production'),
  NEXTAUTH_URL: z.string().default('http://localhost:3000'),
  
  // Features
  PRIVACY_MODE: z.enum(['strict', 'balanced', 'permissive']).default('strict'),
  FEATURES_FACES: z.string().transform(val => val === 'true').default('false'),
  FEATURES_VECTORS: z.string().transform(val => val === 'true').default('false'),
  FEATURES_ML: z.string().transform(val => val === 'true').default('false'),
  
  // Security
  RATE_LIMIT_MAX: z.string().transform(val => parseInt(val, 10)).default('100'),
  RATE_LIMIT_WINDOW: z.string().transform(val => parseInt(val, 10)).default('900000'),
  
  // Optional OIDC
  OIDC_ISSUER: z.string().url().optional(),
  OIDC_CLIENT_ID: z.string().optional(),
  OIDC_CLIENT_SECRET: z.string().optional(),
  
  // Self-contained mode (no external dependencies)
  SELF_CONTAINED: z.string().transform(val => val === 'true').default('true'),
})

export type Env = z.infer<typeof envSchema>

// App configuration
export const appConfig = {
  name: 'MyPhotos',
  version: '0.1.0',
  description: 'Privacy-first, self-hostable photo management',
  
  // Default settings
  defaults: {
    theme: 'system' as const,
    language: 'en',
    timezone: 'UTC',
    privacyMode: 'strict' as const,
    features: {
      faces: false,
      vectors: false,
      mlProcessing: false,
      advancedSearch: false,
    },
  },
  
  // Upload limits
  upload: {
    maxFileSize: 100 * 1024 * 1024, // 100MB
    maxFiles: 1000,
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic'],
    chunkSize: 5 * 1024 * 1024, // 5MB chunks
  },
  
  // Image processing
  image: {
    variants: {
      thumbnail: { width: 150, height: 150, quality: 80 },
      card: { width: 300, height: 300, quality: 85 },
      preview: { width: 800, height: 800, quality: 90 },
      web: { width: 1920, height: 1920, quality: 95 },
    },
    maxDimensions: { width: 8000, height: 8000 },
  },
  
  // Search
  search: {
    maxResults: 1000,
    defaultLimit: 50,
    maxFacets: 100,
  },
  
  // Security
  security: {
    sessionMaxAge: 30 * 24 * 60 * 60, // 30 days
    passwordMinLength: 8,
    maxLoginAttempts: 5,
    lockoutDuration: 15 * 60, // 15 minutes
  },
  
  // Storage
  storage: {
    cleanupInterval: 24 * 60 * 60 * 1000, // 24 hours
    maxRetentionDays: 365 * 2, // 2 years
    backupRetention: 30, // 30 days
  },
} as const

// Feature flags
export const featureFlags = {
  faces: process.env.FEATURES_FACES === 'true',
  vectors: process.env.FEATURES_VECTORS === 'true',
  ml: process.env.FEATURES_ML === 'true',
  oidc: !!process.env.OIDC_ISSUER,
} as const

// Validation functions
export function validateEnv(): Env {
  try {
    return envSchema.parse(process.env)
  } catch (error) {
    console.error('❌ Invalid environment variables:', error)
    process.exit(1)
  }
}

export function getEnv(): Env {
  return validateEnv()
}
