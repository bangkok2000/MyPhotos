import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../lib/auth'
import { photoService } from '../../../../lib/photo-service'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const photoId = params.id
    
    if (!photoId) {
      return NextResponse.json({ error: 'Photo ID is required' }, { status: 400 })
    }

    const photo = await photoService.getPhoto(photoId, session.user.id)
    
    if (!photo) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 })
    }

    return NextResponse.json(photo)
  } catch (error) {
    console.error('Photo detail API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch photo details' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const photoId = params.id
    
    if (!photoId) {
      return NextResponse.json({ error: 'Photo ID is required' }, { status: 400 })
    }

    const body = await request.json()
    const { rating, tags, description, title, isPrivate } = body

    // Validate input
    if (rating !== undefined && (rating < 0 || rating > 5)) {
      return NextResponse.json({ error: 'Rating must be between 0 and 5' }, { status: 400 })
    }

    if (tags !== undefined && !Array.isArray(tags)) {
      return NextResponse.json({ error: 'Tags must be an array' }, { status: 400 })
    }

    const updateData: any = {}
    if (rating !== undefined) updateData.rating = rating
    if (tags !== undefined) updateData.tags = tags
    if (description !== undefined) updateData.description = description
    if (title !== undefined) updateData.title = title
    if (isPrivate !== undefined) updateData.isPrivate = isPrivate

    const updatedPhoto = await photoService.updatePhoto(photoId, session.user.id, updateData)
    
    if (!updatedPhoto) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 })
    }

    return NextResponse.json(updatedPhoto)
  } catch (error) {
    console.error('Photo update API error:', error)
    return NextResponse.json(
      { error: 'Failed to update photo' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const photoId = params.id
    
    if (!photoId) {
      return NextResponse.json({ error: 'Photo ID is required' }, { status: 400 })
    }

    const result = await photoService.deletePhoto(photoId, session.user.id)
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Photo delete API error:', error)
    return NextResponse.json(
      { error: 'Failed to delete photo' },
      { status: 500 }
    )
  }
}
