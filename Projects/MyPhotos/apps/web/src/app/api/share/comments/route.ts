import { NextRequest, NextResponse } from 'next/server'

// GET /api/share/comments - Get comments for a share link
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const shareLinkId = searchParams.get('shareLinkId')
    const photoId = searchParams.get('photoId')

    if (!shareLinkId) {
      return NextResponse.json(
        { error: 'Share link ID is required' },
        { status: 400 }
      )
    }

    // Mock data for now - in production this would fetch from database
    const comments = [
      {
        id: '1',
        photoId: photoId || 'photo1',
        shareLinkId,
        userId: 'user1',
        userName: 'Sarah Johnson',
        content: 'Beautiful sunset! Where was this taken?',
        createdAt: '2024-08-10T14:30:00Z',
        isEdited: false
      },
      {
        id: '2',
        photoId: photoId || 'photo1',
        shareLinkId,
        userId: 'user2',
        userName: 'Mike Chen',
        content: 'Thanks for sharing these amazing photos!',
        createdAt: '2024-08-10T15:45:00Z',
        isEdited: false
      }
    ]

    return NextResponse.json({ comments })
  } catch (error) {
    console.error('Error fetching comments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch comments' },
      { status: 500 }
    )
  }
}

// POST /api/share/comments - Create a new comment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { photoId, shareLinkId, content, userName } = body

    if (!photoId || !shareLinkId || !content) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Mock creation - in production this would save to database
    const newComment = {
      id: Date.now().toString(),
      photoId,
      shareLinkId,
      userId: 'anonymous',
      userName: userName || 'Anonymous',
      content,
      createdAt: new Date().toISOString(),
      isEdited: false
    }

    return NextResponse.json({ comment: newComment }, { status: 201 })
  } catch (error) {
    console.error('Error creating comment:', error)
    return NextResponse.json(
      { error: 'Failed to create comment' },
      { status: 500 }
    )
  }
}

