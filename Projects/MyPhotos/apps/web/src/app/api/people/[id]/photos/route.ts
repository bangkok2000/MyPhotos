import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../../lib/auth'
import { db } from '../../../../../lib/database'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const personId = params.id

    // In a real implementation, this would query photos that contain this person
    // For now, we'll return mock data
    const mockPhotos = [
      {
        id: `photo-${personId}-1`,
        filename: `person-${personId}-1.jpg`,
        takenAt: '2024-01-15T10:30:00Z',
        fileSize: 2048576,
        width: 4000,
        height: 3000,
        rating: 5,
        tags: [{ name: 'portrait' }, { name: 'person' }],
        thumbnailUrl: null,
        previewUrl: null,
        originalUrl: null
      },
      {
        id: `photo-${personId}-2`,
        filename: `person-${personId}-2.jpg`,
        takenAt: '2024-01-20T14:15:00Z',
        fileSize: 1843200,
        width: 4000,
        height: 3000,
        rating: 4,
        tags: [{ name: 'portrait' }, { name: 'person' }],
        thumbnailUrl: null,
        previewUrl: null,
        originalUrl: null
      },
      {
        id: `photo-${personId}-3`,
        filename: `person-${personId}-3.jpg`,
        takenAt: '2024-01-25T16:45:00Z',
        fileSize: 3145728,
        width: 4000,
        height: 3000,
        rating: 5,
        tags: [{ name: 'portrait' }, { name: 'person' }],
        thumbnailUrl: null,
        previewUrl: null,
        originalUrl: null
      }
    ]

    return NextResponse.json({
      photos: mockPhotos,
      total: mockPhotos.length,
      personId: personId
    })

  } catch (error) {
    console.error('People photos API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch person photos' },
      { status: 500 }
    )
  }
}
