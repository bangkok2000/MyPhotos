import { NextRequest, NextResponse } from 'next/server'
import { logger } from '../../../lib/logger'

// Simple in-memory metrics store (in production, use Prometheus or similar)
interface MetricsStore {
  requests: {
    total: number
    byMethod: Record<string, number>
    byPath: Record<string, number>
    byStatus: Record<string, number>
  }
  performance: {
    responseTimes: number[]
    slowQueries: number
    errors: number
  }
  users: {
    active: number
    total: number
    newToday: number
  }
  storage: {
    photosUploaded: number
    storageUsed: number
    albumsCreated: number
  }
  lastReset: number
}

const metricsStore: MetricsStore = {
  requests: {
    total: 0,
    byMethod: {},
    byPath: {},
    byStatus: {}
  },
  performance: {
    responseTimes: [],
    slowQueries: 0,
    errors: 0
  },
  users: {
    active: 0,
    total: 0,
    newToday: 0
  },
  storage: {
    photosUploaded: 0,
    storageUsed: 0,
    albumsCreated: 0
  },
  lastReset: Date.now()
}

// Reset metrics daily
const RESET_INTERVAL = 24 * 60 * 60 * 1000 // 24 hours

function resetMetricsIfNeeded() {
  const now = Date.now()
  if (now - metricsStore.lastReset > RESET_INTERVAL) {
    logger.info('Resetting daily metrics')
    
    metricsStore.requests = {
      total: 0,
      byMethod: {},
      byPath: {},
      byStatus: {}
    }
    metricsStore.performance = {
      responseTimes: [],
      slowQueries: 0,
      errors: 0
    }
    metricsStore.users = {
      active: 0,
      total: 0,
      newToday: 0
    }
    metricsStore.storage = {
      photosUploaded: 0,
      storageUsed: 0,
      albumsCreated: 0
    }
    metricsStore.lastReset = now
  }
}

// Record request metrics
function recordRequest(method: string, path: string, status: number, responseTime: number) {
  resetMetricsIfNeeded()
  
  metricsStore.requests.total++
  
  // Method metrics
  metricsStore.requests.byMethod[method] = (metricsStore.requests.byMethod[method] || 0) + 1
  
  // Path metrics (normalize paths)
  const normalizedPath = path.split('/').slice(0, 3).join('/') // Limit depth
  metricsStore.requests.byPath[normalizedPath] = (metricsStore.requests.byPath[normalizedPath] || 0) + 1
  
  // Status metrics
  const statusGroup = Math.floor(status / 100) + 'xx'
  metricsStore.requests.byStatus[statusGroup] = (metricsStore.requests.byStatus[statusGroup] || 0) + 1
  
  // Performance metrics
  metricsStore.performance.responseTimes.push(responseTime)
  if (responseTime > 1000) { // Slow request threshold
    metricsStore.performance.slowQueries++
  }
  
  // Error metrics
  if (status >= 400) {
    metricsStore.performance.errors++
  }
  
  // Keep only last 1000 response times for memory management
  if (metricsStore.performance.responseTimes.length > 1000) {
    metricsStore.performance.responseTimes = metricsStore.performance.responseTimes.slice(-1000)
  }
}

// Record user metrics
function recordUserActivity() {
  resetMetricsIfNeeded()
  metricsStore.users.active++
}

function recordNewUser() {
  resetMetricsIfNeeded()
  metricsStore.users.total++
  metricsStore.users.newToday++
}

function recordUserLogout() {
  resetMetricsIfNeeded()
  metricsStore.users.active = Math.max(0, metricsStore.users.active - 1)
}

// Record storage metrics
function recordPhotoUpload(fileSize: number) {
  resetMetricsIfNeeded()
  metricsStore.storage.photosUploaded++
  metricsStore.storage.storageUsed += fileSize
}

function recordAlbumCreation() {
  resetMetricsIfNeeded()
  metricsStore.storage.albumsCreated++
}

