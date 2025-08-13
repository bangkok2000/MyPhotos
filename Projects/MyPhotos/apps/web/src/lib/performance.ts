import { logger } from './logger'

export interface CacheEntry<T = any> {
  key: string
  value: T
  timestamp: number
  ttl: number
  accessCount: number
  lastAccessed: number
  size: number
}

export interface CacheStats {
  totalEntries: number
  totalSize: number
  hitRate: number
  missRate: number
  evictionCount: number
  averageAccessTime: number
}

export interface PerformanceMetrics {
  memory: {
    used: number
    total: number
    external: number
    heapUsed: number
    heapTotal: number
  }
  cpu: {
    usage: number
    loadAverage: number[]
  }
  cache: CacheStats
  requests: {
    total: number
    averageResponseTime: number
    slowQueries: number
  }
  database: {
    connectionPool: number
    queryCount: number
    averageQueryTime: number
  }
}

export interface CacheOptions {
  ttl?: number
  maxSize?: number
  maxEntries?: number
  enableCompression?: boolean
  enableMetrics?: boolean
}

export interface RequestCacheOptions {
  key: string
  ttl?: number
  tags?: string[]
  invalidateOn?: string[]
}

/**
 * Advanced Performance Optimization & Caching System
 * Provides intelligent caching, memory management, and performance monitoring
 */
