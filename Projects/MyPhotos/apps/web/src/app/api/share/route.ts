import { NextRequest, NextResponse } from 'next/server'

// GET /api/share - Get all share links for the authenticated user
export async function GET(request: NextRequest) {
  try {
    // Mock data for now - in production this would fetch from database
    const shareLinks = [
      {
        id: '1',
        title: 'Family Vacation Photos',
        description: 'Photos from our summer trip to Hawaii',
        url: 'https://myphotos.app/share/family-vacation-2024',
        accessLevel: 'restricted',
        permissions: {
          view: true,
          download: false,
          comment: true,
          share: false
        },
        expiresAt: '2024-12-31',
        createdAt: '2024-08-01',
        views: 45,
        isActive: true
      }
    ]

    return NextResponse.json({ shareLinks })
  } catch (error) {
    console.error('Error fetching share links:', error)
    return NextResponse.json(
      { error: 'Failed to fetch share links' },
      { status: 500 }
    )
  }
}

// POST /api/share - Create a new share link
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Mock creation - in production this would save to database
    const newShareLink = {
      id: Date.now().toString(),
      ...body,
      createdAt: new Date().toISOString(),
      views: 0,
      isActive: true
    }

    return NextResponse.json({ shareLink: newShareLink }, { status: 201 })
  } catch (error) {
    console.error('Error creating share link:', error)
    return NextResponse.json(
      { error: 'Failed to create share link' },
      { status: 500 }
    )
  }
}

