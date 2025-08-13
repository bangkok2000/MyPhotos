import { logger } from './logger'

export interface SharePermission {
  id: string
  userId: string
  resourceId: string
  resourceType: 'photo' | 'album' | 'collection'
  permission: 'view' | 'edit' | 'admin'
  grantedAt: Date
  expiresAt?: Date
  grantedBy: string
}

export interface ShareLink {
  id: string
  resourceId: string
  resourceType: 'photo' | 'album' | 'collection'
  token: string
  password?: string
  expiresAt?: Date
  maxViews?: number
  currentViews: number
  createdAt: Date
  createdBy: string
  isActive: boolean
}

export interface Collaboration {
  id: string
  name: string
  description?: string
  ownerId: string
  members: Array<{
    userId: string
    role: 'owner' | 'admin' | 'editor' | 'viewer'
    joinedAt: Date
    permissions: string[]
  }>
  resources: Array<{
    id: string
    type: 'photo' | 'album' | 'collection'
    addedAt: Date
    addedBy: string
  }>
  settings: {
    allowComments: boolean
    allowDownloads: boolean
    allowSharing: boolean
    requireApproval: boolean
    autoSync: boolean
  }
  createdAt: Date
  updatedAt: Date
}

export interface ShareRequest {
  id: string
  fromUserId: string
  toUserId: string
  resourceId: string
  resourceType: 'photo' | 'album' | 'collection'
  permission: 'view' | 'edit' | 'admin'
  message?: string
  status: 'pending' | 'approved' | 'rejected' | 'expired'
  createdAt: Date
  respondedAt?: Date
  expiresAt: Date
}

export interface ShareOptions {
  permission: 'view' | 'edit' | 'admin'
  expiresAt?: Date
  password?: string
  maxViews?: number
  allowDownload?: boolean
  allowComments?: boolean
  notifyUsers?: boolean
}

/**
 * Advanced Sharing & Collaboration System
 * Handles real-time sharing, permissions, and collaboration features
 */
export class SharingSystem {
  private static instance: SharingSystem
  private permissions: Map<string, SharePermission> = new Map()
  private shareLinks: Map<string, ShareLink> = new Map()
  private collaborations: Map<string, Collaboration> = new Map()
  private shareRequests: Map<string, ShareRequest> = new Map()
  private activeConnections: Map<string, WebSocket> = new Map()

  static getInstance(): SharingSystem {
    if (!SharingSystem.instance) {
      SharingSystem.instance = new SharingSystem()
    }
    return SharingSystem.instance
  }

