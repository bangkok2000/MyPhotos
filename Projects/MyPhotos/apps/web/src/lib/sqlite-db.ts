import Database from 'better-sqlite3'
import path from 'path'
import { promises as fs } from 'fs'

export interface Photo {
  id: string
  hash: string
  filename: string
  takenAt: string
  importedAt: string
  fileSize: number
  mimeType: string
  width: number
  height: number
  exif: string
  latitude: number | null
  longitude: number | null
  rating: number
  flags: string
  userId: string
  filePath: string | null
  thumbnailPath: string | null
  previewPath: string | null
  createdAt: string
  updatedAt: string
}

export interface Album {
  id: string
  title: string
  description: string
  isPublic: number
  smartRules: string
  userId: string
  photoCount: number
  createdAt: string
  updatedAt: string
}

export interface Tag {
  id: string
  name: string
  color: string
  userId: string
  photoCount: number
  createdAt: string
}

export interface User {
  id: string
  username: string
  passwordHash: string
  isAdmin: number
  preferences: string
  createdAt: string
  updatedAt: string
}

export class SQLiteDatabase {
  private static instance: SQLiteDatabase
  private db: Database.Database | null = null
  private readonly dbPath: string

  constructor() {
    this.dbPath = path.join(process.cwd(), 'data', 'myphotos.db')
  }

  static getInstance(): SQLiteDatabase {
    if (!SQLiteDatabase.instance) {
      SQLiteDatabase.instance = new SQLiteDatabase()
    }
    return SQLiteDatabase.instance
  }

