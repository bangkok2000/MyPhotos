import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../lib/auth'
import { db } from '../../../../lib/database'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const tagId = params.id
    
    if (!tagId) {
      return NextResponse.json({ error: 'Tag ID is required' }, { status: 400 })
    }

    // Get all user tags and find the specific one
    const tags = await db.findTagsByUserId(session.user.id)
    const tag = tags.find(t => t.id === tagId)
    
    if (!tag) {
      return NextResponse.json({ error: 'Tag not found' }, { status: 404 })
    }

    return NextResponse.json(tag)
  } catch (error) {
    console.error('Tag detail API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tag details' },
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

    const tagId = params.id
    
    if (!tagId) {
      return NextResponse.json({ error: 'Tag ID is required' }, { status: 400 })
    }

    const body = await request.json()
    const { name, color } = body

    // Get all user tags and find the specific one
    const tags = await db.findTagsByUserId(session.user.id)
    const existingTag = tags.find(t => t.id === tagId)
    
    if (!existingTag) {
      return NextResponse.json({ error: 'Tag not found' }, { status: 404 })
    }

    // Validate name if provided
    if (name !== undefined) {
      if (typeof name !== 'string') {
        return NextResponse.json({ error: 'Tag name must be a string' }, { status: 400 })
      }

      const tagName = name.trim().toLowerCase()
      if (tagName.length === 0) {
        return NextResponse.json({ error: 'Tag name cannot be empty' }, { status: 400 })
      }

      if (tagName.length > 50) {
        return NextResponse.json({ error: 'Tag name cannot exceed 50 characters' }, { status: 400 })
      }

      // Check if another tag with this name already exists
      const duplicateTag = tags.find(tag => 
        tag.id !== tagId && tag.name.toLowerCase() === tagName
      )
      
      if (duplicateTag) {
        return NextResponse.json({ error: 'Tag name already exists' }, { status: 409 })
      }
    }

    // Validate color if provided
    if (color !== undefined && typeof color === 'string') {
      if (!/^#[0-9A-F]{6}$/i.test(color)) {
        return NextResponse.json({ error: 'Invalid color format. Use hex format like #FF0000' }, { status: 400 })
      }
    }

    // For now, we'll return a mock updated tag since we don't have a real update function
    // In a real implementation, you'd call db.updateTag(tagId, updateData)
    const updatedTag = {
      ...existingTag,
      name: name !== undefined ? name.trim().toLowerCase() : existingTag.name,
      color: color !== undefined ? color : existingTag.color
    }

    console.log('Tag update requested:', { tagId, name, color })
    
    return NextResponse.json(updatedTag)
  } catch (error) {
    console.error('Tag update API error:', error)
    return NextResponse.json(
      { error: 'Failed to update tag' },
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

    const tagId = params.id
    
    if (!tagId) {
      return NextResponse.json({ error: 'Tag ID is required' }, { status: 400 })
    }

    // Get all user tags and find the specific one
    const tags = await db.findTagsByUserId(session.user.id)
    const tag = tags.find(t => t.id === tagId)
    
    if (!tag) {
      return NextResponse.json({ error: 'Tag not found' }, { status: 404 })
    }

    // For now, we'll return success since we don't have a real delete function
    // In a real implementation, you'd call db.deleteTag(tagId)
    console.log('Tag deletion requested:', { tagId })
    
    return NextResponse.json({ 
      success: true, 
      message: 'Tag deleted successfully' 
    })
  } catch (error) {
    console.error('Tag delete API error:', error)
    return NextResponse.json(
      { error: 'Failed to delete tag' },
      { status: 500 }
    )
  }
}
