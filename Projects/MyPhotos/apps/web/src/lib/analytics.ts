import { logger } from './logger'

export interface AnalyticsEvent {
  id: string
  userId: string
  eventType: string
  eventData: Record<string, any>
  timestamp: Date
  sessionId: string
  userAgent: string
  ipAddress: string
  pageUrl?: string
  referrer?: string
}

export interface UserBehavior {
  userId: string
  sessionCount: number
  totalTimeSpent: number
  averageSessionDuration: number
  mostUsedFeatures: string[]
  favoriteCategories: string[]
  uploadPatterns: {
    timeOfDay: Record<string, number>
    dayOfWeek: Record<string, number>
    month: Record<string, number>
  }
  searchPatterns: {
    mostSearchedTerms: string[]
    searchSuccessRate: number
    averageSearchTime: number
  }
  sharingBehavior: {
    totalShares: number
    sharedWithCount: number
    mostSharedContent: string[]
  }
}

export interface ContentAnalytics {
  totalPhotos: number
  totalAlbums: number
  totalStorage: number
  averagePhotoSize: number
  popularTags: string[]
  contentByCategory: Record<string, number>
  contentByLocation: Record<string, number>
  contentByTime: {
    hourly: Record<string, number>
    daily: Record<string, number>
    monthly: Record<string, number>
  }
  engagementMetrics: {
    totalViews: number
    totalLikes: number
    totalComments: number
    averageRating: number
  }
}

export interface SystemMetrics {
  performance: {
    averageResponseTime: number
    errorRate: number
    uptime: number
    memoryUsage: number
    cpuUsage: number
  }
  storage: {
    totalUsed: number
    totalAvailable: number
    growthRate: number
    costPerGB: number
  }
  userActivity: {
    activeUsers: number
    newUsers: number
    returningUsers: number
    churnRate: number
  }
  featureUsage: {
    mostUsedFeatures: string[]
    leastUsedFeatures: string[]
    featureAdoptionRate: Record<string, number>
  }
}

export interface BusinessInsights {
  userGrowth: {
    totalUsers: number
    newUsersThisMonth: number
    growthRate: number
    retentionRate: number
  }
  revenueMetrics: {
    totalRevenue: number
    monthlyRecurringRevenue: number
    averageRevenuePerUser: number
    conversionRate: number
  }
  engagement: {
    dailyActiveUsers: number
    weeklyActiveUsers: number
    monthlyActiveUsers: number
    sessionDuration: number
  }
  content: {
    totalContent: number
    contentGrowthRate: number
    averageContentPerUser: number
    popularContentTypes: string[]
  }
}

export interface PredictiveAnalytics {
  userChurnPrediction: {
    userId: string
    churnProbability: number
    riskFactors: string[]
    recommendations: string[]
  }
  contentRecommendations: {
    userId: string
    recommendedPhotos: string[]
    recommendedAlbums: string[]
    confidence: number
  }
  storageOptimization: {
    predictedStorageNeeds: number
    costOptimization: number
    recommendedActions: string[]
  }
  featureAdoption: {
    featureName: string
    predictedAdoptionRate: number
    targetUsers: string[]
    successFactors: string[]
  }
}

/**
 * Advanced Analytics & Insights System
 * Provides comprehensive data analysis, user behavior tracking, and business intelligence
 */
export class AnalyticsManager {
  private static instance: AnalyticsManager
  private events: Map<string, AnalyticsEvent> = new Map()
  private userBehaviors: Map<string, UserBehavior> = new Map()
  private contentAnalytics: ContentAnalytics | null = null
  private systemMetrics: SystemMetrics | null = null
  private businessInsights: BusinessInsights | null = null
  private predictiveModels: Map<string, any> = new Map()

  static getInstance(): AnalyticsManager {
    if (!AnalyticsManager.instance) {
      AnalyticsManager.instance = new AnalyticsManager()
    }
    return AnalyticsManager.instance
  }

