'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  Image, 
  FolderOpen, 
  Users, 
  MapPin, 
  Upload, 
  Search,
  TrendingUp,
  Clock,
  Star
} from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const [stats, setStats] = useState({
    totalPhotos: 0,
    totalAlbums: 0,
    totalTags: 0,
    storageUsed: 0,
    storageUsedFormatted: '0 B',
    storageTotal: '100 GB',
    recentUploads: 0,
    photosLastMonth: 0,
    averageRating: 0,
    photosWithGPS: 0,
    topTags: [],
    recentPhotos: [],
    monthlyGrowth: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'loading') return
    if (!session) return
    fetchStats()
  }, [session, status])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/dashboard/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      } else {
        console.error('Failed to fetch dashboard stats')
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }
  
  const quickActions = [
    {
      name: 'Upload Photos',
      description: 'Add new photos to your library',
      icon: Upload,
      href: '/dashboard/import',
      color: 'bg-blue-500'
    },
    {
      name: 'Create Album',
      description: 'Organize photos into albums',
      icon: FolderOpen,
      href: '/dashboard/albums',
      color: 'bg-green-500'
    },
    {
      name: 'Search Photos',
      description: 'Find photos quickly',
      icon: Search,
      href: '/dashboard/search',
      color: 'bg-purple-500'
    },
    {
      name: 'Browse Library',
      description: 'View all your photos',
      icon: Image,
      href: '/dashboard/library',
      color: 'bg-orange-500'
    }
  ]

  const recentActivity = [
    {
      type: 'upload',
      message: `${stats.totalPhotos} photos uploaded`,
      time: 'Recently',
      icon: Upload
    },
    {
      type: 'album',
      message: `${stats.totalAlbums} albums created`,
      time: 'Recently',
      icon: FolderOpen
    },
    {
      type: 'tag',
      message: `${stats.totalTags} tags available`,
      time: 'Recently',
      icon: Image
    }
  ]

  if (status === 'loading' || loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  if (!session) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Welcome to MyPhotos
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Please log in to access your photo dashboard.
          </p>
          <Button asChild>
            <Link href="/auth/login">Sign In</Link>
          </Button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Welcome back! Here's what's happening with your photos.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Image className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Total Photos
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.totalPhotos}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <FolderOpen className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Albums
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.totalAlbums}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <Users className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Tags
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.totalTags}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <TrendingUp className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Storage Used
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.storageUsed}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.name}
                href={action.href}
                className="block bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-colors"
              >
                <div className={`p-3 ${action.color} rounded-lg w-fit mb-4`}>
                  <action.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                  {action.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {action.description}
                </p>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Recent Activity
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            {recentActivity.map((activity, index) => (
              <div
                key={index}
                className={`flex items-center p-4 ${
                  index !== recentActivity.length - 1
                    ? 'border-b border-gray-200 dark:border-gray-700'
                    : ''
                }`}
              >
                <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <activity.icon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                </div>
                <div className="ml-4 flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {activity.message}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {activity.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Storage Progress */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Storage Usage
          </h2>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {stats.storageUsed} used
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {stats.storageTotal} total
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: '6.7%' }}
              />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              6.7% of storage used
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
