import { db } from './database'
import { fileStorage } from './file-storage'

export interface PhotoUpdateData {
  rating?: number
  tags?: string[]
  description?: string
  title?: string
  isPrivate?: boolean
}

export interface PhotoFilters {
  rating?: number
  tags?: string[]
  dateRange?: { start: Date; end: Date }
  location?: { lat: number; lng: number; radius: number }
  camera?: string
  hasGPS?: boolean
  isPrivate?: boolean
}

export class PhotoService {
  private static instance: PhotoService

  static getInstance(): PhotoService {
    if (!PhotoService.instance) {
      PhotoService.instance = new PhotoService()
    }
    return PhotoService.instance
  }

  /**
   * Get photos for a user with optional filtering and pagination
   */
  async getPhotos(
    userId: string,
    options?: {
      limit?: number
      offset?: number
      filters?: PhotoFilters
      sortBy?: 'date' | 'rating' | 'filename'
      sortOrder?: 'asc' | 'desc'
    }
  ) {
    try {
      const { limit = 50, offset = 0, filters, sortBy = 'date', sortOrder = 'desc' } = options || {}

      // Get photos from database
      let photos = await db.findPhotosByUserId(userId, {
        limit: limit * 2, // Get more to allow for filtering
        offset,
        rating: filters?.rating,
        tags: filters?.tags
      })

      // Apply additional filters
      if (filters) {
        photos = this.applyFilters(photos, filters)
      }

      // Sort photos
      photos = this.sortPhotos(photos, sortBy, sortOrder)

      // Limit results
      photos = photos.slice(0, limit)

      // Add computed properties
      const enrichedPhotos = photos.map(photo => ({
        ...photo,
        thumbnailUrl: (photo as any).thumbnailPath ? `/api/files/${(photo as any).thumbnailPath}` : null,
        previewUrl: (photo as any).previewPath ? `/api/files/${(photo as any).previewPath}` : null,
        originalUrl: (photo as any).filePath ? `/api/files/${(photo as any).filePath}` : null,
        exifData: this.parseExif((photo as any).exif || '{}'),
        tagsArray: Array.isArray((photo as any).tags) ? (photo as any).tags : []
      }))

      return enrichedPhotos
    } catch (error) {
      console.error('Error getting photos:', error)
      throw error
    }
  }

  /**
   * Get a single photo by ID
   */
  async getPhoto(photoId: string, userId: string) {
    try {
      const photos = await db.findPhotosByUserId(userId)
      const photo = photos.find(p => p.id === photoId)

      if (!photo) {
        return null
      }

      return {
        ...photo,
        thumbnailUrl: (photo as any).thumbnailPath ? `/api/files/${(photo as any).thumbnailPath}` : null,
        previewUrl: (photo as any).previewPath ? `/api/files/${(photo as any).previewPath}` : null,
        originalUrl: (photo as any).filePath ? `/api/files/${(photo as any).filePath}` : null,
        exifData: this.parseExif((photo as any).exif || '{}'),
        tagsArray: Array.isArray((photo as any).tags) ? (photo as any).tags : []
      }
    } catch (error) {
      console.error('Error getting photo:', error)
      throw error
    }
  }

  /**
   * Update photo metadata
   */
  async updatePhoto(photoId: string, userId: string, updateData: PhotoUpdateData) {
    try {
      // For now, this is a placeholder since we need to implement photo updates in the database
      // In a real implementation, this would update the photo record
      console.log('Photo update requested:', { photoId, userId, updateData })
      
      // Return the updated photo
      return await this.getPhoto(photoId, userId)
    } catch (error) {
      console.error('Error updating photo:', error)
      throw error
    }
  }

  /**
   * Delete a photo
   */
  async deletePhoto(photoId: string, userId: string) {
    try {
      const photo = await this.getPhoto(photoId, userId)
      
      if (!photo) {
        throw new Error('Photo not found')
      }

      // Delete files from storage
      if ((photo as any).filePath) {
        await fileStorage.deleteFile(
          (photo as any).filePath,
          (photo as any).thumbnailPath || undefined,
          (photo as any).previewPath || undefined
        )
      }

      // Delete from database (placeholder - needs implementation)
      console.log('Photo deletion requested:', { photoId, userId })
      
      return { success: true }
    } catch (error) {
      console.error('Error deleting photo:', error)
      throw error
    }
  }

  /**
   * Get photo statistics
   */
  async getPhotoStats(userId: string) {
    try {
      const photos = await db.findPhotosByUserId(userId, { limit: 10000 })
      
      const stats = {
        totalPhotos: photos.length,
        totalSize: photos.reduce((sum, p) => sum + ((p as any).fileSize || 0), 0),
        averageRating: photos.length > 0 
          ? photos.reduce((sum, p) => sum + ((p as any).rating || 0), 0) / photos.length 
          : 0,
        byCamera: this.groupByCamera(photos),
        byMonth: this.groupByMonth(photos),
        byRating: this.groupByRating(photos),
        withGPS: photos.filter(p => (p as any).latitude && (p as any).longitude).length,
        recentUploads: photos
          .sort((a, b) => new Date((b as any).importedAt).getTime() - new Date((a as any).importedAt).getTime())
          .slice(0, 10)
      }

      return stats
    } catch (error) {
      console.error('Error getting photo stats:', error)
      throw error
    }
  }

