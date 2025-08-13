import { db } from './database'
import { fileStorage } from './file-storage'
import { exifExtractor } from './exif-extractor'

export interface ImportOptions {
  generateThumbnails: boolean
  extractMetadata: boolean
  deduplicate: boolean
  autoTag: boolean
  albumId?: string
  tags?: string[]
  personIds?: string[] // Added: link photos to specific people
  locationId?: string // Added: link photos to specific location
  autoDetectPeople: boolean // Added: auto-detect people in photos
  autoDetectLocation: boolean // Added: auto-detect location from GPS
}

export interface ImportResult {
  success: boolean
  photoId?: string
  error?: string
  duplicate?: boolean
  metadata?: any
  filePath?: string
  thumbnailPath?: string
  previewPath?: string
}

export interface PhotoMetadata {
  filename: string
  fileSize: number
  mimeType: string
  width: number
  height: number
  takenAt?: Date
  exif?: any
  latitude?: number
  longitude?: number
  camera?: string
  lens?: string
  iso?: number
  aperture?: number
  shutterSpeed?: string
  focalLength?: number
}

export class PhotoImportPipeline {
  private static instance: PhotoImportPipeline

  static getInstance(): PhotoImportPipeline {
    if (!PhotoImportPipeline.instance) {
      PhotoImportPipeline.instance = new PhotoImportPipeline()
    }
    return PhotoImportPipeline.instance
  }

  /**
   * Import a single photo file
   */
  async importPhoto(
    file: File, 
    userId: string, 
    options: ImportOptions
  ): Promise<ImportResult> {
    try {
      // 1. Validate file
      const validation = this.validateFile(file)
      if (!validation.valid) {
        return { success: false, error: validation.error }
      }

      // 2. Generate file hash for deduplication
      const hash = await this.generateFileHash(file)
      
      // 3. Check for duplicates if enabled
      if (options.deduplicate) {
        const duplicate = await db.findPhotoByHash(hash, userId)
        if (duplicate) {
          return { 
            success: true, 
            duplicate: true, 
            photoId: duplicate.id,
            error: 'Photo already exists in library'
          }
        }
      }

      // 4. Store file and generate variants
      const storedFile = await fileStorage.storeFile(file, userId)

      // 5. Extract metadata
      let metadata: PhotoMetadata | null = null
      let exifData = null
      if (options.extractMetadata) {
        exifData = await exifExtractor.extractExif(file)
        if (exifData) {
          metadata = {
            filename: file.name,
            fileSize: file.size,
            mimeType: file.type,
            width: exifData.image?.width || 0,
            height: exifData.image?.height || 0,
            takenAt: exifData.dateTime,
            exif: exifData,
            latitude: exifData.gps?.latitude,
            longitude: exifData.gps?.longitude,
            camera: exifData.make && exifData.model ? `${exifData.make} ${exifData.model}` : undefined,
            lens: exifData.camera?.lens,
            iso: exifData.camera?.iso,
            aperture: exifData.camera?.aperture,
            shutterSpeed: exifData.camera?.shutterSpeed,
            focalLength: exifData.camera?.focalLength
          }
        }
      }

      // 6. Auto-tag if enabled
      let tags: string[] = []
      if (options.autoTag && exifData) {
        tags = exifExtractor.generateAutoTags(exifData)
      }

      // 7. Add manual tags
      if (options.tags) {
        tags = [...new Set([...tags, ...options.tags])]
      }

      // 8. Store in database
      const photo = await db.createPhoto({
        hash,
        filename: file.name,
        fileSize: file.size,
        mimeType: file.type,
        width: metadata?.width || 0,
        height: metadata?.height || 0,
        userId,
        takenAt: metadata?.takenAt,
        exif: exifData ? JSON.stringify(exifData) : undefined,
        latitude: metadata?.latitude,
        longitude: metadata?.longitude,
        filePath: storedFile.filePath,
        thumbnailPath: storedFile.thumbnailPath,
        previewPath: storedFile.previewPath
      })

      // 9. Add to album if specified
      if (options.albumId && photo.id) {
        await this.addToAlbum(photo.id, options.albumId)
      }

      // 10. Link to people if specified or auto-detected
      if (photo.id) {
        let personIds: string[] = []
        
        // Add manually selected people
        if (options.personIds) {
          personIds = [...options.personIds]
        }
        
        // Add auto-detected people
        if (options.autoDetectPeople) {
          const detectedPeople = await this.detectPeople(file)
          personIds = [...new Set([...personIds, ...detectedPeople])]
        }
        
        if (personIds.length > 0) {
          await this.linkToPeople(photo.id, personIds)
        }
      }

      // 11. Link to location if specified or auto-detected
      if (photo.id) {
        let locationId: string | null = null
        
        // Use manually selected location
        if (options.locationId) {
          locationId = options.locationId
        }
        // Or auto-detect from GPS if enabled
        else if (options.autoDetectLocation && metadata?.latitude && metadata?.longitude) {
          locationId = await this.detectLocation(metadata.latitude, metadata.longitude)
        }
        
        if (locationId) {
          await this.linkToLocation(photo.id, locationId)
        }
      }

      return {
        success: true,
        photoId: photo.id,
        metadata,
        filePath: storedFile.filePath,
        thumbnailPath: storedFile.thumbnailPath,
        previewPath: storedFile.previewPath
      }

    } catch (error) {
      console.error('Photo import error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Import failed'
      }
    }
  }

