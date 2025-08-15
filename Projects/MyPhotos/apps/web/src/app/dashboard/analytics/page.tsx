'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Camera, 
  Users, 
  Calendar,
  MapPin,
  Tag,
  Heart,
  Eye,
  Download,
  Share2,
  Zap,
  Lightbulb,
  Target,
  Activity,
  PieChart,
  LineChart,
  Smartphone,
  Monitor,
  Globe,
  Clock,
  Star,
  Filter,
  RefreshCw,
  Download as DownloadIcon
} from 'lucide-react'

interface AnalyticsData {
  overview: {
    totalPhotos: number
    totalAlbums: number
    totalStorage: number
    monthlyGrowth: number
    activeUsers: number
  }
  photoStats: {
    byMonth: Array<{ month: string; count: number }>
    byDevice: Array<{ device: string; count: number }>
    byLocation: Array<{ location: string; count: number }>
    byTag: Array<{ tag: string; count: number }>
  }
  engagement: {
    views: number
    downloads: number
    shares: number
    comments: number
    favorites: number
  }
  aiInsights: Array<{
    id: string
    type: 'trend' | 'recommendation' | 'optimization' | 'discovery'
    title: string
    description: string
    impact: 'high' | 'medium' | 'low'
    action?: string
  }>
  performance: {
    uploadSpeed: number
    searchSpeed: number
    storageEfficiency: number
    userSatisfaction: number
  }
}

