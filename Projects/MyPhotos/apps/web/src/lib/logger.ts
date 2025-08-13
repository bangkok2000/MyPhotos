// Logger utility for structured logging

interface LogLevel {
  level: string
  value: number
}

const LOG_LEVELS: Record<string, LogLevel> = {
  error: { level: 'ERROR', value: 0 },
  warn: { level: 'WARN', value: 1 },
  info: { level: 'INFO', value: 2 },
  debug: { level: 'DEBUG', value: 3 },
  trace: { level: 'TRACE', value: 4 }
}

const currentLogLevel = process.env.LOG_LEVEL || 'info'
const currentLogLevelValue = LOG_LEVELS[currentLogLevel]?.value || 2

interface LogContext {
  [key: string]: any
}

interface LogEntry {
  timestamp: string
  level: string
  message: string
  context?: LogContext
  requestId?: string
  userId?: string
  sessionId?: string
}

class Logger {
  private formatLog(entry: LogEntry): string {
    const { timestamp, level, message, context, requestId, userId, sessionId } = entry
    
    let logString = `[${timestamp}] ${level}: ${message}`
    
    if (requestId) logString += ` [req:${requestId}]`
    if (userId) logString += ` [user:${userId}]`
    if (sessionId) logString += ` [session:${sessionId}]`
    
    if (context && Object.keys(context).length > 0) {
      logString += ` ${JSON.stringify(context)}`
    }
    
    return logString
  }

  private shouldLog(level: string): boolean {
    const levelValue = LOG_LEVELS[level]?.value || 0
    return levelValue <= currentLogLevelValue
  }

  private log(level: string, message: string, context?: LogContext, requestId?: string, userId?: string, sessionId?: string) {
    if (!this.shouldLog(level)) return

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LOG_LEVELS[level]?.level || level.toUpperCase(),
      message,
      context,
      requestId,
      userId,
      sessionId
    }

    const formattedLog = this.formatLog(entry)
    
    // In development, use console
    if (process.env.NODE_ENV === 'development') {
      switch (level) {
        case 'error':
          console.error(formattedLog)
          break
        case 'warn':
          console.warn(formattedLog)
          break
        case 'info':
          console.info(formattedLog)
          break
        case 'debug':
          console.debug(formattedLog)
          break
        case 'trace':
          console.trace(formattedLog)
          break
        default:
          console.log(formattedLog)
      }
    } else {
      // In production, you might want to send to a logging service
      // For now, we'll use console but you can replace this with:
      // - Winston
      // - Pino
      // - CloudWatch
      // - Datadog
      // - etc.
      console.log(formattedLog)
    }
  }

  error(message: string, context?: LogContext, requestId?: string, userId?: string, sessionId?: string) {
    this.log('error', message, context, requestId, userId, sessionId)
  }

  warn(message: string, context?: LogContext, requestId?: string, userId?: string, sessionId?: string) {
    this.log('warn', message, context, requestId, userId, sessionId)
  }

  info(message: string, context?: LogContext, requestId?: string, userId?: string, sessionId?: string) {
    this.log('info', message, context, requestId, userId, sessionId)
  }

  debug(message: string, context?: LogContext, requestId?: string, userId?: string, sessionId?: string) {
    this.log('debug', message, context, requestId, userId, sessionId)
  }

  trace(message: string, context?: LogContext, requestId?: string, userId?: string, sessionId?: string) {
    this.log('trace', message, context, requestId, userId, sessionId)
  }

  // Convenience methods for common logging patterns
  request(requestId: string, method: string, url: string, userId?: string, sessionId?: string) {
    this.info(`${method} ${url}`, { method, url }, requestId, userId, sessionId)
  }

  response(requestId: string, method: string, url: string, statusCode: number, responseTime: number, userId?: string, sessionId?: string) {
    this.info(`${method} ${url} - ${statusCode}`, { 
      method, 
      url, 
      statusCode, 
      responseTime 
    }, requestId, userId, sessionId)
  }

  database(operation: string, table: string, duration: number, requestId?: string, userId?: string, sessionId?: string) {
    this.debug(`DB ${operation} on ${table}`, { 
      operation, 
      table, 
      duration 
    }, requestId, userId, sessionId)
  }

  security(event: string, details: any, requestId?: string, userId?: string, sessionId?: string) {
    this.warn(`Security: ${event}`, { event, details }, requestId, userId, sessionId)
  }

  performance(operation: string, duration: number, context?: LogContext, requestId?: string, userId?: string, sessionId?: string) {
    this.debug(`Performance: ${operation}`, { 
      operation, 
      duration, 
      ...context 
    }, requestId, userId, sessionId)
  }
}

export const logger = new Logger()

// Export individual methods for convenience
export const { error, warn, info, debug, trace, request, response, database, security, performance } = logger
