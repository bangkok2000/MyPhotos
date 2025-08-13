import { NextRequest, NextResponse } from 'next/server'
import { db } from '../../../lib/database'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Get albums from database
    const albums = await db.findAlbumsByUserId(userId)

    return NextResponse.json(albums)
  } catch (error) {
    console.error('Error fetching albums:', error)
    return NextResponse.json(
      { error: 'Failed to fetch albums' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, description, isPublic, userId } = body

    if (!title || !userId) {
      return NextResponse.json(
        { error: 'Title and user ID are required' },
        { status: 400 }
      )
    }

    // Create album in database
    const album = await db.createAlbum({
      title,
      description,
      isPublic: Boolean(isPublic),
      userId
    })

    return NextResponse.json(album, { status: 201 })
  } catch (error) {
    console.error('Error creating album:', error)
    return NextResponse.json(
      { error: 'Failed to create album' },
      { status: 500 }
    )
  }
}