  /**
   * Import multiple photos
   */
  async importPhotos(
    files: File[], 
    userId: string, 
    options: ImportOptions
  ): Promise<ImportResult[]> {
    const results: ImportResult[] = []
    
    for (const file of files) {
      const result = await this.importPhoto(file, userId, options)
      results.push(result)
      
      // Add small delay to prevent overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    
    return results
  }

  /**
   * Validate uploaded file
   */
  private validateFile(file: File): { valid: boolean; error?: string } {
    // Check file type
    if (!file.type.startsWith('image/')) {
      return { valid: false, error: 'File must be an image' }
    }

    // Check file size (max 50MB)
    const maxSize = 50 * 1024 * 1024
    if (file.size > maxSize) {
      return { valid: false, error: 'File size must be less than 50MB' }
    }

    // Check file extension
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic', '.tiff', '.bmp']
    const extension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    if (!allowedExtensions.includes(extension)) {
      return { valid: false, error: 'Unsupported file format' }
    }

    return { valid: true }
  }

  /**
   * Generate file hash for deduplication
   */
  private async generateFileHash(file: File): Promise<string> {
    // Simple hash generation for demo purposes
    // In production, use crypto.subtle.digest for SHA-256
    const buffer = await file.arrayBuffer()
    const hash = Array.from(new Uint8Array(buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .substring(0, 32)
    
    return `hash-${hash}`
  }

  /**
   * Check for duplicate photos
   */
  private async checkDuplicate(hash: string, userId: string): Promise<any | null> {
    try {
      const photos = await db.findPhotosByUserId(userId, { limit: 1000, offset: 0 })
      return photos.find(photo => photo.hash === hash) || null
    } catch (error) {
      console.error('Duplicate check error:', error)
      return null
    }
  }

  /**
   * Extract metadata from photo file
   */
  private async extractMetadata(file: File): Promise<PhotoMetadata> {
    // In a real implementation, you would use libraries like:
    // - exifr for EXIF data
    // - sharp for image dimensions
    // - geotiff for geolocation data
    
    // For now, we'll simulate metadata extraction
    const metadata: PhotoMetadata = {
      filename: file.name,
      fileSize: file.size,
      mimeType: file.type,
      width: 4000, // Simulated dimensions
      height: 3000,
      takenAt: new Date(),
      exif: {
        Make: 'Simulated Camera',
        Model: 'Demo Model',
        DateTime: new Date().toISOString()
      }
    }

    // Simulate different camera types based on filename
    if (file.name.toLowerCase().includes('canon')) {
      metadata.camera = 'Canon EOS R5'
      metadata.lens = 'RF 24-70mm f/2.8L IS USM'
    } else if (file.name.toLowerCase().includes('sony')) {
      metadata.camera = 'Sony A7R IV'
      metadata.lens = 'FE 24-70mm f/2.8 GM'
    } else if (file.name.toLowerCase().includes('nikon')) {
      metadata.camera = 'Nikon Z9'
      metadata.lens = 'NIKKOR Z 24-70mm f/2.8 S'
    }

    // Simulate EXIF data
    metadata.iso = Math.floor(Math.random() * 800) + 100
    metadata.aperture = [2.8, 4, 5.6, 8, 11][Math.floor(Math.random() * 5)]
    metadata.shutterSpeed = ['1/60', '1/125', '1/250', '1/500', '1/1000'][Math.floor(Math.random() * 5)]
    metadata.focalLength = Math.floor(Math.random() * 50) + 24

    return metadata
  }

  /**
   * Generate thumbnail for photo
   */
  private async generateThumbnail(file: File): Promise<string> {
    // In a real implementation, you would:
    // 1. Create a canvas element
    // 2. Load the image
    // 3. Resize to thumbnail dimensions
    // 4. Convert to blob
    // 5. Upload to storage
    // 6. Return the URL
    
    // For now, return a placeholder
    return `/api/photos/thumbnail/${file.name}`
  }

  /**
   * Auto-tag photo using AI
   */
  private async autoTagPhoto(metadata: PhotoMetadata): Promise<string[]> {
    // In a real implementation, you would:
    // 1. Send image to AI service (OpenAI, local model, etc.)
    // 2. Get AI-generated tags
    // 3. Return relevant tags
    
    // For now, generate tags based on metadata
    const tags: string[] = []
    
    if (metadata.camera) {
      if (metadata.camera.toLowerCase().includes('canon')) tags.push('canon')
      if (metadata.camera.toLowerCase().includes('sony')) tags.push('sony')
      if (metadata.camera.toLowerCase().includes('nikon')) tags.push('nikon')
    }
    
    if (metadata.width > 4000 && metadata.height > 3000) {
      tags.push('high-resolution')
    }
    
    if (metadata.iso && metadata.iso > 400) {
      tags.push('low-light')
    }
    
    if (metadata.aperture && metadata.aperture <= 2.8) {
      tags.push('shallow-depth')
    }
    
    // Add generic tags based on filename
    const filename = metadata.filename.toLowerCase()
    if (filename.includes('nature') || filename.includes('landscape')) {
      tags.push('nature', 'landscape')
    }
    if (filename.includes('portrait') || filename.includes('people')) {
      tags.push('portrait', 'people')
    }
    if (filename.includes('city') || filename.includes('urban')) {
      tags.push('city', 'urban')
    }
    
    return tags
  }

  /**
   * Add photo to album
   */
  private async addToAlbum(photoId: string, albumId: string): Promise<void> {
    try {
      // In a real implementation, you would:
      // 1. Check if album exists
      // 2. Add photo to album_photos table
      // 3. Update album photo count
      
      console.log(`Adding photo ${photoId} to album ${albumId}`)
    } catch (error) {
      console.error('Error adding photo to album:', error)
    }
  }

  /**
   * Link photo to people
   */
  private async linkToPeople(photoId: string, personIds: string[]): Promise<void> {
    try {
      for (const personId of personIds) {
        // In a real implementation, you would:
        // 1. Check if person exists
        // 2. Add to photo_people junction table
        // 3. Update person photo count
        
        console.log(`Linking photo ${photoId} to person ${personId}`)
      }
    } catch (error) {
      console.error('Error linking photo to people:', error)
    }
  }

  /**
   * Link photo to location
   */
  private async linkToLocation(photoId: string, locationId: string): Promise<void> {
    try {
      // In a real implementation, you would:
      // 1. Check if location exists
      // 2. Add to photo_places junction table
      // 3. Update location photo count
      
      console.log(`Linking photo ${photoId} to location ${locationId}`)
    } catch (error) {
      console.error('Error linking photo to location:', error)
    }
  }

  /**
   * Auto-detect people in photo using AI
   */
  private async detectPeople(file: File): Promise<string[]> {
    try {
      // In a real implementation, you would:
      // 1. Use face detection AI (OpenCV, MediaPipe, etc.)
      // 2. Compare with existing people in database
      // 3. Return array of detected person IDs
      
      console.log('🔍 Auto-detecting people in photo...')
      return [] // Mock: no people detected
    } catch (error) {
      console.error('Error detecting people:', error)
      return []
    }
  }

  /**
   * Auto-detect location from GPS coordinates
   */
  private async detectLocation(latitude: number, longitude: number): Promise<string | null> {
    try {
      // In a real implementation, you would:
      // 1. Find nearest existing location in database
      // 2. Create new location if none nearby
      // 3. Return location ID
      
      console.log(`📍 Auto-detecting location from GPS: ${latitude}, ${longitude}`)
      return null // Mock: no location detected
    } catch (error) {
      console.error('Error detecting location:', error)
      return null
    }
  }

  /**
   * Get import progress for batch operations
   */
  getImportProgress(completed: number, total: number): number {
    return total > 0 ? Math.round((completed / total) * 100) : 0
  }

  /**
   * Clean up temporary files
   */
  async cleanupTempFiles(fileUrls: string[]): Promise<void> {
    for (const url of fileUrls) {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url)
      }
    }
  }
}

export const photoImport = PhotoImportPipeline.getInstance()

