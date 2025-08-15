import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../lib/auth'

// Mock user data for demonstration
const mockUsers = [
  {
    id: '1',
    username: 'admin',
    email: 'admin@myphotos.com',
    role: 'admin' as const,
    status: 'active' as const,
    lastLogin: new Date().toISOString(),
    storageUsed: 1024 * 1024 * 1024 * 2.5, // 2.5 GB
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
    storageUsed: 1024 * 1024 * 1024 * 1.2, // 1.2 GB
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
    storageUsed: 1024 * 1024 * 1024 * 0.8, // 0.8 GB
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
    storageUsed: 1024 * 1024 * 1024 * 0.5, // 0.5 GB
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

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    // Check if user is authenticated and has admin role
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Return mock user data
    return NextResponse.json(mockUsers)
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    // Check if user is authenticated and has admin role
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { username, email, role, password } = body

    // Validate required fields
    if (!username || !email || !role || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Create new user (mock implementation)
    const newUser = {
      id: Date.now().toString(),
      username,
      email,
      role: role as 'admin' | 'user' | 'moderator',
      status: 'pending' as const,
      lastLogin: new Date().toISOString(),
      storageUsed: 0,
      photosCount: 0,
      createdAt: new Date().toISOString()
    }

    // In a real implementation, you would save to database
    // Cast to any to avoid strict type checking for demo mock data
    mockUsers.push(newUser as any)

    return NextResponse.json(newUser, { status: 201 })
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
