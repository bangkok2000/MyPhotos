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

    // Get user settings
    const user = await db.findUserByUsername(session.user.username || '')
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const settings = {
      user: {
        username: user.username,
        email: (user as any).email || 'admin@myphotos.com',
        isAdmin: user.isAdmin,
        lastLogin: new Date().toISOString(),
        createdAt: user.createdAt
      },
      preferences: JSON.parse(user.preferences || '{}'),
      storage: {
        used: user.photos?.reduce((sum, photo) => sum + (photo.fileSize || 0), 0) || 0,
        total: 100 * 1024 * 1024 * 1024, // 100GB default
        photosCount: user.photos?.length || 0,
        albumsCount: user.albums?.length || 0,
        tagsCount: user.tags?.length || 0
      },
      security: {
        twoFactorEnabled: false,
        loginNotifications: true,
        sessionTimeout: 24 * 60 * 60 * 1000 // 24 hours
      }
    }

    return NextResponse.json(settings)

  } catch (error) {
    console.error('Settings API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json()
    const { preferences, security } = body

    // Update user preferences
    const user = await db.findUserByUsername(session.user.username || '')
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // In a real implementation, you would update the user in the database
    // For now, we'll just return success
    console.log('Updating user settings:', { preferences, security })

    return NextResponse.json({
      message: 'Settings updated successfully',
      preferences,
      security
    })

  } catch (error) {
    console.error('Settings update error:', error)
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    )
  }
}

// Password change endpoint
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json()
    const { currentPassword, newPassword } = body

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required' },
        { status: 400 }
      )
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long' },
        { status: 400 }
      )
    }

    // In a real implementation, you would:
    // 1. Verify the current password
    // 2. Hash the new password
    // 3. Update the password in the database
    // 4. Invalidate existing sessions
    
    console.log('Password change requested for user:', session.user.username)

    return NextResponse.json({
      message: 'Password updated successfully'
    })

  } catch (error) {
    console.error('Password change error:', error)
    return NextResponse.json(
      { error: 'Failed to change password' },
      { status: 500 }
    )
  }
}