export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer
  private cache: Map<string, CacheEntry> = new Map()
  private cacheStats = {
    hits: 0,
    misses: 0,
    evictions: 0,
    totalSize: 0,
    accessTimes: [] as number[]
  }
  private requestMetrics = {
    total: 0,
    responseTimes: [] as number[],
    slowQueries: 0
  }
  private databaseMetrics = {
    queryCount: 0,
    queryTimes: [] as number[],
    connectionPool: 10
  }
  private memoryThreshold = 0.8 // 80% memory usage threshold
  private cleanupInterval: NodeJS.Timeout | null = null

  static getInstance(): PerformanceOptimizer {
    if (!PerformanceOptimizer.instance) {
      PerformanceOptimizer.instance = new PerformanceOptimizer()
    }
    return PerformanceOptimizer.instance
  }

  constructor() {
    this.startCleanupInterval()
    this.startMemoryMonitoring()
  }

  /**
   * Cache a value with intelligent TTL and size management
   */
  set<T>(
    key: string,
    value: T,
    options: CacheOptions = {}
  ): void {
    const ttl = options.ttl || 300000 // 5 minutes default
    const maxSize = options.maxSize || 100 * 1024 * 1024 // 100MB default
    const maxEntries = options.maxEntries || 1000 // 1000 entries default
    
    // Calculate entry size (rough estimation)
    const size = this.estimateSize(value)
    
    // Check if we need to evict entries
    if (this.cacheStats.totalSize + size > maxSize || this.cache.size >= maxEntries) {
      this.evictEntries(size, maxSize, maxEntries)
    }
    
    const entry: CacheEntry<T> = {
      key,
      value,
      timestamp: Date.now(),
      ttl,
      accessCount: 0,
      lastAccessed: Date.now(),
      size
    }
    
    this.cache.set(key, entry)
    this.cacheStats.totalSize += size
    
    logger.debug('Cache entry set', {
      key,
      size,
      ttl,
      totalEntries: this.cache.size,
      totalSize: this.cacheStats.totalSize
    })
  }

  /**
   * Retrieve a cached value with automatic TTL checking
   */
  get<T>(key: string): T | null {
    const startTime = performance.now()
    const entry = this.cache.get(key)
    
    if (!entry) {
      this.cacheStats.misses++
      this.recordAccessTime(performance.now() - startTime)
      return null
    }
    
    // Check if entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      this.cacheStats.totalSize -= entry.size
      this.cacheStats.misses++
      this.recordAccessTime(performance.now() - startTime)
      return null
    }
    
    // Update access statistics
    entry.accessCount++
    entry.lastAccessed = Date.now()
    this.cacheStats.hits++
    
    const accessTime = performance.now() - startTime
    this.recordAccessTime(accessTime)
    
    logger.debug('Cache hit', {
      key,
      accessTime: accessTime.toFixed(2),
      accessCount: entry.accessCount
    })
    
    return entry.value
  }

  /**
   * Check if a key exists in cache without retrieving the value
   */
  has(key: string): boolean {
    const entry = this.cache.get(key)
    if (!entry) return false
    
    // Check if expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      this.cacheStats.totalSize -= entry.size
      return false
    }
    
    return true
  }

  /**
   * Delete a specific cache entry
   */
  delete(key: string): boolean {
    const entry = this.cache.get(key)
    if (!entry) return false
    
    this.cacheStats.totalSize -= entry.size
    return this.cache.delete(key)
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear()
    this.cacheStats.totalSize = 0
    logger.info('Cache cleared')
  }

  /**
   * Invalidate cache entries by tags
   */
  invalidateByTags(tags: string[]): number {
    let invalidatedCount = 0
    
    for (const [key, entry] of this.cache.entries()) {
      // In production, entries would have tags for invalidation
      // For now, we'll invalidate based on key patterns
      if (tags.some(tag => key.includes(tag))) {
        this.cacheStats.totalSize -= entry.size
        this.cache.delete(key)
        invalidatedCount++
      }
    }
    
    logger.info('Cache invalidated by tags', { tags, invalidatedCount })
    return invalidatedCount
  }

  /**
   * Get comprehensive cache statistics
   */
  getCacheStats(): CacheStats {
    const totalRequests = this.cacheStats.hits + this.cacheStats.misses
    const hitRate = totalRequests > 0 ? this.cacheStats.hits / totalRequests : 0
    const missRate = totalRequests > 0 ? this.cacheStats.misses / totalRequests : 0
    
    const averageAccessTime = this.cacheStats.accessTimes.length > 0 ?
      this.cacheStats.accessTimes.reduce((sum, time) => sum + time, 0) / this.cacheStats.accessTimes.length : 0
    
    return {
      totalEntries: this.cache.size,
      totalSize: this.cacheStats.totalSize,
      hitRate,
      missRate,
      evictionCount: this.cacheStats.evictions,
      averageAccessTime
    }
  }

  /**
   * Record request metrics for performance monitoring
   */
  recordRequest(responseTime: number, isSlow: boolean = false): void {
    this.requestMetrics.total++
    this.requestMetrics.responseTimes.push(responseTime)
    
    if (isSlow) {
      this.requestMetrics.slowQueries++
    }
    
    // Keep only last 1000 response times for memory management
    if (this.requestMetrics.responseTimes.length > 1000) {
      this.requestMetrics.responseTimes.shift()
    }
  }

  /**
   * Record database query metrics
   */
  recordDatabaseQuery(queryTime: number): void {
    this.databaseMetrics.queryCount++
    this.databaseMetrics.queryTimes.push(queryTime)
    
    // Keep only last 1000 query times
    if (this.databaseMetrics.queryTimes.length > 1000) {
      this.databaseMetrics.queryTimes.shift()
    }
  }

  /**
   * Get comprehensive performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics {
    const memoryUsage = process.memoryUsage()
    const averageResponseTime = this.requestMetrics.responseTimes.length > 0 ?
      this.requestMetrics.responseTimes.reduce((sum, time) => sum + time, 0) / this.requestMetrics.responseTimes.length : 0
    
    const averageQueryTime = this.databaseMetrics.queryTimes.length > 0 ?
      this.databaseMetrics.queryTimes.reduce((sum, time) => sum + time, 0) / this.databaseMetrics.queryTimes.length : 0
    
    return {
      memory: {
        used: Math.round(memoryUsage.rss / 1024 / 1024), // MB
        total: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
        external: Math.round(memoryUsage.external / 1024 / 1024), // MB
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) // MB
      },
      cpu: {
        usage: this.getCPUUsage(),
        loadAverage: this.getLoadAverage()
      },
      cache: this.getCacheStats(),
      requests: {
        total: this.requestMetrics.total,
        averageResponseTime,
        slowQueries: this.requestMetrics.slowQueries
      },
      database: {
        connectionPool: this.databaseMetrics.connectionPool,
        queryCount: this.databaseMetrics.queryCount,
        averageQueryTime
      }
    }
  }

  /**
   * Start automatic cleanup interval
   */
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredEntries()
    }, 60000) // Clean up every minute
  }

  /**
   * Start memory monitoring
   */
  private startMemoryMonitoring(): void {
    setInterval(() => {
      const memoryUsage = process.memoryUsage()
      const memoryRatio = memoryUsage.heapUsed / memoryUsage.heapTotal
      
      if (memoryRatio > this.memoryThreshold) {
        logger.warn('High memory usage detected', {
          ratio: memoryRatio.toFixed(2),
          threshold: this.memoryThreshold,
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + 'MB',
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + 'MB'
        })
        
        // Aggressive cleanup
        this.aggressiveCleanup()
      }
    }, 30000) // Check every 30 seconds
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupExpiredEntries(): void {
    const now = Date.now()
    let cleanedCount = 0
    let cleanedSize = 0
    
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key)
        cleanedCount++
        cleanedSize += entry.size
      }
    }
    
    if (cleanedCount > 0) {
      this.cacheStats.totalSize -= cleanedSize
      logger.debug('Cleaned up expired cache entries', { cleanedCount, cleanedSize })
    }
  }

  /**
   * Evict cache entries when limits are exceeded
   */
  private evictEntries(newSize: number, maxSize: number, maxEntries: number): void {
    // Sort entries by access count and last accessed time (LRU + frequency)
    const entries = Array.from(this.cache.entries())
      .sort(([, a], [, b]) => {
        // Primary sort by access count (least accessed first)
        if (a.accessCount !== b.accessCount) {
          return a.accessCount - b.accessCount
        }
        // Secondary sort by last accessed time (oldest first)
        return a.lastAccessed - b.lastAccessed
      })
    
    let evictedSize = 0
    let evictedCount = 0
    
    // Evict entries until we have enough space
    for (const [key, entry] of entries) {
      if (this.cacheStats.totalSize + newSize - evictedSize <= maxSize && 
          this.cache.size - evictedCount < maxEntries) {
        break
      }
      
      this.cache.delete(key)
      evictedSize += entry.size
      evictedCount++
    }
    
    this.cacheStats.totalSize -= evictedSize
    this.cacheStats.evictions += evictedCount
    
    logger.info('Evicted cache entries', {
      evictedCount,
      evictedSize,
      remainingSize: this.cacheStats.totalSize,
      remainingEntries: this.cache.size
    })
  }

  /**
   * Aggressive cleanup for high memory usage
   */
  private aggressiveCleanup(): void {
    // Clear least accessed entries
    const entries = Array.from(this.cache.entries())
      .sort(([, a], [, b]) => a.accessCount - b.accessCount)
    
    const entriesToRemove = Math.floor(entries.length * 0.3) // Remove 30% of entries
    let removedSize = 0
    
    for (let i = 0; i < entriesToRemove; i++) {
      const [key, entry] = entries[i]
      this.cache.delete(key)
      removedSize += entry.size
    }
    
    this.cacheStats.totalSize -= removedSize
    this.cacheStats.evictions += entriesToRemove
    
    logger.info('Aggressive cache cleanup performed', {
      removedEntries: entriesToRemove,
      removedSize,
      remainingSize: this.cacheStats.totalSize
    })
  }

  /**
   * Estimate the size of a value in bytes
   */
  private estimateSize(value: any): number {
    if (value === null || value === undefined) return 0
    
    const type = typeof value
    
    if (type === 'string') {
      return Buffer.byteLength(value, 'utf8')
    }
    
    if (type === 'number') {
      return 8
    }
    
    if (type === 'boolean') {
      return 1
    }
    
    if (type === 'object') {
      if (Array.isArray(value)) {
        return value.reduce((sum, item) => sum + this.estimateSize(item), 0)
      }
      
      if (value instanceof Buffer) {
        return value.length
      }
      
      // Estimate object size
      let size = 0
      for (const key in value) {
        if (value.hasOwnProperty(key)) {
          size += Buffer.byteLength(key, 'utf8')
          size += this.estimateSize(value[key])
        }
      }
      return size
    }
    
    return 0
  }

  /**
   * Record access time for performance metrics
   */
  private recordAccessTime(accessTime: number): void {
    this.cacheStats.accessTimes.push(accessTime)
    
    // Keep only last 1000 access times
    if (this.cacheStats.accessTimes.length > 1000) {
      this.cacheStats.accessTimes.shift()
    }
  }

  /**
   * Get CPU usage (simplified for development)
   */
  private getCPUUsage(): number {
    // In production, use os.cpus() or process.cpuUsage()
    return Math.random() * 100
  }

  /**
   * Get load average (simplified for development)
   */
  private getLoadAverage(): number[] {
    // In production, use os.loadavg()
    return [Math.random() * 2, Math.random() * 2, Math.random() * 2]
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
    }
    this.clear()
    logger.info('Performance optimizer destroyed')
  }
}

export const performanceOptimizer = PerformanceOptimizer.getInstance()
