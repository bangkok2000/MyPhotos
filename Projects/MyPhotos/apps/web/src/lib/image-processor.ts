import { logger } from './logger'

export interface ImageMetadata {
  width: number
  height: number
  format: string
  size: number
  exif?: {
    camera?: string
    lens?: string
    aperture?: string
    shutterSpeed?: string
    iso?: number
    focalLength?: number
    dateTime?: string
    gps?: {
      latitude: number
      longitude: number
      altitude?: number
    }
  }
}

export interface ProcessingResult {
  original: string
  variants: {
    thumbnail: string
    preview: string
    optimized: string
    webp?: string
  }
  metadata: ImageMetadata
  processingTime: number
}

export interface ProcessingOptions {
  generateThumbnails?: boolean
  optimizeForWeb?: boolean
  convertToWebP?: boolean
  maxWidth?: number
  maxHeight?: number
  quality?: number
  preserveMetadata?: boolean
}

/**
 * Advanced Image Processing Pipeline
 * Handles image resizing, optimization, format conversion, and metadata extraction
 */
export class ImageProcessor {
  private static instance: ImageProcessor
  private processingQueue: Map<string, Promise<ProcessingResult>> = new Map()

  static getInstance(): ImageProcessor {
    if (!ImageProcessor.instance) {
      ImageProcessor.instance = new ImageProcessor()
    }
    return ImageProcessor.instance
  }

  /**
   * Process a single image with advanced options
   */
  async processImage(
    imageBuffer: Buffer,
    filename: string,
    options: ProcessingOptions = {}
  ): Promise<ProcessingResult> {
    const startTime = Date.now()
    const imageId = `${filename}-${Date.now()}`

    // Check if already processing
    if (this.processingQueue.has(imageId)) {
      return this.processingQueue.get(imageId)!
    }

    const processingPromise = this.processImageInternal(imageBuffer, filename, options)
    this.processingQueue.set(imageId, processingPromise)

    try {
      const result = await processingPromise
      this.processingQueue.delete(imageId)
      return result
    } catch (error) {
      this.processingQueue.delete(imageId)
      throw error
    }
  }

  /**
   * Internal image processing implementation
   */
  private async processImageInternal(
    imageBuffer: Buffer,
    filename: string,
    options: ProcessingOptions = {}
  ): Promise<ProcessingResult> {
    const startTime = Date.now()
    
    try {
      // Extract metadata
      const metadata = await this.extractMetadata(imageBuffer, filename)
      
      // Generate variants
      const variants = await this.generateVariants(imageBuffer, metadata, options)
      
      const processingTime = Date.now() - startTime
      
      logger.info('Image processing completed', {
        filename,
        processingTime,
        variants: Object.keys(variants),
        metadata: {
          width: metadata.width,
          height: metadata.height,
          format: metadata.format,
          size: metadata.size
        }
      })

      return {
        original: filename,
        variants,
        metadata,
        processingTime
      }
    } catch (error) {
      logger.error('Image processing failed', {
        filename,
        error: error as Error
      })
      throw error
    }
  }

  /**
   * Extract comprehensive image metadata
   */
  private async extractMetadata(imageBuffer: Buffer, filename: string): Promise<ImageMetadata> {
    // Simulate metadata extraction (in production, use sharp or exifr)
    const size = imageBuffer.length
    const format = filename.split('.').pop()?.toLowerCase() || 'unknown'
    
    // Mock dimensions and EXIF data for development
    const metadata: ImageMetadata = {
      width: 4000,
      height: 3000,
      format,
      size,
      exif: {
        camera: 'Canon EOS R5',
        lens: 'RF 24-70mm f/2.8L IS USM',
        aperture: 'f/2.8',
        shutterSpeed: '1/125s',
        iso: 100,
        focalLength: 50,
        dateTime: new Date().toISOString(),
        gps: {
          latitude: 37.7749,
          longitude: -122.4194,
          altitude: 10
        }
      }
    }

    return metadata
  }

  /**
   * Generate multiple image variants
   */
  private async generateVariants(
    imageBuffer: Buffer,
    metadata: ImageMetadata,
    options: ProcessingOptions
  ): Promise<ProcessingResult['variants']> {
    const variants: ProcessingResult['variants'] = {
      thumbnail: '',
      preview: '',
      optimized: ''
    }

    if (options.generateThumbnails) {
      variants.thumbnail = await this.generateThumbnail(imageBuffer, 300, 300)
      variants.preview = await this.generatePreview(imageBuffer, 1200, 800)
    }

    if (options.optimizeForWeb) {
      variants.optimized = await this.optimizeForWeb(imageBuffer, options)
    }

    if (options.convertToWebP) {
      variants.webp = await this.convertToWebP(imageBuffer, options)
    }

    return variants
  }

  /**
   * Generate thumbnail image
   */
  private async generateThumbnail(imageBuffer: Buffer, width: number, height: number): Promise<string> {
    // Simulate thumbnail generation (in production, use sharp)
    const thumbnailId = `thumb-${Date.now()}-${width}x${height}`
    logger.info('Generated thumbnail', { thumbnailId, dimensions: `${width}x${height}` })
    return thumbnailId
  }

  /**
   * Generate preview image
   */
  private async generatePreview(imageBuffer: Buffer, width: number, height: number): Promise<string> {
    // Simulate preview generation
    const previewId = `preview-${Date.now()}-${width}x${height}`
    logger.info('Generated preview', { previewId, dimensions: `${width}x${height}` })
    return previewId
  }

  /**
   * Optimize image for web
   */
  private async optimizeForWeb(imageBuffer: Buffer, options: ProcessingOptions): Promise<string> {
    // Simulate web optimization
    const optimizedId = `optimized-${Date.now()}`
    logger.info('Optimized image for web', { optimizedId, quality: options.quality || 85 })
    return optimizedId
  }

  /**
   * Convert image to WebP format
   */
  private async convertToWebP(imageBuffer: Buffer, options: ProcessingOptions): Promise<string> {
    // Simulate WebP conversion
    const webpId = `webp-${Date.now()}`
    logger.info('Converted to WebP', { webpId, quality: options.quality || 85 })
    return webpId
  }

  /**
   * Batch process multiple images
   */
  async processImages(
    images: Array<{ buffer: Buffer; filename: string }>,
    options: ProcessingOptions = {}
  ): Promise<ProcessingResult[]> {
    const results: ProcessingResult[] = []
    
    for (const image of images) {
      try {
        const result = await this.processImage(image.buffer, image.filename, options)
        results.push(result)
      } catch (error) {
        logger.error('Failed to process image in batch', {
          filename: image.filename,
          error: error as Error
        })
        // Continue with other images
      }
    }

    return results
  }

  /**
   * Get processing queue status
   */
  getQueueStatus(): { processing: number; total: number } {
    return {
      processing: this.processingQueue.size,
      total: this.processingQueue.size
    }
  }

  /**
   * Clear processing queue
   */
  clearQueue(): void {
    this.processingQueue.clear()
    logger.info('Image processing queue cleared')
  }
}

export const imageProcessor = ImageProcessor.getInstance()