  /**
   * Track user event
   */
  async trackEvent(
    userId: string,
    eventType: string,
    eventData: Record<string, any>,
    sessionId: string,
    userAgent: string,
    ipAddress: string,
    pageUrl?: string,
    referrer?: string
  ): Promise<AnalyticsEvent> {
    const event: AnalyticsEvent = {
      id: `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      eventType,
      eventData,
      timestamp: new Date(),
      sessionId,
      userAgent,
      ipAddress,
      pageUrl,
      referrer
    }
    
    this.events.set(event.id, event)
    
    // Update user behavior in real-time
    await this.updateUserBehavior(userId, event)
    
    logger.info('Analytics event tracked', {
      eventId: event.id,
      userId,
      eventType,
      sessionId
    })
    
    return event
  }

  /**
   * Get user behavior analysis
   */
  async getUserBehavior(userId: string): Promise<UserBehavior | null> {
    return this.userBehaviors.get(userId) || null
  }

  /**
   * Get content analytics
   */
  async getContentAnalytics(): Promise<ContentAnalytics> {
    if (!this.contentAnalytics) {
      this.contentAnalytics = await this.calculateContentAnalytics()
    }
    return this.contentAnalytics
  }

  /**
   * Get system metrics
   */
  async getSystemMetrics(): Promise<SystemMetrics> {
    if (!this.systemMetrics) {
      this.systemMetrics = await this.calculateSystemMetrics()
    }
    return this.systemMetrics
  }

  /**
   * Get business insights
   */
  async getBusinessInsights(): Promise<BusinessInsights> {
    if (!this.businessInsights) {
      this.businessInsights = await this.calculateBusinessInsights()
    }
    return this.businessInsights
  }

  /**
   * Get predictive analytics
   */
  async getPredictiveAnalytics(userId?: string): Promise<{
    churnPrediction?: PredictiveAnalytics['userChurnPrediction']
    contentRecommendations?: PredictiveAnalytics['contentRecommendations']
    storageOptimization?: PredictiveAnalytics['storageOptimization']
    featureAdoption?: PredictiveAnalytics['featureAdoption']
  }> {
    const predictions: any = {}
    
    if (userId) {
      predictions.churnPrediction = await this.predictUserChurn(userId)
      predictions.contentRecommendations = await this.getContentRecommendations(userId)
    }
    
    predictions.storageOptimization = await this.predictStorageOptimization()
    predictions.featureAdoption = await this.predictFeatureAdoption()
    
    return predictions
  }

  /**
   * Generate comprehensive analytics report
   */
  async generateAnalyticsReport(
    startDate: Date,
    endDate: Date,
    includePredictions: boolean = false
  ): Promise<{
    period: { start: Date; end: Date }
    userBehavior: UserBehavior[]
    contentAnalytics: ContentAnalytics
    systemMetrics: SystemMetrics
    businessInsights: BusinessInsights
    predictions?: any
    recommendations: string[]
  }> {
    const eventsInPeriod = Array.from(this.events.values())
      .filter(event => event.timestamp >= startDate && event.timestamp <= endDate)
    
    const userBehaviors = Array.from(this.userBehaviors.values())
    
    const contentAnalytics = await this.getContentAnalytics()
    const systemMetrics = await this.getSystemMetrics()
    const businessInsights = await this.getBusinessInsights()
    
    let predictions = undefined
    if (includePredictions) {
      predictions = await this.getPredictiveAnalytics()
    }
    
    const recommendations = await this.generateRecommendations(
      userBehaviors,
      contentAnalytics,
      systemMetrics,
      businessInsights
    )
    
    logger.info('Analytics report generated', {
      period: { start: startDate, end: endDate },
      eventCount: eventsInPeriod.length,
      userCount: userBehaviors.length,
      includePredictions
    })
    
    return {
      period: { start: startDate, end: endDate },
      userBehavior: userBehaviors,
      contentAnalytics,
      systemMetrics,
      businessInsights,
      predictions,
      recommendations
    }
  }

  /**
   * Update user behavior based on event
   */
  private async updateUserBehavior(userId: string, event: AnalyticsEvent): Promise<void> {
    let behavior = this.userBehaviors.get(userId)
    
    if (!behavior) {
      behavior = {
        userId,
        sessionCount: 0,
        totalTimeSpent: 0,
        averageSessionDuration: 0,
        mostUsedFeatures: [],
        favoriteCategories: [],
        uploadPatterns: {
          timeOfDay: {},
          dayOfWeek: {},
          month: {}
        },
        searchPatterns: {
          mostSearchedTerms: [],
          searchSuccessRate: 0,
          averageSearchTime: 0
        },
        sharingBehavior: {
          totalShares: 0,
          sharedWithCount: 0,
          mostSharedContent: []
        }
      }
    }
    
    // Update session count
    if (event.eventType === 'session_start') {
      behavior.sessionCount++
    }
    
    // Update feature usage
    if (event.eventType === 'feature_used') {
      const feature = event.eventData.feature
      if (feature && !behavior.mostUsedFeatures.includes(feature)) {
        behavior.mostUsedFeatures.push(feature)
      }
    }
    
    // Update upload patterns
    if (event.eventType === 'photo_uploaded') {
      const hour = event.timestamp.getHours().toString()
      const day = event.timestamp.toLocaleDateString('en-US', { weekday: 'long' })
      const month = event.timestamp.toLocaleDateString('en-US', { month: 'long' })
      
      behavior.uploadPatterns.timeOfDay[hour] = (behavior.uploadPatterns.timeOfDay[hour] || 0) + 1
      behavior.uploadPatterns.dayOfWeek[day] = (behavior.uploadPatterns.dayOfWeek[day] || 0) + 1
      behavior.uploadPatterns.month[month] = (behavior.uploadPatterns.month[month] || 0) + 1
    }
    
    // Update search patterns
    if (event.eventType === 'search_performed') {
      const term = event.eventData.searchTerm
      if (term && !behavior.searchPatterns.mostSearchedTerms.includes(term)) {
        behavior.searchPatterns.mostSearchedTerms.push(term)
      }
    }
    
    // Update sharing behavior
    if (event.eventType === 'content_shared') {
      behavior.sharingBehavior.totalShares++
      const content = event.eventData.contentType
      if (content && !behavior.sharingBehavior.mostSharedContent.includes(content)) {
        behavior.sharingBehavior.mostSharedContent.push(content)
      }
    }
    
    this.userBehaviors.set(userId, behavior)
  }

  /**
   * Calculate content analytics
   */
  private async calculateContentAnalytics(): Promise<ContentAnalytics> {
    // Mock data for development
    return {
      totalPhotos: 1250,
      totalAlbums: 45,
      totalStorage: 15.5 * 1024 * 1024 * 1024, // 15.5 GB
      averagePhotoSize: 12.4 * 1024 * 1024, // 12.4 MB
      popularTags: ['nature', 'portrait', 'landscape', 'family', 'travel'],
      contentByCategory: {
        'Nature': 320,
        'Portrait': 280,
        'Landscape': 250,
        'Family': 200,
        'Travel': 200
      },
      contentByLocation: {
        'San Francisco': 150,
        'New York': 120,
        'Los Angeles': 100,
        'Chicago': 80,
        'Other': 800
      },
      contentByTime: {
        hourly: {
          '9': 120,
          '10': 150,
          '11': 180,
          '12': 200,
          '13': 160,
          '14': 140,
          '15': 130,
          '16': 110,
          '17': 90
        },
        daily: {
          'Monday': 180,
          'Tuesday': 190,
          'Wednesday': 200,
          'Thursday': 210,
          'Friday': 220,
          'Saturday': 150,
          'Sunday': 100
        },
        monthly: {
          'January': 1100,
          'February': 1200,
          'March': 1300,
          'April': 1400,
          'May': 1500,
          'June': 1600
        }
      },
      engagementMetrics: {
        totalViews: 45000,
        totalLikes: 3200,
        totalComments: 850,
        averageRating: 4.2
      }
    }
  }

  /**
   * Calculate system metrics
   */
  private async calculateSystemMetrics(): Promise<SystemMetrics> {
    // Mock data for development
    return {
      performance: {
        averageResponseTime: 245,
        errorRate: 0.02,
        uptime: 99.8,
        memoryUsage: 75,
        cpuUsage: 45
      },
      storage: {
        totalUsed: 15.5 * 1024 * 1024 * 1024, // 15.5 GB
        totalAvailable: 100 * 1024 * 1024 * 1024, // 100 GB
        growthRate: 12.5,
        costPerGB: 0.023
      },
      userActivity: {
        activeUsers: 1250,
        newUsers: 45,
        returningUsers: 1205,
        churnRate: 2.1
      },
      featureUsage: {
        mostUsedFeatures: ['photo_upload', 'search', 'albums', 'sharing'],
        leastUsedFeatures: ['advanced_search', 'analytics', 'export'],
        featureAdoptionRate: {
          'photo_upload': 95,
          'search': 88,
          'albums': 75,
          'sharing': 65,
          'advanced_search': 25,
          'analytics': 15,
          'export': 10
        }
      }
    }
  }

  /**
   * Calculate business insights
   */
  private async calculateBusinessInsights(): Promise<BusinessInsights> {
    // Mock data for development
    return {
      userGrowth: {
        totalUsers: 2500,
        newUsersThisMonth: 125,
        growthRate: 5.3,
        retentionRate: 87.5
      },
      revenueMetrics: {
        totalRevenue: 12500,
        monthlyRecurringRevenue: 2500,
        averageRevenuePerUser: 5.0,
        conversionRate: 3.2
      },
      engagement: {
        dailyActiveUsers: 850,
        weeklyActiveUsers: 1200,
        monthlyActiveUsers: 1800,
        sessionDuration: 12.5
      },
      content: {
        totalContent: 12500,
        contentGrowthRate: 15.2,
        averageContentPerUser: 5.0,
        popularContentTypes: ['photos', 'albums', 'collections']
      }
    }
  }

  /**
   * Predict user churn
   */
  private async predictUserChurn(userId: string): Promise<PredictiveAnalytics['userChurnPrediction']> {
    const behavior = this.userBehaviors.get(userId)
    if (!behavior) {
      return {
        userId,
        churnProbability: 0.5,
        riskFactors: ['insufficient_data'],
        recommendations: ['track_more_activity']
      }
    }
    
    // Simple churn prediction logic
    let churnProbability = 0.1
    const riskFactors: string[] = []
    
    if (behavior.sessionCount < 3) {
      churnProbability += 0.3
      riskFactors.push('low_session_count')
    }
    
    if (behavior.totalTimeSpent < 300) { // 5 minutes
      churnProbability += 0.2
      riskFactors.push('low_engagement')
    }
    
    if (behavior.sharingBehavior.totalShares === 0) {
      churnProbability += 0.1
      riskFactors.push('no_sharing_activity')
    }
    
    const recommendations = this.generateChurnRecommendations(riskFactors)
    
    return {
      userId,
      churnProbability: Math.min(churnProbability, 1.0),
      riskFactors,
      recommendations
    }
  }

  /**
   * Get content recommendations
   */
  private async getContentRecommendations(userId: string): Promise<PredictiveAnalytics['contentRecommendations']> {
    const behavior = this.userBehaviors.get(userId)
    if (!behavior) {
      return {
        userId,
        recommendedPhotos: [],
        recommendedAlbums: [],
        confidence: 0.0
      }
    }
    
    // Simple recommendation logic based on user preferences
    const recommendedPhotos = behavior.favoriteCategories.slice(0, 5)
    const recommendedAlbums = behavior.mostUsedFeatures.slice(0, 3)
    const confidence = Math.min(behavior.sessionCount / 10, 1.0)
    
    return {
      userId,
      recommendedPhotos,
      recommendedAlbums,
      confidence
    }
  }

  /**
   * Predict storage optimization
   */
  private async predictStorageOptimization(): Promise<PredictiveAnalytics['storageOptimization']> {
    const contentAnalytics = await this.getContentAnalytics()
    const systemMetrics = await this.getSystemMetrics()
    
    const currentUsage = systemMetrics.storage.totalUsed
    const growthRate = systemMetrics.storage.growthRate
    const predictedNeeds = currentUsage * (1 + growthRate / 100) * 12 // 12 months
    
    const costOptimization = predictedNeeds * systemMetrics.storage.costPerGB * 0.15 // 15% savings
    
    return {
      predictedStorageNeeds: predictedNeeds,
      costOptimization,
      recommendedActions: [
        'Implement intelligent tiering',
        'Enable compression for large files',
        'Set up automatic cleanup policies',
        'Optimize image formats'
      ]
    }
  }

  /**
   * Predict feature adoption
   */
  private async predictFeatureAdoption(): Promise<PredictiveAnalytics['featureAdoption']> {
    const systemMetrics = await this.getSystemMetrics()
    
    // Find least used feature
    const leastUsedFeature = systemMetrics.featureUsage.leastUsedFeatures[0]
    const currentAdoption = systemMetrics.featureUsage.featureAdoptionRate[leastUsedFeature] || 0
    
    return {
      featureName: leastUsedFeature,
      predictedAdoptionRate: Math.min(currentAdoption * 1.5, 100),
      targetUsers: ['power_users', 'early_adopters'],
      successFactors: [
        'Improve user interface',
        'Add onboarding tutorials',
        'Provide incentives for usage',
        'Gather user feedback'
      ]
    }
  }

  /**
   * Generate recommendations
   */
  private async generateRecommendations(
    userBehaviors: UserBehavior[],
    contentAnalytics: ContentAnalytics,
    systemMetrics: SystemMetrics,
    businessInsights: BusinessInsights
  ): Promise<string[]> {
    const recommendations: string[] = []
    
    // User engagement recommendations
    const lowEngagementUsers = userBehaviors.filter(b => b.totalTimeSpent < 300).length
    if (lowEngagementUsers > userBehaviors.length * 0.3) {
      recommendations.push('Implement onboarding improvements to increase user engagement')
    }
    
    // Content recommendations
    if (contentAnalytics.averagePhotoSize > 10 * 1024 * 1024) { // 10MB
      recommendations.push('Optimize image compression to reduce storage costs')
    }
    
    // System performance recommendations
    if (systemMetrics.performance.averageResponseTime > 500) {
      recommendations.push('Optimize database queries and implement caching')
    }
    
    // Business recommendations
    if (businessInsights.userGrowth.retentionRate < 85) {
      recommendations.push('Implement retention strategies to improve retention rate')
    }
    
    if (businessInsights.revenueMetrics.conversionRate < 5) {
      recommendations.push('Improve conversion funnel and add premium features')
    }
    
    return recommendations
  }

  /**
   * Generate churn recommendations
   */
  private generateChurnRecommendations(riskFactors: string[]): string[] {
    const recommendations: string[] = []
    
    if (riskFactors.includes('low_session_count')) {
      recommendations.push('Send onboarding emails with feature highlights')
    }
    
    if (riskFactors.includes('low_engagement')) {
      recommendations.push('Create personalized content recommendations')
    }
    
    if (riskFactors.includes('no_sharing_activity')) {
      recommendations.push('Promote sharing features with social incentives')
    }
    
    return recommendations
  }

  /**
   * Get analytics statistics
   */
  getAnalyticsStats(): {
    totalEvents: number
    totalUsers: number
    averageEventsPerUser: number
    mostActiveUsers: number
  } {
    const totalEvents = this.events.size
    const totalUsers = this.userBehaviors.size
    const averageEventsPerUser = totalUsers > 0 ? totalEvents / totalUsers : 0
    
    const mostActiveUsers = Array.from(this.userBehaviors.values())
      .filter(b => b.sessionCount > 10).length
    
    return {
      totalEvents,
      totalUsers,
      averageEventsPerUser,
      mostActiveUsers
    }
  }

  /**
   * Clean up old events
   */
  async cleanupOldEvents(retentionDays: number = 90): Promise<number> {
    const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000)
    const oldEvents = Array.from(this.events.values())
      .filter(event => event.timestamp < cutoffDate)
    
    for (const event of oldEvents) {
      this.events.delete(event.id)
    }
    
    logger.info('Old analytics events cleaned up', {
      deletedCount: oldEvents.length,
      retentionDays
    })
    
    return oldEvents.length
  }
}

export const analyticsManager = AnalyticsManager.getInstance()
