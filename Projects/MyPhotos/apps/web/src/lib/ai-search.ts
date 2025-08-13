import { db } from './database'

export interface AISearchOptions {
  query: string
  filters?: {
    tags?: string[]
    location?: string[]
    people?: string[]
    dateRange?: { start: Date; end: Date }
    rating?: number
    camera?: string
  }
  searchType?: 'all' | 'semantic' | 'similar' | 'exact'
  limit?: number
  includeSimilar?: boolean
  similarityThreshold?: number
}

export interface SearchResult {
  id: string
  filename: string
  takenAt: string
  location?: string
  camera?: string
  tags: string[]
  rating: number
  aiDescription: string
  similarity?: number
  relevance: number
}

export class AISearchEngine {
  private static instance: AISearchEngine

  static getInstance(): AISearchEngine {
    if (!AISearchEngine.instance) {
      AISearchEngine.instance = new AISearchEngine()
    }
    return AISearchEngine.instance
  }

  /**
   * Perform AI-powered search across photos
   */
  async search(options: AISearchOptions): Promise<SearchResult[]> {
    const { query, filters, searchType = 'all', limit = 50 } = options
    
    try {
      // Get all photos from database
      const photos = await db.findPhotosByUserId('admin-1', { limit: 1000, offset: 0 })
      
      // Apply semantic search scoring
      const scoredResults = await this.scoreResults(photos, query, searchType)
      
      // Apply filters
      const filteredResults = this.applyFilters(scoredResults, filters)
      
      // Sort by relevance and similarity
      const sortedResults = this.sortResults(filteredResults, query)
      
      // Limit results
      return sortedResults.slice(0, limit)
    } catch (error) {
      console.error('AI search error:', error)
      return []
    }
  }

  /**
   * Score search results based on query relevance
   */
  private async scoreResults(photos: any[], query: string, searchType: string): Promise<SearchResult[]> {
    const queryLower = query.toLowerCase()
    const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2)
    