// Calculate performance statistics
function calculatePerformanceStats() {
  const responseTimes = metricsStore.performance.responseTimes
  if (responseTimes.length === 0) {
    return {
      avg: 0,
      min: 0,
      max: 0,
      p95: 0,
      p99: 0
    }
  }
  
  const sorted = [...responseTimes].sort((a, b) => a - b)
  const avg = responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length
  const min = sorted[0]
  const max = sorted[sorted.length - 1]
  const p95 = sorted[Math.floor(sorted.length * 0.95)]
  const p99 = sorted[Math.floor(sorted.length * 0.99)]
  
  return { avg, min, max, p95, p99 }
}

// Generate Prometheus-style metrics
function generatePrometheusMetrics(): string {
  const now = Date.now()
  const uptime = now - metricsStore.lastReset
  
  let metrics = ''
  
  // Request metrics
  metrics += `# HELP http_requests_total Total number of HTTP requests\n`
  metrics += `# TYPE http_requests_total counter\n`
  metrics += `http_requests_total{method="total"} ${metricsStore.requests.total}\n`
  
  Object.entries(metricsStore.requests.byMethod).forEach(([method, count]) => {
    metrics += `http_requests_total{method="${method}"} ${count}\n`
  })
  
  Object.entries(metricsStore.requests.byPath).forEach(([path, count]) => {
    metrics += `http_requests_total{path="${path}"} ${count}\n`
  })
  
  Object.entries(metricsStore.requests.byStatus).forEach(([status, count]) => {
    metrics += `http_requests_total{status="${status}"} ${count}\n`
  })
  
  // Performance metrics
  const perfStats = calculatePerformanceStats()
  metrics += `# HELP http_request_duration_seconds HTTP request duration in seconds\n`
  metrics += `# TYPE http_request_duration_seconds histogram\n`
  metrics += `http_request_duration_seconds{quantile="0.5"} ${perfStats.avg / 1000}\n`
  metrics += `http_request_duration_seconds{quantile="0.95"} ${perfStats.p95 / 1000}\n`
  metrics += `http_request_duration_seconds{quantile="0.99"} ${perfStats.p99 / 1000}\n`
  metrics += `http_request_duration_seconds_sum ${perfStats.avg * metricsStore.performance.responseTimes.length / 1000}\n`
  metrics += `http_request_duration_seconds_count ${metricsStore.performance.responseTimes.length}\n`
  
  // Error metrics
  metrics += `# HELP http_errors_total Total number of HTTP errors\n`
  metrics += `# TYPE http_errors_total counter\n`
  metrics += `http_errors_total ${metricsStore.performance.errors}\n`
  
  // User metrics
  metrics += `# HELP users_active Current active users\n`
  metrics += `# TYPE users_active gauge\n`
  metrics += `users_active ${metricsStore.users.active}\n`
  
  metrics += `# HELP users_total Total registered users\n`
  metrics += `# TYPE users_total counter\n`
  metrics += `users_total ${metricsStore.users.total}\n`
  
  // Storage metrics
  metrics += `# HELP storage_photos_total Total photos uploaded\n`
  metrics += `# TYPE storage_photos_total counter\n`
  metrics += `storage_photos_total ${metricsStore.storage.photosUploaded}\n`
  
  metrics += `# HELP storage_bytes_used Total storage used in bytes\n`
  metrics += `# TYPE storage_bytes_used gauge\n`
  metrics += `storage_bytes_used ${metricsStore.storage.storageUsed}\n`
  
  // System metrics
  metrics += `# HELP app_uptime_seconds Application uptime in seconds\n`
  metrics += `# TYPE app_uptime_seconds gauge\n`
  metrics += `app_uptime_seconds ${uptime / 1000}\n`
  
  return metrics
}

