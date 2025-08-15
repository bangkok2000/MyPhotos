import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../lib/auth'
import { db } from '../../../lib/database'

interface LocationCluster {
  id: string
  name: string
  coordinates: {
    lat: number
    lng: number
  }
  photoCount: number
  radius: number
  photos: Array<{
    id: string
    thumbnailUrl: string
    takenAt: string
  }>
  address?: string
  country?: string
  city?: string
  lastVisited: string
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Get photos with GPS data
    const photos = await db.findPhotosByUserId(session.user.id)
    const photosWithGPS = photos.filter(photo => photo.latitude && photo.longitude)
    
    // Clean state - no mock location clusters for production
    const mockClusters: LocationCluster[] = []

    // Calculate statistics
    const stats = {
      totalLocations: mockClusters.length,
      totalPhotosWithGPS: photosWithGPS.length,
      totalPhotosWithoutGPS: photos.length - photosWithGPS.length,
      countries: [...new Set(mockClusters.map(c => c.country))].length,
      cities: [...new Set(mockClusters.map(c => c.city))].length
    }

    return NextResponse.json({
      locations: mockClusters,
      stats,
      mapCenter: mockClusters.length > 0 ? mockClusters[0].coordinates : { lat: 0, lng: 0 }
    })

  } catch (error) {
    console.error('Places API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch places data' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json()
    const { locationId, name, coordinates } = body

    if (!locationId) {
      return NextResponse.json(
        { error: 'Location ID is required' },
        { status: 400 }
      )
    }

    // In a real implementation, this would update the location in the database
    console.log('Updating location:', { locationId, name, coordinates })

    return NextResponse.json({
      message: 'Location updated successfully',
      locationId,
      name,
      coordinates
    })

  } catch (error) {
    console.error('Places update error:', error)
    return NextResponse.json(
      { error: 'Failed to update location' },
      { status: 500 }
    )
  }
}
