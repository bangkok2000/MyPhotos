import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../../lib/auth'
import { db } from '../../../../lib/database'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Fetch real data from database
    const photos = await db.findPhotosByUserId(session.user.id)
    const albums = await db.findAlbumsByUserId(session.user.id)
    const tags = await db.findTagsByUserId(session.user.id)
    
    // Calculate storage used
    const storageUsed = photos.reduce((sum, photo) => sum + (photo.fileSize || 0), 0)
    
    // Calculate recent uploads (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const recentUploads = photos.filter(photo => 
      new Date(photo.importedAt || photo.createdAt) > sevenDaysAgo
    ).length

    // Calculate growth metrics
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const photosLastMonth = photos.filter(photo => 
      new Date(photo.importedAt || photo.createdAt) > thirtyDaysAgo
    ).length
    
    const stats = {
      totalPhotos: photos.length,
      totalAlbums: albums.length,
      totalTags: tags.length,
      storageUsed,
      storageUsedFormatted: formatBytes(storageUsed),
      recentUploads,
      photosLastMonth,
      averageRating: photos.reduce((sum, photo) => sum + (photo.rating || 0), 0) / photos.length || 0,
      photosWithGPS: photos.filter(photo => photo.latitude && photo.longitude).length,
      topTags: tags
        .sort((a, b) => (b.photoCount || 0) - (a.photoCount || 0))
        .slice(0, 5)
        .map(tag => ({ name: tag.name, count: tag.photoCount || 0 })),
      recentPhotos: photos
        .sort((a, b) => new Date(b.importedAt || b.createdAt).getTime() - new Date(a.importedAt || a.createdAt).getTime())
        .slice(0, 6)
        .map(photo => ({
          id: photo.id,
          filename: photo.filename,
          thumbnailUrl: (photo as any).thumbnailPath,
          takenAt: photo.takenAt || photo.createdAt
        })),
      monthlyGrowth: photosLastMonth > 0 ? ((photosLastMonth / Math.max(photos.length - photosLastMonth, 1)) * 100) : 0
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Dashboard stats API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    )
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}
