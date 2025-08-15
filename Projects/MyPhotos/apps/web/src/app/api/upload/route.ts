import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../lib/auth'
import { PhotoImportPipeline } from '../../../lib/photo-import'
import { fileStorage } from '../../../lib/file-storage'
import { exifExtractor } from '../../../lib/exif-extractor'
import { db } from '../../../lib/database'

interface UploadResult {
  success: boolean;
  filename: string;
  photoId?: string;
  filePath?: string;
  thumbnailPath?: string;
  previewPath?: string;
  error?: string;
  metadata?: any;
  duplicate?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const albumId = formData.get('albumId') as string
    const personIds = formData.getAll('personIds') as string[]
    const locationId = formData.get('locationId') as string
    const autoDetectPeople = formData.get('autoDetectPeople') === 'true'
    const autoDetectLocation = formData.get('autoDetectLocation') === 'true'
    const generateThumbnails = formData.get('generateThumbnails') === 'true'
    const extractMetadata = formData.get('extractMetadata') === 'true'

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const results: UploadResult[] = []

    for (const file of files) {
      try {
        // Process the file
        const result = await processUploadedFile(file, session.user.id, {
          albumId,
          personIds,
          locationId,
          autoDetectPeople,
          autoDetectLocation,
          generateThumbnails,
          extractMetadata
        })
        
        results.push(result)
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error)
        results.push({
          success: false,
          filename: file.name,
          error: error instanceof Error ? error.message : 'Processing failed'
        })
      }
    }

    return NextResponse.json({
      success: true,
      results,
      totalFiles: files.length,
      successfulUploads: results.filter(r => r.success).length
    })

  } catch (error) {
    console.error('Upload API error:', error)
    return NextResponse.json(
      { error: 'Upload failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

async function processUploadedFile(
  file: File, 
  userId: string, 
  options: {
    albumId?: string
    personIds?: string[]
    locationId?: string
    autoDetectPeople: boolean
    autoDetectLocation: boolean
    generateThumbnails: boolean
    extractMetadata: boolean
  }
): Promise<UploadResult> {
  try {
    // 1. Save file to storage
    const buffer = Buffer.from(await file.arrayBuffer())
    const filename = `${Date.now()}-${file.name}`
    const filePath = await fileStorage.saveFile(buffer, filename, userId)

    // 2. Extract metadata if enabled
    let metadata: any = {}
    if (options.extractMetadata) {
      metadata = await exifExtractor.extractMetadata(buffer)
    }

    // 3. Generate thumbnails if enabled
    let thumbnailPath: string | null = null
    let previewPath: string | null = null
    if (options.generateThumbnails) {
      const thumbnails = await fileStorage.generateThumbnails(buffer, filename, userId)
      thumbnailPath = thumbnails.thumbnail
      previewPath = thumbnails.preview
    }

    // 4. Create photo record in database
    const photo = await db.createPhoto({
      hash: generateFileHash(buffer),
      filename: file.name,
      fileSize: file.size,
      mimeType: file.type,
      width: metadata.width || 0,
      height: metadata.height || 0,
      userId,
      takenAt: metadata.takenAt,
      exif: metadata.exif ? JSON.stringify(metadata.exif) : undefined,
      latitude: metadata.latitude || undefined,
      longitude: metadata.longitude || undefined,
      filePath,
      thumbnailPath: thumbnailPath || undefined,
      previewPath: previewPath || undefined
    })

    if (!photo.id) {
      throw new Error('Failed to create photo record')
    }

    // 5. Link photo to album if specified
    if (options.albumId) {
      await db.linkPhotoToAlbum(photo.id, options.albumId)
    }

    // 6. Link photo to people if specified
    if (options.personIds && options.personIds.length > 0) {
      for (const personId of options.personIds) {
        await db.linkPhotoToPerson(photo.id, personId)
      }
    }

    // 7. Link photo to location if specified
    if (options.locationId) {
      await db.linkPhotoToPlace(photo.id, options.locationId)
    }

    // 8. Auto-detect people if enabled
    if (options.autoDetectPeople) {
      // In a real implementation, this would use AI face detection
      console.log('🔍 Auto-detecting people in photo...')
      // Mock: no people detected for now
    }

    // 9. Auto-detect location if enabled and GPS data available
    if (options.autoDetectLocation && metadata.latitude && metadata.longitude) {
      // In a real implementation, this would find or create nearby locations
      console.log(`📍 Auto-detecting location from GPS: ${metadata.latitude}, ${metadata.longitude}`)
      // Mock: no location detected for now
    }

    return {
      success: true,
      filename: file.name,
      photoId: photo.id,
      filePath,
      thumbnailPath: thumbnailPath || undefined,
      previewPath: previewPath || undefined,
      metadata
    }

  } catch (error) {
    console.error('Error processing uploaded file:', error)
    throw error
  }
}

function generateFileHash(buffer: Buffer): string {
  // Simple hash generation for demo purposes
  // In production, use crypto.subtle.digest for SHA-256
  const hash = Array.from(buffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .substring(0, 32)
  
  return `hash-${hash}`
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