  /**
   * Share a resource with specific users
   */
  async shareWithUsers(
    resourceId: string,
    resourceType: 'photo' | 'album' | 'collection',
    userIds: string[],
    options: ShareOptions,
    grantedBy: string
  ): Promise<SharePermission[]> {
    const permissions: SharePermission[] = []
    
    for (const userId of userIds) {
      const permission: SharePermission = {
        id: `perm-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId,
        resourceId,
        resourceType,
        permission: options.permission,
        grantedAt: new Date(),
        expiresAt: options.expiresAt,
        grantedBy
      }
      
      this.permissions.set(permission.id, permission)
      permissions.push(permission)
      
      // Notify user if enabled
      if (options.notifyUsers) {
        await this.notifyUser(userId, 'share', {
          resourceId,
          resourceType,
          permission: options.permission,
          grantedBy
        })
      }
      
      logger.info('Resource shared with user', {
        resourceId,
        resourceType,
        userId,
        permission: options.permission,
        grantedBy
      })
    }
    
    return permissions
  }

  /**
   * Create a shareable link
   */
  async createShareLink(
    resourceId: string,
    resourceType: 'photo' | 'album' | 'collection',
    options: ShareOptions,
    createdBy: string
  ): Promise<ShareLink> {
    const token = this.generateSecureToken()
    
    const shareLink: ShareLink = {
      id: `link-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      resourceId,
      resourceType,
      token,
      password: options.password,
      expiresAt: options.expiresAt,
      maxViews: options.maxViews,
      currentViews: 0,
      createdAt: new Date(),
      createdBy,
      isActive: true
    }
    
    this.shareLinks.set(shareLink.id, shareLink)
    
    logger.info('Share link created', {
      resourceId,
      resourceType,
      createdBy,
      hasPassword: !!options.password,
      expiresAt: options.expiresAt
    })
    
    return shareLink
  }

  /**
   * Access a shared resource via link
   */
  async accessSharedResource(
    token: string,
    password?: string,
    viewerId?: string
  ): Promise<{ resource: any; permission: string } | null> {
    const shareLink = Array.from(this.shareLinks.values())
      .find(link => link.token === token && link.isActive)
    
    if (!shareLink) {
      return null
    }
    
    // Check if link has expired
    if (shareLink.expiresAt && new Date() > shareLink.expiresAt) {
      shareLink.isActive = false
      return null
    }
    
    // Check password if required
    if (shareLink.password && shareLink.password !== password) {
      return null
    }
    
    // Check view limit
    if (shareLink.maxViews && shareLink.currentViews >= shareLink.maxViews) {
      shareLink.isActive = false
      return null
    }
    
    // Increment view count
    shareLink.currentViews++
    
    // Log access
    logger.info('Shared resource accessed', {
      resourceId: shareLink.resourceId,
      resourceType: shareLink.resourceType,
      viewerId,
      currentViews: shareLink.currentViews
    })
    
    // In production, fetch the actual resource from database
    const mockResource = {
      id: shareLink.resourceId,
      type: shareLink.resourceType,
      name: `Shared ${shareLink.resourceType}`,
      url: `/api/shared/${token}`
    }
    
    return {
      resource: mockResource,
      permission: 'view'
    }
  }

  /**
   * Create a collaboration workspace
   */
  async createCollaboration(
    name: string,
    description: string,
    ownerId: string,
    settings: Collaboration['settings']
  ): Promise<Collaboration> {
    const collaboration: Collaboration = {
      id: `collab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      description,
      ownerId,
      members: [{
        userId: ownerId,
        role: 'owner',
        joinedAt: new Date(),
        permissions: ['view', 'edit', 'admin', 'share', 'delete']
      }],
      resources: [],
      settings,
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    this.collaborations.set(collaboration.id, collaboration)
    
    logger.info('Collaboration created', {
      collaborationId: collaboration.id,
      name,
      ownerId
    })
    
    return collaboration
  }

  /**
   * Add member to collaboration
   */
  async addCollaborationMember(
    collaborationId: string,
    userId: string,
    role: 'admin' | 'editor' | 'viewer',
    addedBy: string
  ): Promise<boolean> {
    const collaboration = this.collaborations.get(collaborationId)
    if (!collaboration) {
      return false
    }
    
    // Check if user has permission to add members
    const adderMember = collaboration.members.find(m => m.userId === addedBy)
    if (!adderMember || !adderMember.permissions.includes('admin')) {
      return false
    }
    
    // Check if user is already a member
    if (collaboration.members.find(m => m.userId === userId)) {
      return false
    }
    
    const permissions = this.getPermissionsForRole(role)
    
    collaboration.members.push({
      userId,
      role,
      joinedAt: new Date(),
      permissions
    })
    
    collaboration.updatedAt = new Date()
    
    // Notify user
    await this.notifyUser(userId, 'collaboration_invite', {
      collaborationId,
      collaborationName: collaboration.name,
      role,
      invitedBy: addedBy
    })
    
    logger.info('Member added to collaboration', {
      collaborationId,
      userId,
      role,
      addedBy
    })
    
    return true
  }

  /**
   * Add resource to collaboration
   */
  async addResourceToCollaboration(
    collaborationId: string,
    resourceId: string,
    resourceType: 'photo' | 'album' | 'collection',
    addedBy: string
  ): Promise<boolean> {
    const collaboration = this.collaborations.get(collaborationId)
    if (!collaboration) {
      return false
    }
    
    // Check if user has permission to add resources
    const member = collaboration.members.find(m => m.userId === addedBy)
    if (!member || !member.permissions.includes('edit')) {
      return false
    }
    
    // Check if resource is already added
    if (collaboration.resources.find(r => r.id === resourceId)) {
      return false
    }
    
    collaboration.resources.push({
      id: resourceId,
      type: resourceType,
      addedAt: new Date(),
      addedBy
    })
    
    collaboration.updatedAt = new Date()
    
    // Notify all members
    for (const member of collaboration.members) {
      if (member.userId !== addedBy) {
        await this.notifyUser(member.userId, 'resource_added', {
          collaborationId,
          collaborationName: collaboration.name,
          resourceId,
          resourceType,
          addedBy
        })
      }
    }
    
    logger.info('Resource added to collaboration', {
      collaborationId,
      resourceId,
      resourceType,
      addedBy
    })
    
    return true
  }

  /**
   * Request access to a resource
   */
  async requestAccess(
    fromUserId: string,
    toUserId: string,
    resourceId: string,
    resourceType: 'photo' | 'album' | 'collection',
    permission: 'view' | 'edit' | 'admin',
    message?: string
  ): Promise<ShareRequest> {
    const request: ShareRequest = {
      id: `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fromUserId,
      toUserId,
      resourceId,
      resourceType,
      permission,
      message,
      status: 'pending',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    }
    
    this.shareRequests.set(request.id, request)
    
    // Notify resource owner
    await this.notifyUser(toUserId, 'access_request', {
      requestId: request.id,
      fromUserId,
      resourceId,
      resourceType,
      permission,
      message
    })
    
    logger.info('Access request created', {
      requestId: request.id,
      fromUserId,
      toUserId,
      resourceId,
      resourceType,
      permission
    })
    
    return request
  }

  /**
   * Respond to access request
   */
  async respondToAccessRequest(
    requestId: string,
    status: 'approved' | 'rejected',
    respondedBy: string
  ): Promise<boolean> {
    const request = this.shareRequests.get(requestId)
    if (!request || request.status !== 'pending') {
      return false
    }
    
    request.status = status
    request.respondedAt = new Date()
    
    if (status === 'approved') {
      // Create permission
      const permission: SharePermission = {
        id: `perm-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId: request.fromUserId,
        resourceId: request.resourceId,
        resourceType: request.resourceType,
        permission: request.permission,
        grantedAt: new Date(),
        grantedBy: respondedBy
      }
      
      this.permissions.set(permission.id, permission)
    }
    
    // Notify requester
    await this.notifyUser(request.fromUserId, 'access_response', {
      requestId,
      status,
      resourceId: request.resourceId,
      resourceType: request.resourceType,
      respondedBy
    })
    
    logger.info('Access request responded to', {
      requestId,
      status,
      respondedBy
    })
    
    return true
  }

  /**
   * Check user permissions for a resource
   */
  async checkPermission(
    userId: string,
    resourceId: string,
    resourceType: 'photo' | 'album' | 'collection',
    requiredPermission: 'view' | 'edit' | 'admin'
  ): Promise<boolean> {
    // Check direct permissions
    const permission = Array.from(this.permissions.values())
      .find(p => p.userId === userId && 
                  p.resourceId === resourceId && 
                  p.resourceType === resourceType)
    
    if (permission) {
      return this.hasPermission(permission.permission, requiredPermission)
    }
    
    // Check collaboration permissions
    const collaboration = Array.from(this.collaborations.values())
      .find(c => c.resources.some(r => r.id === resourceId))
    
    if (collaboration) {
      const member = collaboration.members.find(m => m.userId === userId)
      if (member) {
        return member.permissions.includes(requiredPermission)
      }
    }
    
    return false
  }

  /**
   * Get user's shared resources
   */
  async getUserSharedResources(userId: string): Promise<{
    sharedWithMe: Array<{ resource: any; permission: string }>
    sharedByMe: Array<{ resource: any; permission: string }>
  }> {
    const sharedWithMe = Array.from(this.permissions.values())
      .filter(p => p.userId === userId)
      .map(p => ({
        resource: { id: p.resourceId, type: p.resourceType },
        permission: p.permission
      }))
    
    const sharedByMe = Array.from(this.permissions.values())
      .filter(p => p.grantedBy === userId)
      .map(p => ({
        resource: { id: p.resourceId, type: p.resourceType },
        permission: p.permission
      }))
    
    return { sharedWithMe, sharedByMe }
  }

  /**
   * Get user's collaborations
   */
  async getUserCollaborations(userId: string): Promise<Collaboration[]> {
    return Array.from(this.collaborations.values())
      .filter(c => c.members.some(m => m.userId === userId))
  }

  /**
   * Revoke access to a resource
   */
  async revokeAccess(
    permissionId: string,
    revokedBy: string
  ): Promise<boolean> {
    const permission = this.permissions.get(permissionId)
    if (!permission) {
      return false
    }
    
    // Check if user has permission to revoke
    if (permission.grantedBy !== revokedBy) {
      return false
    }
    
    this.permissions.delete(permissionId)
    
    // Notify user
    await this.notifyUser(permission.userId, 'access_revoked', {
      resourceId: permission.resourceId,
      resourceType: permission.resourceType,
      revokedBy
    })
    
    logger.info('Access revoked', {
      permissionId,
      userId: permission.userId,
      revokedBy
    })
    
    return true
  }

  /**
   * Deactivate share link
   */
  async deactivateShareLink(linkId: string, deactivatedBy: string): Promise<boolean> {
    const shareLink = this.shareLinks.get(linkId)
    if (!shareLink || shareLink.createdBy !== deactivatedBy) {
      return false
    }
    
    shareLink.isActive = false
    
    logger.info('Share link deactivated', {
      linkId,
      deactivatedBy
    })
    
    return true
  }

  /**
   * Get sharing statistics
   */
  getSharingStats(): {
    totalPermissions: number
    totalShareLinks: number
    totalCollaborations: number
    pendingRequests: number
    activeConnections: number
  } {
    const pendingRequests = Array.from(this.shareRequests.values())
      .filter(r => r.status === 'pending').length
    
    return {
      totalPermissions: this.permissions.size,
      totalShareLinks: this.shareLinks.size,
      totalCollaborations: this.collaborations.size,
      pendingRequests,
      activeConnections: this.activeConnections.size
    }
  }

  /**
   * Generate secure token for share links
   */
  private generateSecureToken(): string {
    return Array.from({ length: 32 }, () => 
      Math.floor(Math.random() * 36).toString(36)
    ).join('')
  }

  /**
   * Check if permission level includes required permission
   */
  private hasPermission(
    userPermission: 'view' | 'edit' | 'admin',
    requiredPermission: 'view' | 'edit' | 'admin'
  ): boolean {
    const levels = { view: 1, edit: 2, admin: 3 }
    return levels[userPermission] >= levels[requiredPermission]
  }

  /**
   * Get permissions for collaboration role
   */
  private getPermissionsForRole(role: 'admin' | 'editor' | 'viewer'): string[] {
    switch (role) {
      case 'admin':
        return ['view', 'edit', 'admin', 'share', 'delete']
      case 'editor':
        return ['view', 'edit', 'share']
      case 'viewer':
        return ['view']
      default:
        return ['view']
    }
  }

  /**
   * Notify user (simulated for development)
   */
  private async notifyUser(
    userId: string,
    type: string,
    data: any
  ): Promise<void> {
    // In production, this would send real-time notifications
    logger.info('User notification', { userId, type, data })
  }
}

export const sharingSystem = SharingSystem.getInstance()