export default function AnalyticsPage() {
  const { data: session, status } = useSession()
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d')
  const [isLoading, setIsLoading] = useState(true)
  const [selectedMetric, setSelectedMetric] = useState<string>('overview')

  useEffect(() => {
    if (status === 'loading') return
    if (!session) return
    fetchAnalyticsData()
  }, [timeRange, session, status])

  const fetchAnalyticsData = async () => {
    setIsLoading(true)
    
    try {
      const response = await fetch(`/api/analytics?timeRange=${timeRange}`)
      
      if (response.ok) {
        const data = await response.json()
        setAnalyticsData(data)
      } else {
        console.error('Failed to fetch analytics data')
        // Keep clean state - no fallback mock data for production
        const mockData: AnalyticsData = {
          overview: {
            totalPhotos: 0,
            totalAlbums: 0,
            totalStorage: 0,
            monthlyGrowth: 0,
            activeUsers: 1
          },
          photoStats: {
            byMonth: [],
            byDevice: [],
            byLocation: [],
            byTag: []
          },
          engagement: {
            views: 0,
            downloads: 0,
            shares: 0,
            comments: 0,
            favorites: 0
          },
          aiInsights: [],
          performance: {
            uploadSpeed: 0,
            searchSpeed: 0,
            storageEfficiency: 0,
            userSatisfaction: 0
          }
        }
        
        setAnalyticsData(mockData)
      }
    } catch (error) {
      console.error('Error fetching analytics:', error)
      // Fallback to mock data on error
      const mockData: AnalyticsData = {
        overview: {
          totalPhotos: 0,
          totalAlbums: 0,
          totalStorage: 0,
          monthlyGrowth: 0,
          activeUsers: 1
        },
        photoStats: {
          byMonth: [],
          byDevice: [],
          byLocation: [],
          byTag: []
        },
        engagement: {
          views: 0,
          downloads: 0,
          shares: 0,
          comments: 0,
          favorites: 0
        },
        aiInsights: [],
        performance: {
          uploadSpeed: 0,
          searchSpeed: 0,
          storageEfficiency: 0,
          userSatisfaction: 0
        }
      }
      setAnalyticsData(mockData)
    } finally {
      setIsLoading(false)
    }
  }

  const getGrowthIcon = (value: number) => {
    return value > 0 ? (
      <TrendingUp className="h-4 w-4 text-green-600" />
    ) : (
      <TrendingDown className="h-4 w-4 text-red-600" />
    )
  }

  const getGrowthColor = (value: number) => {
    return value > 0 ? 'text-green-600' : 'text-red-600'
  }

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'trend':
        return <TrendingUp className="h-5 w-5" />
      case 'recommendation':
        return <Lightbulb className="h-5 w-5" />
      case 'optimization':
        return <Zap className="h-5 w-5" />
      case 'discovery':
        return <Target className="h-5 w-5" />
      default:
        return <Activity className="h-5 w-5" />
    }
  }

  const handleExportReport = async () => {
    try {
      if (!analyticsData) {
        alert('No analytics data available to export')
        return
      }

      // Generate CSV content
      const csvContent = generateAnalyticsCSV(analyticsData)
      
      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      
      link.setAttribute('href', url)
      link.setAttribute('download', `analytics-report-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      console.log('Analytics report exported successfully')
    } catch (error) {
      console.error('Error exporting report:', error)
      alert('Failed to export report. Please try again.')
    }
  }

  const generateAnalyticsCSV = (data: any) => {
    const csvRows = []
    
    // Header
    csvRows.push('MyPhotos Analytics Report')
    csvRows.push(`Generated on: ${new Date().toLocaleDateString()}`)
    csvRows.push(`Time Range: ${timeRange}`)
    csvRows.push('')
    
    // Overview
    csvRows.push('OVERVIEW')
    csvRows.push('Metric,Value')
    csvRows.push(`Total Photos,${data.overview.totalPhotos}`)
    csvRows.push(`Total Albums,${data.overview.totalAlbums}`)
    csvRows.push(`Total Storage (GB),${(data.overview.totalStorage / (1024 * 1024 * 1024)).toFixed(2)}`)
    csvRows.push(`Monthly Growth,%${data.overview.monthlyGrowth}`)
    csvRows.push(`Active Users,${data.overview.activeUsers}`)
    csvRows.push('')
    
    // Engagement
    csvRows.push('ENGAGEMENT')
    csvRows.push('Metric,Value')
    csvRows.push(`Views,${data.engagement.views}`)
    csvRows.push(`Downloads,${data.engagement.downloads}`)
    csvRows.push(`Shares,${data.engagement.shares}`)
    csvRows.push(`Comments,${data.engagement.comments}`)
    csvRows.push(`Favorites,${data.engagement.favorites}`)
    csvRows.push('')
    
    // Performance
    csvRows.push('PERFORMANCE')
    csvRows.push('Metric,Value')
    csvRows.push(`Upload Speed (MB/s),${data.performance.uploadSpeed}`)
    csvRows.push(`Search Speed (ms),${data.performance.searchSpeed}`)
    csvRows.push(`Storage Efficiency,%${data.performance.storageEfficiency}`)
    csvRows.push(`User Satisfaction,%${data.performance.userSatisfaction}`)
    csvRows.push('')
    
    // AI Insights
    csvRows.push('AI INSIGHTS')
    csvRows.push('Type,Title,Description,Impact')
    data.aiInsights.forEach((insight: any) => {
      csvRows.push(`${insight.type},"${insight.title}","${insight.description}",${insight.impact}`)
    })
    
    return csvRows.join('\n')
  }

  if (status === 'loading') {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!session) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Authentication Required
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Please log in to view analytics data.
          </p>
        </div>
      </DashboardLayout>
    )
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading analytics...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Check if this is truly empty state (no data at all)
  const hasNoData = !analyticsData || (
    analyticsData.overview.totalPhotos === 0 &&
    analyticsData.overview.totalAlbums === 0 &&
    analyticsData.aiInsights.length === 0
  )

  if (hasNoData) {
    return (
      <DashboardLayout>
        <div className="text-center py-16 px-6 space-y-8">
          {/* Animated background */}
          <div className="relative">
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-gradient-secondary opacity-10 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-gradient-accent opacity-20 rounded-full blur-2xl animate-pulse delay-1000"></div>
            
            {/* Icon with glass effect */}
            <div className="relative z-10 glass card-glow w-32 h-32 mx-auto rounded-3xl flex items-center justify-center mb-8">
              <div className="p-6 bg-gradient-secondary rounded-2xl">
                <BarChart3 className="h-12 w-12 text-white" />
              </div>
            </div>
          </div>
          
          {/* Content */}
          <div className="space-y-4">
            <h3 className="text-4xl font-bold text-gradient pulse-glow">
              🚀 Analytics Loading...
            </h3>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Your analytics dashboard will come to life as you upload photos and use features! ✨ 
              Start your journey and watch the insights unfold.
            </p>
            <div className="flex items-center justify-center space-x-2 mt-4">
              <div className="w-2 h-2 bg-gradient-secondary rounded-full animate-pulse"></div>
              <span className="text-sm text-muted-foreground font-medium">Intelligence awaiting your content! 🤖</span>
              <div className="w-2 h-2 bg-gradient-secondary rounded-full animate-pulse"></div>
            </div>
          </div>
          
          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-12">
            <button
              onClick={() => window.location.href = '/dashboard/import'}
              className="btn-secondary text-lg font-bold px-8 py-4 relative overflow-hidden group"
            >
              <span className="relative z-10 flex items-center">
                <Camera className="h-5 w-5 mr-2" />
                📸 Upload Photos
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
            </button>
            
            <button
              onClick={() => window.location.href = '/dashboard/library'}
              className="glass neon-border px-8 py-4 rounded-2xl font-bold text-foreground hover-lift transition-all duration-300 group"
            >
              <span className="flex items-center">
                <Eye className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform duration-300" />
                🖼️ View Library
              </span>
            </button>
          </div>
          
          {/* Preview features */}
          <div className="glass rounded-3xl p-6 mt-12 max-w-2xl mx-auto">
            <h4 className="text-lg font-bold text-gradient mb-4">📊 Coming Analytics</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div className="flex items-start space-x-2">
                <span className="text-gradient font-bold">🤖</span>
                <span>AI-powered photo insights & recommendations</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-gradient font-bold">📊</span>
                <span>Upload patterns & growth analytics</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-gradient font-bold">🗺️</span>
                <span>Geographic photo distribution maps</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-gradient font-bold">⚡</span>
                <span>Performance metrics & optimization tips</span>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Modern Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-bold text-gradient pulse-glow">
              📊 Analytics
            </h1>
            <div className="h-1 w-24 bg-gradient-primary rounded-full"></div>
            <p className="text-lg text-muted-foreground mt-4">
              AI-powered insights & photo analytics ✨
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="1y">Last year</option>
            </select>
            <Button variant="outline" onClick={fetchAnalyticsData}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={handleExportReport}>
              <DownloadIcon className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Camera className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Photos</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.overview.totalPhotos.toLocaleString()}
                </p>
                <div className="flex items-center mt-1">
                  {getGrowthIcon(analyticsData.overview.monthlyGrowth)}
                  <span className={`text-sm font-medium ml-1 ${getGrowthColor(analyticsData.overview.monthlyGrowth)}`}>
                    +{analyticsData.overview.monthlyGrowth}%
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">vs last month</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <Users className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Users</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.overview.activeUsers}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  This month
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <Eye className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Views</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.engagement.views.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  All time
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <BarChart3 className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Storage Used</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.overview.totalStorage} GB
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {analyticsData.performance.storageEfficiency}% efficient
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* AI Insights */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                AI Insights & Recommendations
              </h2>
              <div className="flex items-center space-x-2">
                <Zap className="h-5 w-5 text-yellow-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Powered by AI
                </span>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {analyticsData.aiInsights.map((insight) => (
                <div key={insight.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${getImpactColor(insight.impact)}`}>
                      {getInsightIcon(insight.type)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        {insight.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {insight.description}
                      </p>
                      {insight.action && (
                        <Button variant="outline" size="sm" className="mt-3">
                          {insight.action}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Photo Growth Chart */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Photo Growth Trend
            </h3>
            <div className="h-64 flex items-end justify-between space-x-2">
              {analyticsData.photoStats.byMonth.map((item, index) => (
                <div key={item.month} className="flex flex-col items-center space-y-2">
                  <div 
                    className="bg-blue-500 rounded-t w-8"
                    style={{ height: `${(item.count / 400) * 200}px` }}
                  ></div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {item.month}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Device Distribution */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Photos by Device
            </h3>
            <div className="space-y-3">
              {analyticsData.photoStats.byDevice.map((device) => (
                <div key={device.device} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Smartphone className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {device.device}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-24 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-blue-500 h-2 rounded-full"
                        style={{ width: `${(device.count / analyticsData.overview.totalPhotos) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900 dark:text-white w-12 text-right">
                      {device.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Performance Metrics
            </h2>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Clock className="h-8 w-8 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Upload Speed
                </h3>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.performance.uploadSpeed} MB/s
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Zap className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Search Speed
                </h3>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.performance.searchSpeed}s
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center mx-auto mb-3">
                  <BarChart3 className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Storage Efficiency
                </h3>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.performance.storageEfficiency}%
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Star className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  User Satisfaction
                </h3>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.performance.userSatisfaction}/5
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Engagement Metrics */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Engagement Overview
            </h2>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Eye className="h-8 w-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.engagement.views.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Views</p>
              </div>
              
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Download className="h-8 w-8 text-green-600 dark:text-green-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.engagement.downloads.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Downloads</p>
              </div>
              
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Share2 className="h-8 w-8 text-purple-600 dark:text-purple-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.engagement.shares.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Shares</p>
              </div>
              
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Heart className="h-8 w-8 text-red-600 dark:text-red-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.engagement.favorites.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Favorites</p>
              </div>
              
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <Tag className="h-8 w-8 text-orange-600 dark:text-orange-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analyticsData.engagement.comments.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Comments</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

