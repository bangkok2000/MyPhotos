import exifr from 'exifr'

export interface ExifData {
  make?: string
  model?: string
  dateTime?: Date
  gps?: {
    latitude: number
    longitude: number
    altitude?: number
  }
  camera?: {
    iso?: number
    aperture?: number
    shutterSpeed?: string
    focalLength?: number
    lens?: string
  }
  image?: {
    width: number
    height: number
    orientation?: number
    colorSpace?: string
  }
  software?: string
  copyright?: string
  artist?: string
  description?: string
  keywords?: string[]
}

export class ExifExtractor {
  private static instance: ExifExtractor

  static getInstance(): ExifExtractor {
    if (!ExifExtractor.instance) {
      ExifExtractor.instance = new ExifExtractor()
    }
    return ExifExtractor.instance
  }

  /**
   * Extract EXIF data from image file
   */
  async extractExif(file: File): Promise<ExifData | null> {
    try {
      const buffer = await file.arrayBuffer()
      
      // Use exifr to extract comprehensive EXIF data
      const exifData = await exifr.parse(buffer, {
        gps: true,
        tiff: true,
        exif: true,
        iptc: true,
        icc: false, // Skip color profiles for performance
        jfif: false,
        ihdr: true,
        pick: [
          // Basic camera info
          'Make', 'Model', 'Software', 'DateTime', 'DateTimeOriginal',
          
          // Camera settings
          'ISO', 'FNumber', 'ExposureTime', 'FocalLength', 'LensModel',
          
          // Image properties
          'ImageWidth', 'ImageHeight', 'Orientation', 'ColorSpace',
          
          // GPS data
          'GPSLatitude', 'GPSLongitude', 'GPSAltitude',
          
          // Metadata
          'Artist', 'Copyright', 'ImageDescription', 'Keywords'
        ]
      })

      if (!exifData) {
        return null
      }

      // Process and normalize the EXIF data
      const result: ExifData = {}

      // Basic camera info
      if (exifData.Make) result.make = exifData.Make
      if (exifData.Model) result.model = exifData.Model
      if (exifData.Software) result.software = exifData.Software

      // Date/time
      if (exifData.DateTimeOriginal) {
        result.dateTime = new Date(exifData.DateTimeOriginal)
      } else if (exifData.DateTime) {
        result.dateTime = new Date(exifData.DateTime)
      }

      // GPS data
      if (exifData.GPSLatitude && exifData.GPSLongitude) {
        result.gps = {
          latitude: exifData.GPSLatitude,
          longitude: exifData.GPSLongitude
        }
        if (exifData.GPSAltitude) {
          result.gps.altitude = exifData.GPSAltitude
        }
      }

      // Camera settings
      if (exifData.ISO || exifData.FNumber || exifData.ExposureTime || 
          exifData.FocalLength || exifData.LensModel) {
        result.camera = {}
        
        if (exifData.ISO) result.camera.iso = exifData.ISO
        if (exifData.FNumber) result.camera.aperture = exifData.FNumber
        if (exifData.ExposureTime) {
          result.camera.shutterSpeed = this.formatShutterSpeed(exifData.ExposureTime)
        }
        if (exifData.FocalLength) result.camera.focalLength = exifData.FocalLength
        if (exifData.LensModel) result.camera.lens = exifData.LensModel
      }

      // Image properties
      if (exifData.ImageWidth || exifData.ImageHeight) {
        result.image = {
          width: exifData.ImageWidth || 0,
          height: exifData.ImageHeight || 0
        }
        
        if (exifData.Orientation) result.image.orientation = exifData.Orientation
        if (exifData.ColorSpace) result.image.colorSpace = exifData.ColorSpace
      }

      // Metadata
      if (exifData.Artist) result.artist = exifData.Artist
      if (exifData.Copyright) result.copyright = exifData.Copyright
      if (exifData.ImageDescription) result.description = exifData.ImageDescription
      if (exifData.Keywords) {
        result.keywords = Array.isArray(exifData.Keywords) 
          ? exifData.Keywords 
          : [exifData.Keywords]
      }

      return result

    } catch (error) {
      console.error('EXIF extraction failed:', error)
      return null
    }
  }

