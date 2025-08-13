import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    // Check if user is authenticated and has admin role
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Mock system statistics
    const systemStats = {
      totalUsers: 5,
      activeUsers: 3,
      totalPhotos: 2200,
      totalStorage: 1024 * 1024 * 1024 * 5, // 5 GB
      systemHealth: 'healthy' as const,
      uptime: '15 days, 8 hours, 32 minutes',
      cpuUsage: Math.floor(Math.random() * 30) + 10, // 10-40%
      memoryUsage: Math.floor(Math.random() * 40) + 20, // 20-60%
      diskUsage: Math.floor(Math.random() * 50) + 30, // 30-80%
      networkUsage: Math.floor(Math.random() * 20) + 5 // 5-25%
    }

    return NextResponse.json(systemStats)
  } catch (error) {
    console.error('Error fetching system stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