  async initialize(): Promise<void> {
    try {
      // Ensure data directory exists
      const dataDir = path.dirname(this.dbPath)
      await fs.mkdir(dataDir, { recursive: true })

      // Open database connection
      this.db = new Database(this.dbPath)
      
      // Enable foreign keys
      this.db.pragma('foreign_keys = ON')
      
      // Create tables
      await this.createTables()
      
      // Create default admin user if not exists
      await this.createDefaultUser()
      
      // Create photo linking tables
      await this.createPhotoLinkingTables()

      console.log('✅ SQLite database initialized successfully')
    } catch (error) {
      console.error('Failed to initialize SQLite database:', error)
      throw error
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')

    // Users table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        passwordHash TEXT NOT NULL,
        isAdmin INTEGER DEFAULT 0,
        preferences TEXT DEFAULT '{}',
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Photos table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS photos (
        id TEXT PRIMARY KEY,
        hash TEXT UNIQUE NOT NULL,
        filename TEXT NOT NULL,
        takenAt TEXT,
        importedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        fileSize INTEGER NOT NULL,
        mimeType TEXT NOT NULL,
        width INTEGER NOT NULL,
        height INTEGER NOT NULL,
        exif TEXT DEFAULT '{}',
        latitude REAL,
        longitude REAL,
        rating INTEGER DEFAULT 0,
        flags TEXT DEFAULT '{}',
        userId TEXT NOT NULL,
        filePath TEXT,
        thumbnailPath TEXT,
        previewPath TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE
      )
    `)

    // Albums table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS albums (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        isPublic INTEGER DEFAULT 0,
        smartRules TEXT DEFAULT '{}',
        userId TEXT NOT NULL,
        photoCount INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE
      )
    `)

    // Tags table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tags (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT DEFAULT '#3B82F6',
        userId TEXT NOT NULL,
        photoCount INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE,
        UNIQUE(name, userId)
      )
    `)

    // Photo-Album junction table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS photo_albums (
        photoId TEXT NOT NULL,
        albumId TEXT NOT NULL,
        addedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (photoId, albumId),
        FOREIGN KEY (photoId) REFERENCES photos (id) ON DELETE CASCADE,
        FOREIGN KEY (albumId) REFERENCES albums (id) ON DELETE CASCADE
      )
    `)

    // Photo-Tag junction table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS photo_tags (
        photoId TEXT NOT NULL,
        tagId TEXT NOT NULL,
        addedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (photoId, tagId),
        FOREIGN KEY (photoId) REFERENCES photos (id) ON DELETE CASCADE,
        FOREIGN KEY (tagId) REFERENCES tags (id) ON DELETE CASCADE
      )
    `)

    // Create indexes for better performance
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_photos_userId ON photos (userId);
      CREATE INDEX IF NOT EXISTS idx_photos_hash ON photos (hash);
      CREATE INDEX IF NOT EXISTS idx_photos_takenAt ON photos (takenAt);
      CREATE INDEX IF NOT EXISTS idx_albums_userId ON albums (userId);
      CREATE INDEX IF NOT EXISTS idx_tags_userId ON tags (userId);
      CREATE INDEX IF NOT EXISTS idx_photo_albums_photoId ON photo_albums (photoId);
      CREATE INDEX IF NOT EXISTS idx_photo_albums_albumId ON photo_albums (albumId);
      CREATE INDEX IF NOT EXISTS idx_photo_tags_photoId ON photo_tags (photoId);
      CREATE INDEX IF NOT EXISTS idx_photo_tags_tagId ON photo_tags (tagId);
    `)
  }

  private async createDefaultUser(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')

    const existingUser = this.db.prepare('SELECT id FROM users WHERE username = ?').get('admin')
    
    if (!existingUser) {
      const userId = `user-${Date.now()}`
      this.db.prepare(`
        INSERT INTO users (id, username, passwordHash, isAdmin, preferences)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        userId,
        'admin',
        '$2b$10$8KGG9jrncKUCiuNCo77khe3n/wcoDUDpJ80B2BqyAsgLJDJ7Pr/su', // 'admin123'
        1,
        '{}'
      )
      console.log('Default admin user created')
    }
  }

  // User operations
  findUserByUsername(username: string): User | null {
    if (!this.db) throw new Error('Database not initialized')
    
    return this.db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | null
  }

  createUser(userData: {
    username: string
    passwordHash: string
    isAdmin?: boolean
  }): User {
    if (!this.db) throw new Error('Database not initialized')

    const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const now = new Date().toISOString()

    const stmt = this.db.prepare(`
      INSERT INTO users (id, username, passwordHash, isAdmin, preferences, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    stmt.run(
      userId,
      userData.username,
      userData.passwordHash,
      userData.isAdmin ? 1 : 0,
      '{}',
      now,
      now
    )

    return this.findUserByUsername(userData.username)!
  }

  // Photo operations
  findPhotosByUserId(userId: string, options?: {
    limit?: number
    offset?: number
    tags?: string[]
    rating?: number
  }): Photo[] {
    if (!this.db) throw new Error('Database not initialized')

    let query = 'SELECT * FROM photos WHERE userId = ?'
    const params: any[] = [userId]

    if (options?.rating) {
      query += ' AND rating >= ?'
      params.push(options.rating)
    }

    query += ' ORDER BY createdAt DESC'

    if (options?.limit) {
      query += ' LIMIT ?'
      params.push(options.limit)
    }

    if (options?.offset) {
      query += ' OFFSET ?'
      params.push(options.offset)
    }

    return this.db.prepare(query).all(...params) as Photo[]
  }

  findPhotoByHash(hash: string, userId: string): Photo | null {
    if (!this.db) throw new Error('Database not initialized')
    
    return this.db.prepare('SELECT * FROM photos WHERE hash = ? AND userId = ?').get(hash, userId) as Photo | null
  }

  createPhoto(photoData: {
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
  }): Photo {
    if (!this.db) throw new Error('Database not initialized')

    const photoId = `photo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const now = new Date().toISOString()

    const stmt = this.db.prepare(`
      INSERT INTO photos (
        id, hash, filename, takenAt, importedAt, fileSize, mimeType, width, height,
        exif, latitude, longitude, rating, flags, userId, filePath, thumbnailPath,
        previewPath, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    stmt.run(
      photoId,
      photoData.hash,
      photoData.filename,
      photoData.takenAt?.toISOString() || now,
      now,
      photoData.fileSize,
      photoData.mimeType,
      photoData.width,
      photoData.height,
      photoData.exif || '{}',
      photoData.latitude || null,
      photoData.longitude || null,
      0, // rating
      '{}', // flags
      photoData.userId,
      photoData.filePath || null,
      photoData.thumbnailPath || null,
      photoData.previewPath || null,
      now,
      now
    )

    return this.db.prepare('SELECT * FROM photos WHERE id = ?').get(photoId) as Photo
  }

  // Album operations
  findAlbumsByUserId(userId: string): Album[] {
    if (!this.db) throw new Error('Database not initialized')
    
    return this.db.prepare('SELECT * FROM albums WHERE userId = ? ORDER BY createdAt DESC').all(userId) as Album[]
  }

  createAlbum(albumData: {
    title: string
    description?: string
    isPublic: boolean
    userId: string
  }): Album {
    if (!this.db) throw new Error('Database not initialized')

    const albumId = `album-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const now = new Date().toISOString()

    const stmt = this.db.prepare(`
      INSERT INTO albums (id, title, description, isPublic, smartRules, userId, photoCount, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    stmt.run(
      albumId,
      albumData.title,
      albumData.description || '',
      albumData.isPublic ? 1 : 0,
      '{}',
      albumData.userId,
      0,
      now,
      now
    )

    return this.db.prepare('SELECT * FROM albums WHERE id = ?').get(albumId) as Album
  }

  // Tag operations
  findTagsByUserId(userId: string): Tag[] {
    if (!this.db) throw new Error('Database not initialized')
    
    return this.db.prepare('SELECT * FROM tags WHERE userId = ? ORDER BY name').all(userId) as Tag[]
  }

  createTag(tagData: {
    name: string
    color?: string
    userId: string
  }): Tag {
    if (!this.db) throw new Error('Database not initialized')

    const tagId = `tag-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const now = new Date().toISOString()

    const stmt = this.db.prepare(`
      INSERT INTO tags (id, name, color, userId, photoCount, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    stmt.run(
      tagId,
      tagData.name,
      tagData.color || '#3B82F6',
      tagData.userId,
      0,
      now
    )

    return this.db.prepare('SELECT * FROM tags WHERE id = ?').get(tagId) as Tag
  }

  // Photo linking tables
  async createPhotoLinkingTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      // Junction table for photos and albums (many-to-many)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS photo_albums (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          photo_id TEXT NOT NULL,
          album_id TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(photo_id, album_id),
          FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
          FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE
        )
      `)

      // Junction table for photos and people (many-to-many)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS photo_people (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          photo_id TEXT NOT NULL,
          person_id TEXT NOT NULL,
          confidence REAL DEFAULT 1.0,
          face_bbox TEXT, -- JSON string of face bounding box
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(photo_id, person_id),
          FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
          FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE
        )
      `)

      // Junction table for photos and places (many-to-one)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS photo_places (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          photo_id TEXT NOT NULL,
          place_id TEXT NOT NULL,
          gps_accuracy REAL, -- GPS accuracy in meters
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(photo_id),
          FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
          FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
        )
      `)

      console.log('✅ Photo linking tables created successfully')
    } catch (error) {
      console.error('Error creating photo linking tables:', error)
      throw error
    }
  }

  // Photo linking methods
  async linkPhotoToAlbum(photoId: string, albumId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      this.db.prepare(`
        INSERT OR IGNORE INTO photo_albums (photo_id, album_id)
        VALUES (?, ?)
      `).run(photoId, albumId)
      
      // Update album photo count
      this.db.prepare(`
        UPDATE albums 
        SET photo_count = (
          SELECT COUNT(*) FROM photo_albums WHERE album_id = ?
        ),
        updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(albumId, albumId)
      
      console.log(`✅ Photo ${photoId} linked to album ${albumId}`)
    } catch (error) {
      console.error('Error linking photo to album:', error)
      throw error
    }
  }

  async linkPhotoToPerson(photoId: string, personId: string, confidence: number = 1.0, faceBbox?: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      this.db.prepare(`
        INSERT OR IGNORE INTO photo_people (photo_id, person_id, confidence, face_bbox)
        VALUES (?, ?, ?, ?)
      `).run(photoId, personId, confidence, faceBbox)
      
      // Update person photo count
      this.db.prepare(`
        UPDATE people 
        SET photo_count = (
          SELECT COUNT(*) FROM photo_people WHERE person_id = ?
        ),
        updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(personId, personId)
      
      console.log(`✅ Photo ${photoId} linked to person ${personId}`)
    } catch (error) {
      console.error('Error linking photo to person:', error)
      throw error
    }
  }

  async linkPhotoToPlace(photoId: string, placeId: string, gpsAccuracy?: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      this.db.prepare(`
        INSERT OR REPLACE INTO photo_places (photo_id, place_id, gps_accuracy)
        VALUES (?, ?, ?)
      `).run(photoId, placeId, gpsAccuracy)
      
      // Update place photo count
      this.db.prepare(`
        UPDATE places 
        SET photo_count = (
          SELECT COUNT(*) FROM photo_places WHERE place_id = ?
        ),
        updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(placeId, placeId)
      
      console.log(`✅ Photo ${photoId} linked to place ${placeId}`)
    } catch (error) {
      console.error('Error linking photo to place:', error)
      throw error
    }
  }

  async getPhotosByPerson(personId: string, limit: number = 50, offset: number = 0): Promise<any[]> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      const photos = this.db.prepare(`
        SELECT p.*, pp.confidence, pp.face_bbox
        FROM photos p
        INNER JOIN photo_people pp ON p.id = pp.photo_id
        WHERE pp.person_id = ?
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `).all(personId, limit, offset)
      
      return photos
    } catch (error) {
      console.error('Error getting photos by person:', error)
      throw error
    }
  }

  async getPhotosByPlace(placeId: string, limit: number = 50, offset: number = 0): Promise<any[]> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      const photos = this.db.prepare(`
        SELECT p.*, pp.gps_accuracy
        FROM photos p
        INNER JOIN photo_places pp ON p.id = pp.photo_id
        WHERE pp.place_id = ?
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `).all(placeId, limit, offset)
      
      return photos
    } catch (error) {
      console.error('Error getting photos by place:', error)
      throw error
    }
  }

  async getPhotosByAlbum(albumId: string, limit: number = 50, offset: number = 0): Promise<any[]> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      const photos = this.db.prepare(`
        SELECT p.*
        FROM photos p
        INNER JOIN photo_albums pa ON p.id = pa.photo_id
        WHERE pa.album_id = ?
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `).all(albumId, limit, offset)
      
      return photos
    } catch (error) {
      console.error('Error getting photos by album:', error)
      throw error
    }
  }

  async getPhotoRelationships(photoId: string): Promise<{
    albums: string[],
    people: Array<{ id: string, confidence: number }>,
    place: string | null
  }> {
    if (!this.db) throw new Error('Database not initialized')
    try {
      const albums = this.db.prepare('SELECT album_id FROM photo_albums WHERE photo_id = ?').all(photoId) as Array<{ album_id: string }>
      const people = this.db.prepare('SELECT person_id, confidence FROM photo_people WHERE photo_id = ?').all(photoId) as Array<{ person_id: string, confidence: number }>
      const place = this.db.prepare('SELECT place_id FROM photo_places WHERE photo_id = ?').get(photoId) as { place_id: string } | undefined
      
      return {
        albums: albums.map(row => row.album_id),
        people: people.map(row => ({ id: row.person_id, confidence: row.confidence })),
        place: place?.place_id || null
      }
    } catch (error) {
      console.error('Error getting photo relationships:', error)
      throw error
    }
  }

  close(): void {
    if (this.db) {
      this.db.close()
      this.db = null
    }
  }
}

export const sqliteDb = SQLiteDatabase.getInstance()

