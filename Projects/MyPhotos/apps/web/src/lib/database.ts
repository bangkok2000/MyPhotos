// Database integration with SQLite and fallback to mock data
import { sqliteDb } from './sqlite-db'

// Initialize database on module load
let dbInitialized = false
let useMockData = false

const initializeDatabase = async () => {
  if (!dbInitialized) {
    try {
      await sqliteDb.initialize()
      dbInitialized = true
      console.log('✅ SQLite database initialized successfully')
    } catch (error) {
      console.warn('⚠️ SQLite initialization failed, falling back to mock data:', error instanceof Error ? error.message : error)
      useMockData = true
      dbInitialized = true
    }
  }
}

// Mock data
const mockUsers = [
  {
    id: 'admin-1',
    username: 'admin',
    passwordHash: process.env.ADMIN_PASSWORD_HASH || '', // Set via environment variable
    isAdmin: 1,
    role: 'admin',
    preferences: '{}',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  }
]

// Empty photos array for clean production state
const mockPhotos: any[] = []

// Empty albums array for clean production state
const mockAlbums: any[] = []

// Empty tags array for clean production state
const mockTags: any[] = []

// Empty people array for clean production state
const mockPeople: any[] = []

// Empty places array for clean production state
const mockPlaces: any[] = []

// Database helper functions
export const db = {
  // User operations
  async findUserByUsername(username: string) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        const user = mockUsers.find(u => u.username === username)
        
        if (user) {
          // Get user's photos, albums, and tags
          const photos = mockPhotos.filter(p => p.userId === user.id)
          const albums = mockAlbums.filter(a => a.userId === user.id)
          const tags = mockTags.filter(t => t.userId === user.id)
          
          return { ...user, photos, albums, tags }
        }
        
        return null
      } else {
        // Use SQLite
        const user = sqliteDb.findUserByUsername(username)
        
        if (user) {
          // Get user's photos, albums, and tags
          const photos = sqliteDb.findPhotosByUserId(user.id)
          const albums = sqliteDb.findAlbumsByUserId(user.id)
          const tags = sqliteDb.findTagsByUserId(user.id)
          
          return { ...user, photos, albums, tags }
        }
        
        return null
      }
    } catch (error) {
      console.error('Database error finding user:', error)
      return null
    }
  },

  async createUser(userData: {
    username: string
    passwordHash: string
    isAdmin?: boolean
  }) {
    try {
      await initializeDatabase()
      return sqliteDb.createUser(userData)
    } catch (error) {
      console.error('Database error creating user:', error)
      throw error
    }
  },

  // Photo operations
  async findPhotosByUserId(userId: string, options?: {
    limit?: number
    offset?: number
    tags?: string[]
    rating?: number
  }) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        let photos = mockPhotos.filter(p => p.userId === userId)
        
        if (options?.tags?.length) {
          photos = photos.filter(p => 
            p.tags.some(tag => options.tags!.includes(tag.name))
          )
        }
        
        if (options?.rating) {
          photos = photos.filter(p => (p.rating || 0) >= options.rating!)
        }
        
        // Sort by creation date
        photos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        
        if (options?.limit) {
          photos = photos.slice(0, options.limit)
        }
        
        if (options?.offset) {
          photos = photos.slice(options.offset)
        }
        
        return photos
      } else {
        // Use SQLite
        return sqliteDb.findPhotosByUserId(userId, options)
      }
    } catch (error) {
      console.error('Database error finding photos:', error)
      return []
    }
  },

  async createPhoto(photoData: {
    hash: string
    filename: string
    fileSize: number
    mimeType: string
    width: number
    height: number
    userId: string
    takenAt?: Date
    exif?: string
    latitude?: number
    longitude?: number
    filePath?: string
    thumbnailPath?: string
    previewPath?: string
  }) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        const newPhoto = {
          id: `photo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          hash: photoData.hash,
          filename: photoData.filename,
          fileSize: photoData.fileSize,
          mimeType: photoData.mimeType,
          width: photoData.width,
          height: photoData.height,
          userId: photoData.userId,
          takenAt: photoData.takenAt?.toISOString() || new Date().toISOString(),
          exif: photoData.exif || '{}',
          latitude: photoData.latitude || null,
          longitude: photoData.longitude || null,
          filePath: photoData.filePath || null,
          thumbnailPath: photoData.thumbnailPath || null,
          previewPath: photoData.previewPath || null,
          flags: '{}',
          rating: 0,
          tags: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          importedAt: new Date().toISOString()
        }
        
        mockPhotos.push(newPhoto)
        return newPhoto
      } else {
        // Use SQLite
        return sqliteDb.createPhoto(photoData)
      }
    } catch (error) {
      console.error('Database error creating photo:', error)
      throw error
    }
  },

  async findPhotoByHash(hash: string, userId: string) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        return mockPhotos.find(p => p.hash === hash && p.userId === userId) || null
      } else {
        // Use SQLite
        return sqliteDb.findPhotoByHash(hash, userId)
      }
    } catch (error) {
      console.error('Database error finding photo by hash:', error)
      return null
    }
  },

  // Album operations
  async findAlbumsByUserId(userId: string) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        return mockAlbums.filter(a => a.userId === userId)
      } else {
        // Use SQLite
        return sqliteDb.findAlbumsByUserId(userId)
      }
    } catch (error) {
      console.error('Database error finding albums:', error)
      return []
    }
  },

  async createAlbum(albumData: {
    title: string
    description?: string
    isPublic: boolean
    userId: string
  }) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        const newAlbum = {
          id: `album-${Date.now()}`,
          title: albumData.title,
          description: albumData.description || '',
          isPublic: albumData.isPublic ? 1 : 0,
          userId: albumData.userId,
          smartRules: '{}',
          photoCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
        
        mockAlbums.push(newAlbum)
        return newAlbum
      } else {
        // Use SQLite
        return sqliteDb.createAlbum(albumData)
      }
    } catch (error) {
      console.error('Database error creating album:', error)
      throw error
    }
  },

  // Tag operations
  async findTagsByUserId(userId: string) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        return mockTags.filter(t => t.userId === userId)
      } else {
        // Use SQLite
        return sqliteDb.findTagsByUserId(userId)
      }
    } catch (error) {
      console.error('Database error finding tags:', error)
      return []
    }
  },

  async createTag(tagData: {
    name: string
    color?: string
    userId: string
  }) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // Use mock data
        const newTag = {
          id: `tag-${Date.now()}`,
          name: tagData.name,
          color: tagData.color || '#6B7280',
          userId: tagData.userId,
          photoCount: 0,
          createdAt: new Date().toISOString()
        }
        
        mockTags.push(newTag)
        return newTag
      } else {
        // Use SQLite
        return sqliteDb.createTag(tagData)
      }
    } catch (error) {
      console.error('Database error creating tag:', error)
      throw error
    }
  },

  // Search operations
  async searchPhotos(query: string, userId: string, options?: {
    limit?: number
    tags?: string[]
    rating?: number
  }) {
    try {
      let photos = mockPhotos.filter(p => p.userId === userId)
      
      if (query) {
        photos = photos.filter(p => 
          p.filename.toLowerCase().includes(query.toLowerCase()) ||
          p.tags.some(tag => tag.name.toLowerCase().includes(query.toLowerCase()))
        )
      }
      
      if (options?.tags?.length) {
        photos = photos.filter(p => 
          p.tags.some(tag => options.tags!.includes(tag.name))
        )
      }
      
      if (options?.rating) {
        photos = photos.filter(p => (p.rating || 0) >= options.rating!)
      }
      
      // Sort by creation date
      photos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      
      if (options?.limit) {
        photos = photos.slice(0, options.limit)
      }
      
      return photos
    } catch (error) {
      console.error('Database error searching photos:', error)
      return []
    }
  },

  // Get dashboard stats
  async getDashboardStats(userId: string) {
    try {
      const photos = mockPhotos.filter(p => p.userId === userId)
      const albums = mockAlbums.filter(a => a.userId === userId)
      const tags = mockTags.filter(t => t.userId === userId)
      
      const totalSize = photos.reduce((sum, p) => sum + p.fileSize, 0)
      
      return {
        totalPhotos: photos.length,
        totalAlbums: albums.length,
        totalTags: tags.length,
        storageUsed: formatBytes(totalSize),
        storageTotal: '100 GB'
      }
    } catch (error) {
      console.error('Database error getting stats:', error)
      return {
        totalPhotos: 0,
        totalAlbums: 0,
        totalTags: 0,
        storageUsed: '0 B',
        storageTotal: '100 GB'
      }
    }
  },

  // Photo relationship methods
  async linkPhotoToAlbum(photoId: string, albumId: string) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // In mock mode, we don't maintain actual relationships
        console.log(`Linked photo ${photoId} to album ${albumId}`)
        return true
      } else {
        // Use SQLite
        return sqliteDb.linkPhotoToAlbum(photoId, albumId)
      }
    } catch (error) {
      console.error('Database error linking photo to album:', error)
      return false
    }
  },

  async linkPhotoToPerson(photoId: string, personId: string) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // In mock mode, we don't maintain actual relationships
        console.log(`Linked photo ${photoId} to person ${personId}`)
        return true
      } else {
        // Use SQLite
        return sqliteDb.linkPhotoToPerson(photoId, personId)
      }
    } catch (error) {
      console.error('Database error linking photo to person:', error)
      return false
    }
  },

  async linkPhotoToPlace(photoId: string, placeId: string) {
    try {
      await initializeDatabase()
      
      if (useMockData) {
        // In mock mode, we don't maintain actual relationships
        console.log(`Linked photo ${photoId} to place ${placeId}`)
        return true
      } else {
        // Use SQLite
        return sqliteDb.linkPhotoToPlace(photoId, placeId)
      }
    } catch (error) {
      console.error('Database error linking photo to place:', error)
      return false
    }
  }
}

// Utility function to format bytes
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

export default db