  /**
   * Search photos
   */
  async searchPhotos(
    userId: string,
    query: string,
    options?: {
      limit?: number
      filters?: PhotoFilters
    }
  ) {
    try {
      const { limit = 50, filters } = options || {}

      // Use the database search function
      let photos = await db.searchPhotos(query, userId, {
        limit: limit * 2,
        tags: filters?.tags,
        rating: filters?.rating
      })

      // Apply additional filters
      if (filters) {
        photos = this.applyFilters(photos, filters)
      }

      // Limit results
      photos = photos.slice(0, limit)

      // Add computed properties
      const enrichedPhotos = photos.map(photo => ({
        ...photo,
        thumbnailUrl: (photo as any).thumbnailPath ? `/api/files/${(photo as any).thumbnailPath}` : null,
        previewUrl: (photo as any).previewPath ? `/api/files/${(photo as any).previewPath}` : null,
        originalUrl: (photo as any).filePath ? `/api/files/${(photo as any).filePath}` : null,
        exifData: this.parseExif((photo as any).exif || '{}'),
        tagsArray: Array.isArray((photo as any).tags) ? (photo as any).tags : []
      }))

      return enrichedPhotos
    } catch (error) {
      console.error('Error searching photos:', error)
      throw error
    }
  }

  // Private helper methods

  private applyFilters(photos: any[], filters: PhotoFilters): any[] {
    let filtered = [...photos]

    if (filters.dateRange) {
      filtered = filtered.filter(photo => {
        const photoDate = new Date(photo.takenAt)
        return photoDate >= filters.dateRange!.start && photoDate <= filters.dateRange!.end
      })
    }

    if (filters.camera) {
      filtered = filtered.filter(photo => {
        const exif = this.parseExif(photo.exif)
        return exif?.make?.toLowerCase().includes(filters.camera!.toLowerCase()) ||
               exif?.model?.toLowerCase().includes(filters.camera!.toLowerCase())
      })
    }

    if (filters.hasGPS !== undefined) {
      filtered = filtered.filter(photo => {
        const hasGPS = !!(photo.latitude && photo.longitude)
        return hasGPS === filters.hasGPS
      })
    }

    if (filters.location) {
      filtered = filtered.filter(photo => {
        if (!photo.latitude || !photo.longitude) return false
        
        const distance = this.calculateDistance(
          photo.latitude,
          photo.longitude,
          filters.location!.lat,
          filters.location!.lng
        )
        
        return distance <= filters.location!.radius
      })
    }

    return filtered
  }

  private sortPhotos(photos: any[], sortBy: string, sortOrder: string): any[] {
    return photos.sort((a, b) => {
      let aValue: any, bValue: any

      switch (sortBy) {
        case 'date':
          aValue = new Date(a.takenAt).getTime()
          bValue = new Date(b.takenAt).getTime()
          break
        case 'rating':
          aValue = a.rating || 0
          bValue = b.rating || 0
          break
        case 'filename':
          aValue = a.filename.toLowerCase()
          bValue = b.filename.toLowerCase()
          break
        default:
          aValue = new Date(a.createdAt).getTime()
          bValue = new Date(b.createdAt).getTime()
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1
      } else {
        return aValue < bValue ? 1 : -1
      }
    })
  }

  private parseExif(exifString: string): any {
    try {
      return JSON.parse(exifString || '{}')
    } catch {
      return {}
    }
  }

  private groupByCamera(photos: any[]): Record<string, number> {
    const groups: Record<string, number> = {}
    
    photos.forEach(photo => {
      const exif = this.parseExif(photo.exif)
      const camera = exif?.make && exif?.model 
        ? `${exif.make} ${exif.model}` 
        : 'Unknown'
      
      groups[camera] = (groups[camera] || 0) + 1
    })
    
    return groups
  }

  private groupByMonth(photos: any[]): Record<string, number> {
    const groups: Record<string, number> = {}
    
    photos.forEach(photo => {
      const date = new Date(photo.takenAt)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      groups[monthKey] = (groups[monthKey] || 0) + 1
    })
    
    return groups
  }

  private groupByRating(photos: any[]): Record<string, number> {
    const groups: Record<string, number> = {
      '0': 0, '1': 0, '2': 0, '3': 0, '4': 0, '5': 0
    }
    
    photos.forEach(photo => {
      const rating = Math.floor(photo.rating || 0)
      groups[rating.toString()] = (groups[rating.toString()] || 0) + 1
    })
    
    return groups
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371 // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1)
    const dLng = this.toRadians(lng2 - lng1)
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2)
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    
    return R * c
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180)
  }
}

export const photoService = PhotoService.getInstance()
