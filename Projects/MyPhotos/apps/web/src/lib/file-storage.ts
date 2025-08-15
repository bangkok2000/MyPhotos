import { promises as fs } from 'fs'
import path from 'path'
import crypto from 'crypto'
import sharp from 'sharp'

export interface StoredFile {
  filePath: string
  thumbnailPath: string
  previewPath: string
  hash: string
  size: number
}

export interface ThumbnailOptions {
  width?: number
  height?: number
  quality?: number
}

export class FileStorageManager {
  private static instance: FileStorageManager
  private readonly storageRoot: string
  private readonly thumbnailsDir: string
  private readonly previewsDir: string

  constructor() {
    this.storageRoot = path.join(process.cwd(), 'data', 'storage')
    this.thumbnailsDir = path.join(this.storageRoot, 'thumbnails')
    this.previewsDir = path.join(this.storageRoot, 'previews')
  }

  static getInstance(): FileStorageManager {
    if (!FileStorageManager.instance) {
      FileStorageManager.instance = new FileStorageManager()
    }
    return FileStorageManager.instance
  }

  /**
   * Initialize storage directories
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.storageRoot, { recursive: true })
      await fs.mkdir(this.thumbnailsDir, { recursive: true })
      await fs.mkdir(this.previewsDir, { recursive: true })
      
      // Create year/month subdirectories for organization
      const now = new Date()
      const year = now.getFullYear().toString()
      const month = (now.getMonth() + 1).toString().padStart(2, '0')
      
      await fs.mkdir(path.join(this.storageRoot, year, month), { recursive: true })
      await fs.mkdir(path.join(this.thumbnailsDir, year, month), { recursive: true })
      await fs.mkdir(path.join(this.previewsDir, year, month), { recursive: true })
    } catch (error) {
      console.error('Failed to initialize storage directories:', error)
      throw error
    }
  }

  /**
   * Store a file and generate variants
   */
  async storeFile(file: File, userId: string): Promise<StoredFile> {
    await this.initialize()

    // Generate file hash
    const buffer = Buffer.from(await file.arrayBuffer())
    const hash = crypto.createHash('sha256').update(buffer).digest('hex')

    // Create file paths with date organization
    const now = new Date()
    const year = now.getFullYear().toString()
    const month = (now.getMonth() + 1).toString().padStart(2, '0')
    const extension = path.extname(file.name).toLowerCase()
    const filename = `${hash}${extension}`

    const filePath = path.join(this.storageRoot, year, month, filename)
    const thumbnailPath = path.join(this.thumbnailsDir, year, month, `${hash}_thumb.webp`)
    const previewPath = path.join(this.previewsDir, year, month, `${hash}_preview.webp`)

    try {
      // Store original file
      await fs.writeFile(filePath, buffer)

      // Generate thumbnail (300x300)
      await sharp(buffer)
        .resize(300, 300, { 
          fit: 'cover',
          position: 'center'
        })
        .webp({ quality: 85 })
        .toFile(thumbnailPath)

      // Generate preview (1200x1200)
      await sharp(buffer)
        .resize(1200, 1200, { 
          fit: 'inside',
          withoutEnlargement: true
        })
        .webp({ quality: 90 })
        .toFile(previewPath)

      return {
        filePath: path.relative(process.cwd(), filePath),
        thumbnailPath: path.relative(process.cwd(), thumbnailPath),
        previewPath: path.relative(process.cwd(), previewPath),
        hash,
        size: buffer.length
      }
    } catch (error) {
      console.error('Failed to store file:', error)
      // Clean up any partial files
      try {
        await fs.unlink(filePath).catch(() => {})
        await fs.unlink(thumbnailPath).catch(() => {})
        await fs.unlink(previewPath).catch(() => {})
      } catch {}
      throw error
    }
  }

  /**
   * Save file buffer to storage (alias for storeFile for compatibility)
   */
  async saveFile(buffer: Buffer, filename: string, userId: string): Promise<string> {
    try {
      // Create a mock File object from buffer for compatibility
      const file = new File([buffer.buffer as ArrayBuffer], filename, { type: 'application/octet-stream' })
      const result = await this.storeFile(file, userId)
      return result.filePath
    } catch (error) {
      console.error('Failed to save file:', error)
      throw error
    }
  }

