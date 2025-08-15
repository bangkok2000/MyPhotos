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
      <div className="space-y-8 p-6">
        {/* Animated Header */}
        <div className="text-center space-y-4 stagger-animation">
          <div>
            <h1 className="text-4xl md:text-6xl font-bold text-gradient pulse-glow">
              ✨ Dashboard
            </h1>
            <div className="mt-2 h-1 w-32 mx-auto bg-gradient-primary rounded-full"></div>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Welcome back, creator! 🚀 Your digital memories are looking absolutely amazing today.
          </p>
        </div>

        {/* Vibrant Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 stagger-animation">
          <div className="glass card-glow hover-lift p-6 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative z-10 flex items-center space-x-4">
              <div className="p-4 bg-gradient-primary rounded-2xl shadow-lg">
                <Image className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Total Photos
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats.totalPhotos.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="glass card-glow hover-lift p-6 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-secondary opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative z-10 flex items-center space-x-4">
              <div className="p-4 bg-gradient-secondary rounded-2xl shadow-lg">
                <FolderOpen className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Albums
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats.totalAlbums}
                </p>
              </div>
            </div>
          </div>

          <div className="glass card-glow hover-lift p-6 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-accent opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative z-10 flex items-center space-x-4">
              <div className="p-4 bg-gradient-accent rounded-2xl shadow-lg">
                <Users className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Tags
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats.totalTags}
                </p>
              </div>
            </div>
          </div>

          <div className="glass card-glow hover-lift p-6 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative z-10 flex items-center space-x-4">
              <div className="p-4 bg-gradient-primary rounded-2xl shadow-lg float">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Storage
                </p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats.storageUsed}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Trendy Quick Actions */}
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gradient">
              🎯 Quick Actions
            </h2>
            <p className="text-muted-foreground mt-2">Jump into your creative flow</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 stagger-animation">
            {quickActions.map((action, index) => (
              <Link
                key={action.name}
                href={action.href}
                className="group block glass card-glow hover-lift p-6 relative overflow-hidden neon-border"
              >
                <div className="relative z-10">
                  <div className={`p-4 ${action.color} rounded-2xl w-fit mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <action.icon className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-foreground mb-2 text-lg">
                    {action.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {action.description}
                  </p>
                </div>
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-primary opacity-10 rounded-full blur-xl group-hover:opacity-20 transition-opacity duration-300"></div>
              </Link>
            ))}
          </div>
        </div>

        {/* Vibrant Recent Activity */}
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gradient">
              ⚡ Recent Activity
            </h2>
            <p className="text-muted-foreground mt-2">Your latest creative moments</p>
          </div>
          <div className="glass rounded-3xl p-6">
            <div className="space-y-4 stagger-animation">
              {recentActivity.map((activity, index) => (
                <div
                  key={index}
                  className="flex items-center p-4 rounded-2xl glass hover-lift transition-all duration-300 group"
                >
                  <div className="p-3 bg-gradient-primary rounded-2xl group-hover:scale-110 transition-transform duration-300">
                    <activity.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4 flex-1">
                    <p className="font-semibold text-foreground group-hover:text-gradient transition-all duration-300">
                      {activity.message}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {activity.time} ✨
                    </p>
                  </div>
                  <div className="w-2 h-2 bg-gradient-primary rounded-full opacity-50 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Epic Storage Progress */}
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gradient">
              💾 Storage Vibes
            </h2>
            <p className="text-muted-foreground mt-2">Your digital space overview</p>
          </div>
          <div className="glass rounded-3xl p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-secondary opacity-5 rounded-full blur-3xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="space-y-1">
                  <span className="text-2xl font-bold text-foreground">
                    {stats.storageUsed}
                  </span>
                  <p className="text-sm text-muted-foreground">used</p>
                </div>
                <div className="text-right space-y-1">
                  <span className="text-lg text-muted-foreground">
                    / {stats.storageTotal}
                  </span>
                  <p className="text-sm text-muted-foreground">total</p>
                </div>
              </div>
              
              <div className="relative">
                <div className="w-full bg-muted/30 rounded-full h-4 overflow-hidden">
                  <div className="h-full bg-gradient-primary rounded-full transition-all duration-1000 ease-out relative overflow-hidden"
                       style={{ width: '6.7%' }}>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"></div>
                  </div>
                </div>
                <div className="absolute -top-8 left-[6.7%] transform -translate-x-1/2">
                  <div className="bg-gradient-primary text-white px-3 py-1 rounded-full text-xs font-semibold pulse-glow">
                    6.7%
                  </div>
                </div>
              </div>
              
              <div className="mt-6 flex items-center justify-center space-x-2">
                <div className="w-2 h-2 bg-gradient-primary rounded-full animate-pulse"></div>
                <p className="text-sm text-muted-foreground font-medium">
                  Plenty of space for more memories! 🚀
                </p>
                <div className="w-2 h-2 bg-gradient-primary rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
