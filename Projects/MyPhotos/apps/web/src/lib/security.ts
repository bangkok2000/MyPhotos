import { logger } from './logger'

export interface SecurityPolicy {
  id: string
  name: string
  description: string
  rules: SecurityRule[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface SecurityRule {
  id: string
  type: 'encryption' | 'access_control' | 'audit' | 'compliance'
  condition: string
  action: 'allow' | 'deny' | 'encrypt' | 'log' | 'notify'
  parameters: Record<string, any>
  priority: number
}

export interface AuditLog {
  id: string
  userId: string
  action: string
  resourceType: string
  resourceId: string
  timestamp: Date
  ipAddress: string
  userAgent: string
  details: Record<string, any>
  severity: 'low' | 'medium' | 'high' | 'critical'
}

export interface EncryptionKey {
  id: string
  userId: string
  keyId: string
  algorithm: 'AES-256' | 'AES-128' | 'ChaCha20'
  keyMaterial: string
  createdAt: Date
  expiresAt?: Date
  isActive: boolean
}

export interface PrivacySettings {
  userId: string
  dataRetention: {
    photos: number // days
    metadata: number
    logs: number
    backups: number
  }
  sharing: {
    allowPublicSharing: boolean
    requireApproval: boolean
    allowDownload: boolean
    watermarkPhotos: boolean
  }
  location: {
    storeLocationData: boolean
    shareLocationData: boolean
    anonymizeLocation: boolean
  }
  analytics: {
    allowUsageAnalytics: boolean
    allowPersonalization: boolean
    allowThirdPartyTracking: boolean
  }
  compliance: {
    gdprCompliant: boolean
    ccpaCompliant: boolean
    hipaaCompliant: boolean
  }
}

export interface SecurityIncident {
  id: string
  type: 'unauthorized_access' | 'data_breach' | 'suspicious_activity' | 'policy_violation'
  severity: 'low' | 'medium' | 'high' | 'critical'
  description: string
  affectedUsers: string[]
  affectedResources: string[]
  detectedAt: Date
  resolvedAt?: Date
  status: 'open' | 'investigating' | 'resolved' | 'closed'
  actions: string[]
}

/**
 * Advanced Security & Privacy Management System
 * Provides encryption, access controls, audit logging, and compliance features
 */
export class SecurityManager {
  private static instance: SecurityManager
  private policies: Map<string, SecurityPolicy> = new Map()
  private auditLogs: Map<string, AuditLog> = new Map()
  private encryptionKeys: Map<string, EncryptionKey> = new Map()
  private privacySettings: Map<string, PrivacySettings> = new Map()
  private securityIncidents: Map<string, SecurityIncident> = new Map()
  private failedLoginAttempts: Map<string, { count: number; lastAttempt: Date }> = new Map()

  static getInstance(): SecurityManager {
    if (!SecurityManager.instance) {
      SecurityManager.instance = new SecurityManager()
    }
    return SecurityManager.instance
  }

  /**
   * Create a new security policy
   */
  async createSecurityPolicy(
    name: string,
    description: string,
    rules: SecurityRule[]
  ): Promise<SecurityPolicy> {
    const policy: SecurityPolicy = {
      id: `policy-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      description,
      rules: rules.map((rule, index) => ({
        ...rule,
        id: `rule-${Date.now()}-${index}`,
        priority: rule.priority || index
      })),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    this.policies.set(policy.id, policy)
    
    logger.info('Security policy created', {
      policyId: policy.id,
      name,
      ruleCount: rules.length
    })
    
    return policy
  }

  /**
   * Evaluate security policies for an action
   */
  async evaluatePolicies(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    context: Record<string, any>
  ): Promise<{ allowed: boolean; reason?: string; actions: string[] }> {
    const activePolicies = Array.from(this.policies.values())
      .filter(p => p.isActive)
      .sort((a, b) => {
        const aMaxPriority = Math.max(...a.rules.map(r => r.priority))
        const bMaxPriority = Math.max(...b.rules.map(r => r.priority))
        return bMaxPriority - aMaxPriority
      })
    
    const actions: string[] = []
    let allowed = true
    let reason: string | undefined
    
    for (const policy of activePolicies) {
      for (const rule of policy.rules) {
        if (this.matchesRule(rule, action, resourceType, context)) {
          switch (rule.action) {
            case 'allow':
              allowed = true
              break
            case 'deny':
              allowed = false
              reason = `Policy violation: ${policy.name}`
              break
            case 'encrypt':
              actions.push('encrypt')
              break
            case 'log':
              actions.push('audit_log')
              break
            case 'notify':
              actions.push('notify_admin')
              break
          }
        }
      }
    }
    
    // Log the evaluation
    await this.logAuditEvent(userId, action, resourceType, resourceId, {
      allowed,
      reason,
      actions,
      context
    })
    
    return { allowed, reason, actions }
  }

  /**
   * Encrypt sensitive data
   */
  async encryptData(
    userId: string,
    data: string,
    algorithm: 'AES-256' | 'AES-128' | 'ChaCha20' = 'AES-256'
  ): Promise<string> {
    // Get or create encryption key for user
    let key = Array.from(this.encryptionKeys.values())
      .find(k => k.userId === userId && k.isActive && k.algorithm === algorithm)
    
    if (!key) {
      key = await this.generateEncryptionKey(userId, algorithm)
    }
    
    // In production, use actual encryption libraries
    // For development, simulate encryption
    const encryptedData = Buffer.from(data).toString('base64')
    
    logger.info('Data encrypted', {
      userId,
      algorithm,
      keyId: key.keyId,
      dataLength: data.length
    })
    
    return encryptedData
  }

  /**
   * Decrypt data
   */
  async decryptData(
    userId: string,
    encryptedData: string,
    algorithm: 'AES-256' | 'AES-128' | 'ChaCha20' = 'AES-256'
  ): Promise<string> {
    const key = Array.from(this.encryptionKeys.values())
      .find(k => k.userId === userId && k.isActive && k.algorithm === algorithm)
    
    if (!key) {
      throw new Error('Encryption key not found')
    }
    
    // In production, use actual decryption
    // For development, simulate decryption
    const decryptedData = Buffer.from(encryptedData, 'base64').toString()
    
    logger.info('Data decrypted', {
      userId,
      algorithm,
      keyId: key.keyId
    })
    
    return decryptedData
  }

  /**
   * Log audit event
   */
  async logAuditEvent(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    details: Record<string, any>,
    severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
  ): Promise<AuditLog> {
    const auditLog: AuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      action,
      resourceType,
      resourceId,
      timestamp: new Date(),
      ipAddress: details.ipAddress || 'unknown',
      userAgent: details.userAgent || 'unknown',
      details,
      severity
    }
    
    this.auditLogs.set(auditLog.id, auditLog)
    
    // Check for suspicious activity
    if (severity === 'high' || severity === 'critical') {
      await this.detectSecurityIncident(auditLog)
    }
    
    logger.info('Audit event logged', {
      auditId: auditLog.id,
      userId,
      action,
      severity
    })
    
    return auditLog
  }

  /**
   * Update privacy settings
   */
  async updatePrivacySettings(
    userId: string,
    settings: Partial<PrivacySettings>
  ): Promise<PrivacySettings> {
    const existing = this.privacySettings.get(userId) || this.getDefaultPrivacySettings(userId)
    
    const updatedSettings: PrivacySettings = {
      ...existing,
      ...settings
    }
    
    this.privacySettings.set(userId, updatedSettings)
    
    logger.info('Privacy settings updated', {
      userId,
      changes: Object.keys(settings)
    })
    
    return updatedSettings
  }

  /**
   * Get privacy settings
   */
  async getPrivacySettings(userId: string): Promise<PrivacySettings> {
    return this.privacySettings.get(userId) || this.getDefaultPrivacySettings(userId)
  }

  /**
   * Track failed login attempt
   */
  async trackFailedLogin(userId: string): Promise<{ blocked: boolean; remainingAttempts: number }> {
    const attempts = this.failedLoginAttempts.get(userId) || { count: 0, lastAttempt: new Date() }
    const now = new Date()
    
    // Reset if more than 15 minutes have passed
    if (now.getTime() - attempts.lastAttempt.getTime() > 15 * 60 * 1000) {
      attempts.count = 0
    }
    
    attempts.count++
    attempts.lastAttempt = now
    this.failedLoginAttempts.set(userId, attempts)
    
    const maxAttempts = 5
    const blocked = attempts.count >= maxAttempts
    const remainingAttempts = Math.max(0, maxAttempts - attempts.count)
    
    if (blocked) {
      await this.logAuditEvent(userId, 'login_blocked', 'auth', 'login', {
        reason: 'too_many_failed_attempts',
        failedAttempts: attempts.count
      }, 'high')
    }
    
    logger.info('Failed login tracked', {
      userId,
      failedAttempts: attempts.count,
      blocked
    })
    
    return { blocked, remainingAttempts }
  }

  /**
   * Reset failed login attempts
   */
  async resetFailedLoginAttempts(userId: string): Promise<void> {
    this.failedLoginAttempts.delete(userId)
    
    logger.info('Failed login attempts reset', { userId })
  }

  /**
   * Detect security incidents
   */
  private async detectSecurityIncident(auditLog: AuditLog): Promise<void> {
    // Check for patterns that indicate security incidents
    const recentLogs = Array.from(this.auditLogs.values())
      .filter(log => log.userId === auditLog.userId)
      .filter(log => new Date().getTime() - log.timestamp.getTime() < 60 * 60 * 1000) // Last hour
    
    let incidentType: SecurityIncident['type'] | null = null
    let severity: SecurityIncident['severity'] = 'medium'
    
    // Check for multiple failed logins
    const failedLogins = recentLogs.filter(log => log.action === 'login_failed')
    if (failedLogins.length >= 3) {
      incidentType = 'suspicious_activity'
      severity = 'high'
    }
    
    // Check for unauthorized access attempts
    const unauthorizedAccess = recentLogs.filter(log => 
      log.action === 'access_denied' && log.severity === 'high'
    )
    if (unauthorizedAccess.length >= 2) {
      incidentType = 'unauthorized_access'
      severity = 'critical'
    }
    
    if (incidentType) {
      const incident: SecurityIncident = {
        id: `incident-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: incidentType,
        severity,
        description: `Security incident detected for user ${auditLog.userId}`,
        affectedUsers: [auditLog.userId],
        affectedResources: [auditLog.resourceId],
        detectedAt: new Date(),
        status: 'open',
        actions: ['investigate', 'notify_admin']
      }
      
      this.securityIncidents.set(incident.id, incident)
      
      logger.warn('Security incident detected', {
        incidentId: incident.id,
        type: incident.type,
        severity,
        userId: auditLog.userId
      })
    }
  }

  /**
   * Generate encryption key
   */
  private async generateEncryptionKey(
    userId: string,
    algorithm: 'AES-256' | 'AES-128' | 'ChaCha20'
  ): Promise<EncryptionKey> {
    const key: EncryptionKey = {
      id: `key-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      keyId: `key-${algorithm}-${Date.now()}`,
      algorithm,
      keyMaterial: Array.from({ length: 32 }, () => 
        Math.floor(Math.random() * 256)
      ).join(''),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      isActive: true
    }
    
    this.encryptionKeys.set(key.id, key)
    
    logger.info('Encryption key generated', {
      keyId: key.keyId,
      userId,
      algorithm
    })
    
    return key
  }

  /**
   * Check if rule matches action
   */
  private matchesRule(
    rule: SecurityRule,
    action: string,
    resourceType: string,
    context: Record<string, any>
  ): boolean {
    // Simple rule matching for development
    // In production, use a more sophisticated rule engine
    return rule.condition.includes(action) || rule.condition.includes(resourceType)
  }

  /**
   * Get default privacy settings
   */
  private getDefaultPrivacySettings(userId: string): PrivacySettings {
    return {
      userId,
      dataRetention: {
        photos: 365 * 2, // 2 years
        metadata: 365 * 5, // 5 years
        logs: 90, // 90 days
        backups: 365 * 7 // 7 years
      },
      sharing: {
        allowPublicSharing: false,
        requireApproval: true,
        allowDownload: true,
        watermarkPhotos: false
      },
      location: {
        storeLocationData: true,
        shareLocationData: false,
        anonymizeLocation: true
      },
      analytics: {
        allowUsageAnalytics: true,
        allowPersonalization: true,
        allowThirdPartyTracking: false
      },
      compliance: {
        gdprCompliant: true,
        ccpaCompliant: true,
        hipaaCompliant: false
      }
    }
  }

  /**
   * Get security statistics
   */
  getSecurityStats(): {
    totalPolicies: number
    totalAuditLogs: number
    totalIncidents: number
    activeIncidents: number
    encryptionKeys: number
  } {
    const activeIncidents = Array.from(this.securityIncidents.values())
      .filter(i => i.status === 'open' || i.status === 'investigating').length
    
    return {
      totalPolicies: this.policies.size,
      totalAuditLogs: this.auditLogs.size,
      totalIncidents: this.securityIncidents.size,
      activeIncidents,
      encryptionKeys: this.encryptionKeys.size
    }
  }

  /**
   * Get audit logs for user
   */
  async getUserAuditLogs(
    userId: string,
    limit: number = 100
  ): Promise<AuditLog[]> {
    return Array.from(this.auditLogs.values())
      .filter(log => log.userId === userId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit)
  }

  /**
   * Get security incidents
   */
  async getSecurityIncidents(
    status?: SecurityIncident['status']
  ): Promise<SecurityIncident[]> {
    let incidents = Array.from(this.securityIncidents.values())
    
    if (status) {
      incidents = incidents.filter(i => i.status === status)
    }
    
    return incidents.sort((a, b) => b.detectedAt.getTime() - a.detectedAt.getTime())
  }

  /**
   * Update incident status
   */
  async updateIncidentStatus(
    incidentId: string,
    status: SecurityIncident['status'],
    actions?: string[]
  ): Promise<boolean> {
    const incident = this.securityIncidents.get(incidentId)
    if (!incident) {
      return false
    }
    
    incident.status = status
    if (status === 'resolved') {
      incident.resolvedAt = new Date()
    }
    if (actions) {
      incident.actions.push(...actions)
    }
    
    logger.info('Security incident status updated', {
      incidentId,
      status,
      actions
    })
    
    return true
  }

  /**
   * Clean up old audit logs
   */
  async cleanupOldAuditLogs(retentionDays: number = 90): Promise<number> {
    const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000)
    const oldLogs = Array.from(this.auditLogs.values())
      .filter(log => log.timestamp < cutoffDate)
    
    for (const log of oldLogs) {
      this.auditLogs.delete(log.id)
    }
    
    logger.info('Old audit logs cleaned up', {
      deletedCount: oldLogs.length,
      retentionDays
    })
    
    return oldLogs.length
  }
}

export const securityManager = SecurityManager.getInstance()