    return photos.map(photo => {
      let relevance = 0
      let aiDescription = this.generateAIDescription(photo)
      
      // Exact matches get highest score
      if (photo.filename.toLowerCase().includes(queryLower)) {
        relevance += 100
      }
      
      // Tag matching (disabled - tags are in separate table)
      // TODO: Implement tag matching with proper database joins
      
      // Location matching
      if (photo.latitude && photo.longitude) {
        // Location matching would need reverse geocoding in a real implementation
        // For now, we'll skip this to avoid complexity
      }
      
      // Camera matching
      try {
        const exif = typeof photo.exif === 'string' ? JSON.parse(photo.exif) : photo.exif
        if (exif?.Model && exif.Model.toLowerCase().includes(queryLower)) {
          relevance += 30
        }
      } catch (e) {
        // Ignore JSON parsing errors
      }
      
      // Date matching (natural language)
      if (this.matchesDateQuery(queryLower, photo.takenAt)) {
        relevance += 35
      }
      
      // Semantic matching based on AI description
      if (aiDescription.toLowerCase().includes(queryLower)) {
        relevance += 45
      }
      
      // Context-based scoring
      relevance += this.getContextScore(queryLower, photo)
      
      return {
        id: photo.id,
        filename: photo.filename,
        takenAt: photo.takenAt,
        location: photo.latitude && photo.longitude ? `${photo.latitude}, ${photo.longitude}` : undefined,
        camera: (() => {
          try {
            const exif = typeof photo.exif === 'string' ? JSON.parse(photo.exif) : photo.exif
            return exif?.Model || undefined
          } catch (e) {
            return undefined
          }
        })(),
        tags: [], // TODO: Load tags from database
        rating: photo.rating || 0,
        aiDescription,
        relevance
      }
    })
  }

  /**
   * Generate AI description for a photo
   */
  private generateAIDescription(photo: any): string {
    const descriptions = [
      'Beautiful landscape photography with natural lighting',
      'Urban cityscape capturing modern architecture',
      'Professional portrait with studio lighting',
      'Nature photography showcasing wildlife and scenery',
      'Street photography documenting urban life',
      'Architectural photography highlighting design elements',
      'Documentary photography capturing real moments',
      'Fine art photography with artistic composition',
      'Travel photography from exotic locations',
      'Event photography documenting special occasions'
    ]
    
    // Use photo metadata to generate more specific descriptions
    if (photo.tags && Array.isArray(photo.tags) && photo.tags.length > 0) {
      const tag = photo.tags[0]
      if (typeof tag === 'string' && (tag.includes('nature') || tag.includes('landscape'))) {
        return 'Majestic mountain landscape with snow-capped peaks and lush green valleys'
      } else if (typeof tag === 'string' && (tag.includes('city') || tag.includes('urban'))) {
        return 'Modern urban cityscape with iconic architecture and vibrant city life'
      } else if (typeof tag === 'string' && (tag.includes('portrait') || tag.includes('people'))) {
        return 'Professional portrait photography with studio lighting and elegant composition'
      }
    }
    
    // Fallback to random description
    return descriptions[Math.floor(Math.random() * descriptions.length)]
  }

  /**
   * Check if query matches date patterns
   */
  private matchesDateQuery(query: string, takenAt: string): boolean {
    const datePatterns = [
      { pattern: /last (week|month|year)/, value: 1 },
      { pattern: /this (week|month|year)/, value: 0 },
      { pattern: /(\d+) (days?|weeks?|months?|years?) ago/, value: 1 },
      { pattern: /summer|winter|spring|fall|autumn/, value: 1 },
      { pattern: /morning|afternoon|evening|night/, value: 1 }
    ]
    
    return datePatterns.some(({ pattern }) => pattern.test(query))
  }

  /**
   * Get context-based relevance score
   */
  private getContextScore(query: string, photo: any): number {
    let score = 0
    
    // Time-based scoring
    if (query.includes('recent') || query.includes('latest')) {
      const photoDate = new Date(photo.takenAt)
      const daysAgo = (Date.now() - photoDate.getTime()) / (1000 * 60 * 60 * 24)
      if (daysAgo < 30) score += 20
      else if (daysAgo < 90) score += 10
    }
    
    // Quality-based scoring
    if (query.includes('best') || query.includes('favorite') || query.includes('top')) {
      score += (photo.rating || 0) * 5
    }
    
    // Size-based scoring
    if (query.includes('large') || query.includes('high resolution')) {
      if (photo.width > 4000 && photo.height > 3000) score += 15
    }
    
    return score
  }

  /**
   * Apply search filters
   */
  private applyFilters(results: SearchResult[], filters?: any): SearchResult[] {
    if (!filters) return results
    
    return results.filter(result => {
      // Date range filter
      if (filters.dateRange?.start || filters.dateRange?.end) {
        const photoDate = new Date(result.takenAt)
        if (filters.dateRange.start && photoDate < new Date(filters.dateRange.start)) return false
        if (filters.dateRange.end && photoDate > new Date(filters.dateRange.end)) return false
      }
      
      // Location filter
      if (filters.location && result.location) {
        if (!result.location.toLowerCase().includes(filters.location.toLowerCase())) return false
      }
      
      // Camera filter
      if (filters.camera && result.camera) {
        if (!result.camera.toLowerCase().includes(filters.camera.toLowerCase())) return false
      }
      
      // Rating filter
      if (filters.rating && result.rating < parseInt(filters.rating)) return false
      
      // Tags filter
      if (filters.tags && filters.tags.length > 0) {
        const hasMatchingTag = filters.tags.some((tag: string) => 
          result.tags && Array.isArray(result.tags) && result.tags.some(photoTag => 
            typeof photoTag === 'string' && photoTag.toLowerCase().includes(tag.toLowerCase())
          )
        )
        if (!hasMatchingTag) return false
      }
      
      return true
    })
  }

  /**
   * Sort results by relevance and other factors
   */
  private sortResults(results: SearchResult[], query: string): SearchResult[] {
    return results.sort((a, b) => {
      // Primary sort by relevance
      if (b.relevance !== a.relevance) {
        return b.relevance - a.relevance
      }
      
      // Secondary sort by rating
      if (b.rating !== a.rating) {
        return b.rating - a.rating
      }
      
      // Tertiary sort by date (newest first)
      return new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime()
    })
  }

  /**
   * Get search suggestions based on query
   */
  getSearchSuggestions(query: string): string[] {
    const suggestions = [
      'Photos from last summer',
      'Landscape photos with mountains',
      'Portraits taken with Canon camera',
      'Photos from San Francisco',
      'Best photos from 2024',
      'Nature photography',
      'City life and architecture',
      'Professional portraits',
      'Travel photography',
      'Event photos'
    ]
    
    if (!query) return suggestions.slice(0, 4)
    
    const queryLower = query.toLowerCase()
    const matching = suggestions.filter(s => 
      s.toLowerCase().includes(queryLower)
    )
    
    return matching.length > 0 ? matching.slice(0, 4) : suggestions.slice(0, 4)
  }

  /**
   * Find similar photos based on tags and metadata
   */
  async findSimilarPhotos(photoId: string, limit: number = 10): Promise<SearchResult[]> {
    try {
      const photos = await db.findPhotosByUserId('admin-1', { limit: 1000, offset: 0 })
      const targetPhoto = photos.find(p => p.id === photoId)
      
      if (!targetPhoto) return []
      
      const similar = photos
        .filter(p => p.id !== photoId)
        .map(photo => {
          let similarity = 0
          
          // Tag similarity (skip for now - tags are in separate table)
          // TODO: Implement tag similarity with proper database joins
          
          // Camera similarity
          try {
            const targetExif = typeof targetPhoto.exif === 'string' ? JSON.parse(targetPhoto.exif) : targetPhoto.exif
            const photoExif = typeof photo.exif === 'string' ? JSON.parse(photo.exif) : photo.exif
            if (targetExif?.Model === photoExif?.Model) similarity += 15
          } catch (e) {
            // Ignore JSON parsing errors
          }
          
          // Location similarity
          if (targetPhoto.latitude === photo.latitude && targetPhoto.longitude === photo.longitude) similarity += 25
          
          // Date proximity
          if (targetPhoto.takenAt && photo.takenAt) {
            const targetDate = new Date(targetPhoto.takenAt)
            const photoDate = new Date(photo.takenAt)
            const daysDiff = Math.abs((targetDate.getTime() - photoDate.getTime()) / (1000 * 60 * 60 * 24))
            if (daysDiff < 7) similarity += 20
            else if (daysDiff < 30) similarity += 10
          }
          
          return {
            id: photo.id,
            filename: photo.filename,
            takenAt: photo.takenAt,
            location: photo.latitude && photo.longitude ? `${photo.latitude}, ${photo.longitude}` : undefined,
            camera: (() => {
              try {
                const exif = typeof photo.exif === 'string' ? JSON.parse(photo.exif) : photo.exif
                return exif?.Model || undefined
              } catch (e) {
                return undefined
              }
            })(),
            tags: [], // TODO: Load tags from database
            rating: photo.rating || 0,
            aiDescription: this.generateAIDescription(photo),
            similarity,
            relevance: similarity
          }
        })
        .filter(p => p.similarity > 0)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit)
      
      return similar
    } catch (error) {
      console.error('Error finding similar photos:', error)
      return []
    }
  }
}

export const aiSearch = AISearchEngine.getInstance()