export async function GET(request: NextRequest) {
  const startTime = Date.now()
  const requestId = request.headers.get('x-request-id') || `metrics-${Date.now()}`
  
  try {
    logger.info('Metrics requested', { requestId })
    
    // Check if Prometheus format is requested
    const acceptHeader = request.headers.get('accept') || ''
    const isPrometheus = acceptHeader.includes('text/plain') || 
                        request.nextUrl.searchParams.get('format') === 'prometheus'
    
    if (isPrometheus) {
      const metrics = generatePrometheusMetrics()
      
      return new NextResponse(metrics, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; version=0.0.4; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'X-Request-ID': requestId
        }
      })
    }
    
    // Return JSON format
    const perfStats = calculatePerformanceStats()
    const uptime = Date.now() - metricsStore.lastReset
    
    const metrics = {
      timestamp: new Date().toISOString(),
      requestId,
      uptime: Math.round(uptime / 1000), // seconds
      requests: {
        ...metricsStore.requests,
        byMethod: Object.entries(metricsStore.requests.byMethod)
          .map(([method, count]) => ({ method, count }))
          .sort((a, b) => b.count - a.count),
        byPath: Object.entries(metricsStore.requests.byPath)
          .map(([path, count]) => ({ path, count }))
          .sort((a, b) => b.count - a.count),
        byStatus: Object.entries(metricsStore.requests.byStatus)
          .map(([status, count]) => ({ status, count }))
          .sort((a, b) => b.count - a.count)
      },
      performance: {
        ...metricsStore.performance,
        responseTimeStats: {
          ...perfStats,
          avg: Math.round(perfStats.avg),
          min: Math.round(perfStats.min),
          max: Math.round(perfStats.max),
          p95: Math.round(perfStats.p95),
          p99: Math.round(perfStats.p99)
        }
      },
      users: metricsStore.users,
      storage: {
        ...metricsStore.storage,
        storageUsedMB: Math.round(metricsStore.storage.storageUsed / 1024 / 1024)
      },
      system: {
        memory: process.memoryUsage(),
        platform: process.platform,
        nodeVersion: process.version
      }
    }
    
    const responseTime = Date.now() - startTime
    logger.info('Metrics generated', { requestId, responseTime })
    
    return NextResponse.json(metrics, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'X-Response-Time': `${responseTime}ms`,
        'X-Request-ID': requestId
      }
    })
    
  } catch (error) {
    const responseTime = Date.now() - startTime
    logger.error('Metrics generation failed', { 
      requestId, 
      responseTime, 
      error: error as Error 
    })
    
    return NextResponse.json({
      error: 'Failed to generate metrics',
      requestId,
      timestamp: new Date().toISOString()
    }, { 
      status: 500,
      headers: {
        'X-Response-Time': `${responseTime}ms`,
        'X-Request-ID': requestId
      }
    })
  }
}

// Reset metrics (admin only)
export async function DELETE(request: NextRequest) {
  const requestId = request.headers.get('x-request-id') || `metrics-reset-${Date.now()}`
  
  try {
    // TODO: Add admin authentication check
    logger.info('Metrics reset requested', { requestId })
    
    // Reset all metrics
    Object.assign(metricsStore, {
      requests: {
        total: 0,
        byMethod: {},
        byPath: {},
        byStatus: {}
      },
      performance: {
        responseTimes: [],
        slowQueries: 0,
        errors: 0
      },
      users: {
        active: 0,
        total: 0,
        newToday: 0
      },
      storage: {
        photosUploaded: 0,
        storageUsed: 0,
        albumsCreated: 0
      },
      lastReset: Date.now()
    })
    
    logger.info('Metrics reset completed', { requestId })
    
    return NextResponse.json({
      message: 'Metrics reset successfully',
      requestId,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    logger.error('Metrics reset failed', { 
      requestId, 
      error: error as Error 
    })
    
    return NextResponse.json({
      error: 'Failed to reset metrics',
      requestId,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}
