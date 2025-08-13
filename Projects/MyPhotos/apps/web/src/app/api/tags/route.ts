import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../lib/auth'
import { db } from '../../../lib/database'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const limit = parseInt(searchParams.get('limit') || '100')

    let tags = await db.findTagsByUserId(session.user.id)

    // Filter by search term if provided
    if (search) {
      tags = tags.filter(tag => 
        tag.name.toLowerCase().includes(search.toLowerCase())
      )
    }

    // Limit results
    if (limit > 0) {
      tags = tags.slice(0, limit)
    }

    // Sort by photo count (most used first) then alphabetically
    tags.sort((a, b) => {
      if (a.photoCount !== b.photoCount) {
        return b.photoCount - a.photoCount
      }
      return a.name.localeCompare(b.name)
    })

    return NextResponse.json({
      tags,
      total: tags.length
    })
  } catch (error) {
    console.error('Tags API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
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
    const { name, color } = body

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Tag name is required' }, { status: 400 })
    }

    // Validate tag name
    const tagName = name.trim().toLowerCase()
    if (tagName.length === 0) {
      return NextResponse.json({ error: 'Tag name cannot be empty' }, { status: 400 })
    }

    if (tagName.length > 50) {
      return NextResponse.json({ error: 'Tag name cannot exceed 50 characters' }, { status: 400 })
    }

    // Check if tag already exists for this user
    const existingTags = await db.findTagsByUserId(session.user.id)
    const existingTag = existingTags.find(tag => tag.name.toLowerCase() === tagName)
    
    if (existingTag) {
      return NextResponse.json({ error: 'Tag already exists' }, { status: 409 })
    }

    // Validate color if provided
    let tagColor = '#6B7280' // Default gray
    if (color && typeof color === 'string') {
      // Simple hex color validation
      if (/^#[0-9A-F]{6}$/i.test(color)) {
        tagColor = color
      }
    }

    const newTag = await db.createTag({
      name: tagName,
      color: tagColor,
      userId: session.user.id
    })

    return NextResponse.json(newTag, { status: 201 })
  } catch (error) {
    console.error('Tag creation API error:', error)
    return NextResponse.json(
      { error: 'Failed to create tag' },
      { status: 500 }
    )
  }
}