  /**
   * Generate thumbnails for an image
   */
  async generateThumbnails(buffer: Buffer, filename: string, userId: string): Promise<{ thumbnail: string; preview: string }> {
    try {
      const now = new Date()
      const year = now.getFullYear().toString()
      const month = (now.getMonth() + 1).toString().padStart(2, '0')
      const userDir = path.join(this.thumbnailsDir, userId, year, month)
      const previewDir = path.join(this.previewsDir, userId, year, month)

      await fs.mkdir(userDir, { recursive: true })
      await fs.mkdir(previewDir, { recursive: true })

      const ext = path.extname(filename)
      const baseName = path.basename(filename, ext)

      // Generate thumbnail (150x150)
      const thumbnailName = `${baseName}_thumb.webp`
      const thumbnailPath = path.join(userDir, thumbnailName)
      await sharp(buffer)
        .resize(150, 150, { fit: 'cover', position: 'center' })
        .webp({ quality: 80 })
        .toFile(thumbnailPath)

      // Generate preview (800x600)
      const previewName = `${baseName}_preview.webp`
      const previewPath = path.join(previewDir, previewName)
      await sharp(buffer)
        .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 90 })
        .toFile(previewPath)

      return {
        thumbnail: path.relative(process.cwd(), thumbnailPath),
        preview: path.relative(process.cwd(), previewPath)
      }
    } catch (error) {
      console.error('Failed to generate thumbnails:', error)
      throw error
    }
  }

  /**
   * Get file as buffer
   */
  async getFile(filePath: string): Promise<Buffer> {
    try {
      const fullPath = path.resolve(process.cwd(), filePath)
      return await fs.readFile(fullPath)
    } catch (error) {
      console.error('Failed to read file:', error)
      throw error
    }
  }

  /**
   * Check if file exists
   */
  async fileExists(filePath: string): Promise<boolean> {
    try {
      const fullPath = path.resolve(process.cwd(), filePath)
      await fs.access(fullPath)
      return true
    } catch {
      return false
    }
  }

  /**
   * Delete file and its variants
   */
  async deleteFile(filePath: string, thumbnailPath?: string, previewPath?: string): Promise<void> {
    try {
      const fullPath = path.resolve(process.cwd(), filePath)
      await fs.unlink(fullPath)

      if (thumbnailPath) {
        const fullThumbnailPath = path.resolve(process.cwd(), thumbnailPath)
        await fs.unlink(fullThumbnailPath).catch(() => {})
      }

      if (previewPath) {
        const fullPreviewPath = path.resolve(process.cwd(), previewPath)
        await fs.unlink(fullPreviewPath).catch(() => {})
      }
    } catch (error) {
      console.error('Failed to delete file:', error)
      throw error
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<{
    totalFiles: number
    totalSize: number
    thumbnailsSize: number
    previewsSize: number
  }> {
    try {
      const stats = {
        totalFiles: 0,
        totalSize: 0,
        thumbnailsSize: 0,
        previewsSize: 0
      }

      // Count files in storage directory
      const countFiles = async (dir: string, sizeKey: keyof typeof stats) => {
        try {
          const entries = await fs.readdir(dir, { withFileTypes: true })
          for (const entry of entries) {
            const fullPath = path.join(dir, entry.name)
            if (entry.isDirectory()) {
              await countFiles(fullPath, sizeKey)
            } else {
              const stat = await fs.stat(fullPath)
              stats.totalFiles++
              stats[sizeKey] += stat.size
            }
          }
        } catch (error) {
          // Directory might not exist yet
        }
      }

      await countFiles(this.storageRoot, 'totalSize')
      await countFiles(this.thumbnailsDir, 'thumbnailsSize')
      await countFiles(this.previewsDir, 'previewsSize')

      return stats
    } catch (error) {
      console.error('Failed to get storage stats:', error)
      return {
        totalFiles: 0,
        totalSize: 0,
        thumbnailsSize: 0,
        previewsSize: 0
      }
    }
  }
}

export const fileStorage = FileStorageManager.getInstance()