  /**
   * Extract metadata from buffer (alias for extractExif for compatibility)
   */
  async extractMetadata(buffer: Buffer): Promise<ExifData | null> {
    try {
      // Create a mock File object from buffer for compatibility
      const file = new File([buffer.buffer as ArrayBuffer], 'temp.jpg', { type: 'image/jpeg' })
      return await this.extractExif(file)
    } catch (error) {
      console.error('Failed to extract metadata:', error)
      return null
    }
  }

  /**
   * Extract basic image dimensions without full EXIF parsing
   */
  async extractDimensions(file: File): Promise<{ width: number; height: number } | null> {
    try {
      const buffer = await file.arrayBuffer()
      
      // Quick dimension extraction
      const dimensions = await exifr.parse(buffer, {
        pick: ['ImageWidth', 'ImageHeight'],
        tiff: true,
        exif: false,
        gps: false,
        iptc: false
      })

      if (dimensions?.ImageWidth && dimensions?.ImageHeight) {
        return {
          width: dimensions.ImageWidth,
          height: dimensions.ImageHeight
        }
      }

      // Fallback: try to get dimensions from image data
      return await this.getDimensionsFromImageData(buffer)

    } catch (error) {
      console.error('Dimension extraction failed:', error)
      return null
    }
  }

  /**
   * Get image dimensions from raw image data
   */
  private async getDimensionsFromImageData(buffer: ArrayBuffer): Promise<{ width: number; height: number } | null> {
    try {
      // Create a temporary image element to get dimensions
      const blob = new Blob([buffer])
      const url = URL.createObjectURL(blob)
      
      return new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          URL.revokeObjectURL(url)
          resolve({
            width: img.naturalWidth,
            height: img.naturalHeight
          })
        }
        img.onerror = () => {
          URL.revokeObjectURL(url)
          resolve(null)
        }
        img.src = url
      })
    } catch (error) {
      console.error('Failed to get dimensions from image data:', error)
      return null
    }
  }

  /**
   * Format shutter speed for display
   */
  private formatShutterSpeed(exposureTime: number): string {
    if (exposureTime >= 1) {
      return `${exposureTime}s`
    } else {
      const fraction = Math.round(1 / exposureTime)
      return `1/${fraction}s`
    }
  }

  /**
   * Generate auto-tags from EXIF data
   */
  generateAutoTags(exifData: ExifData): string[] {
    const tags: string[] = []

    // Camera brand tags
    if (exifData.make) {
      tags.push(exifData.make.toLowerCase())
    }

    // Camera model tags
    if (exifData.model) {
      tags.push(exifData.model.toLowerCase().replace(/\s+/g, '-'))
    }

    // Lens tags
    if (exifData.camera?.lens) {
      tags.push('lens-' + exifData.camera.lens.toLowerCase().replace(/\s+/g, '-'))
    }

    // ISO tags
    if (exifData.camera?.iso) {
      if (exifData.camera.iso >= 1600) {
        tags.push('high-iso')
      } else if (exifData.camera.iso <= 200) {
        tags.push('low-iso')
      }
    }

    // Aperture tags
    if (exifData.camera?.aperture) {
      if (exifData.camera.aperture <= 2.8) {
        tags.push('wide-aperture')
      } else if (exifData.camera.aperture >= 8) {
        tags.push('narrow-aperture')
      }
    }

    // Orientation tags
    if (exifData.image?.orientation) {
      if (exifData.image.width > exifData.image.height) {
        tags.push('landscape')
      } else if (exifData.image.height > exifData.image.width) {
        tags.push('portrait')
      } else {
        tags.push('square')
      }
    }

    // GPS tags
    if (exifData.gps) {
      tags.push('geotagged')
    }

    // Keyword tags from EXIF
    if (exifData.keywords) {
      tags.push(...exifData.keywords.map(k => k.toLowerCase()))
    }

    return [...new Set(tags)] // Remove duplicates
  }
}

export const exifExtractor = ExifExtractor.getInstance()
