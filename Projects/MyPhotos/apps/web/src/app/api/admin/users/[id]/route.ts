import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../../lib/auth'

// Mock user data (same as in users route)
const mockUsers = [
  {
    id: '1',
    username: 'admin',
    email: 'admin@myphotos.com',
    role: 'admin' as const,
    status: 'active' as const,
    lastLogin: new Date().toISOString(),
    storageUsed: 1024 * 1024 * 1024 * 2.5,
    photosCount: 1250,
    createdAt: new Date('2024-01-01').toISOString()
  },
  {
    id: '2',
    username: 'john_doe',
    email: 'john@example.com',
    role: 'user' as const,
    status: 'active' as const,
    lastLogin: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    storageUsed: 1024 * 1024 * 1024 * 1.2,
    photosCount: 450,
    createdAt: new Date('2024-02-15').toISOString()
  },
  {
    id: '3',
    username: 'jane_smith',
    email: 'jane@example.com',
    role: 'moderator' as const,
    status: 'active' as const,
    lastLogin: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    storageUsed: 1024 * 1024 * 1024 * 0.8,
    photosCount: 320,
    createdAt: new Date('2024-03-10').toISOString()
  },
  {
    id: '4',
    username: 'bob_wilson',
    email: 'bob@example.com',
    role: 'user' as const,
    status: 'suspended' as const,
    lastLogin: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    storageUsed: 1024 * 1024 * 1024 * 0.5,
    photosCount: 180,
    createdAt: new Date('2024-04-05').toISOString()
  },
  {
    id: '5',
    username: 'alice_brown',
    email: 'alice@example.com',
    role: 'user' as const,
    status: 'pending' as const,
    lastLogin: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    storageUsed: 0,
    photosCount: 0,
    createdAt: new Date('2024-05-20').toISOString()
  }
]

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    // Check if user is authenticated and has admin role
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = mockUsers.find(u => u.id === params.id)
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    // Check if user is authenticated and has admin role
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, role, status } = body

    const userIndex = mockUsers.findIndex(u => u.id === params.id)
    
    if (userIndex === -1) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const user = mockUsers[userIndex]

    // Handle different actions
    switch (action) {
      case 'suspend':
        user.status = 'suspended'
        break
      case 'activate':
        user.status = 'active'
        break
      case 'delete':
        mockUsers.splice(userIndex, 1)
        return NextResponse.json({ message: 'User deleted successfully' })
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    // Update role if provided
    if (role) {
      user.role = role as 'admin' | 'user' | 'moderator'
    }

    // Update status if provided
    if (status) {
      user.status = status as 'active' | 'suspended' | 'pending'
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    // Check if user is authenticated and has admin role
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userIndex = mockUsers.findIndex(u => u.id === params.id)
    
    if (userIndex === -1) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Prevent deleting the main admin user
    if (mockUsers[userIndex].username === 'admin') {
      return NextResponse.json({ error: 'Cannot delete main admin user' }, { status: 400 })
    }

    mockUsers.splice(userIndex, 1)

    return NextResponse.json({ message: 'User deleted successfully' })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
