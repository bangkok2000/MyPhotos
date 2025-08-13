import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../lib/auth'
import { db } from '../../../lib/database'

interface Person {
  id: string
  name: string
  photoCount: number
  lastSeen: string
  confidence: number
  isConfirmed: boolean
  thumbnailUrl?: string
  createdAt: string
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // In a real implementation, this would use face detection/recognition
    // For now, we'll return mock data based on photos with people tags
    const photos = await db.findPhotosByUserId(session.user.id)
    
    // Mock people data - in a real app, this would come from face detection
    const mockPeople: Person[] = [
      {
        id: 'person-1',
        name: 'John Doe',
        photoCount: Math.floor(photos.length * 0.3),
        lastSeen: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        confidence: 0.95,
        isConfirmed: true,
        thumbnailUrl: undefined,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'person-2',
        name: 'Jane Smith',
        photoCount: Math.floor(photos.length * 0.25),
        lastSeen: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        confidence: 0.88,
        isConfirmed: true,
        thumbnailUrl: undefined,
        createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'person-3',
        name: 'Unknown Person',
        photoCount: Math.floor(photos.length * 0.15),
        lastSeen: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        confidence: 0.72,
        isConfirmed: false,
        thumbnailUrl: undefined,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]

    return NextResponse.json({
      people: mockPeople,
      total: mockPeople.length,
      confirmed: mockPeople.filter(p => p.isConfirmed).length,
      unconfirmed: mockPeople.filter(p => !p.isConfirmed).length
    })

  } catch (error) {
    console.error('People API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch people data' },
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
    const { personId, name, isConfirmed } = body

    if (!personId) {
      return NextResponse.json(
        { error: 'Person ID is required' },
        { status: 400 }
      )
    }

    // In a real implementation, this would update the person in the database
    console.log('Updating person:', { personId, name, isConfirmed })

    return NextResponse.json({
      message: 'Person updated successfully',
      personId,
      name,
      isConfirmed
    })

  } catch (error) {
    console.error('People update error:', error)
    return NextResponse.json(
      { error: 'Failed to update person' },
      { status: 500 }
    )
  }
}
