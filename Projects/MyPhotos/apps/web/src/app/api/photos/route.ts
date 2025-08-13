import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../lib/auth'
import { photoService } from '../../../lib/photo-service'
import { db } from '../../../lib/database'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const rating = searchParams.get('rating') ? parseInt(searchParams.get('rating')!) : undefined
    const tags = searchParams.get('tags')?.split(',').filter(Boolean) || []
    const sortBy = searchParams.get('sortBy') as 'date' | 'rating' | 'filename' || 'date'
    const sortOrder = searchParams.get('sortOrder') as 'asc' | 'desc' || 'desc'
    const camera = searchParams.get('camera') || undefined
    const hasGPS = searchParams.get('hasGPS') ? searchParams.get('hasGPS') === 'true' : undefined

    // Build filters
    const filters: any = {}
    if (rating) filters.rating = rating
    if (tags.length > 0) filters.tags = tags
    if (camera) filters.camera = camera
    if (hasGPS !== undefined) filters.hasGPS = hasGPS

    // Date range filter
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    if (startDate && endDate) {
      filters.dateRange = {
        start: new Date(startDate),
        end: new Date(endDate)
      }
    }

    const photos = await photoService.getPhotos(session.user.id, {
      limit,
      offset,
      filters: Object.keys(filters).length > 0 ? filters : undefined,
      sortBy,
      sortOrder
    })

    return NextResponse.json({
      photos,
      pagination: {
        limit,
        offset,
        total: photos.length
      }
    })
  } catch (error) {
    console.error('Photos API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch photos' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { hash, filename, fileSize, mimeType, width, height, userId, takenAt, exif, latitude, longitude } = body

    if (!hash || !filename || !fileSize || !mimeType || !width || !height || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Create photo in database
    const photo = await db.createPhoto({
      hash,
      filename,
      fileSize,
      mimeType,
      width,
      height,
      userId,
      takenAt: takenAt ? new Date(takenAt) : undefined,
      exif: exif ? JSON.stringify(exif) : undefined,
      latitude,
      longitude
    })

    return NextResponse.json(photo, { status: 201 })
  } catch (error) {
    console.error('Error creating photo:', error)
    return NextResponse.json(
      { error: 'Failed to create photo' },
      { status: 500 }
    )
  }
}
