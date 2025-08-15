'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { PhotoViewerModal } from '../../../components/ui/photo-viewer-modal'
import { TagManager } from '../../../components/ui/tag-manager'
import { 
  Image, 
  Filter, 
  Grid3X3, 
  List, 
  Download,
  Share2,
  Heart,
  MoreHorizontal,
  Tag,
  FolderOpen,
  Plus,
  Upload
} from 'lucide-react'

interface Photo {
  id: string
  filename: string
  takenAt?: string
  fileSize: number
  width: number
  height: number
  rating?: number
  tags: Array<{ name: string }>
  thumbnailUrl?: string | null
  previewUrl?: string | null
  originalUrl?: string | null
  albumIds?: string[] // Added: track which albums this photo belongs to
}

interface Album {
  id: string
  title: string
  description?: string
  isPublic: number
  photoCount: number
  createdAt: string
  updatedAt: string
}

export default function LibraryPage() {
  const { data: session, status } = useSession()
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([])
  const [photos, setPhotos] = useState<Photo[]>([])
  const [albums, setAlbums] = useState<Album[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null)
  const [showPhotoViewer, setShowPhotoViewer] = useState(false)
  const [showTagManager, setShowTagManager] = useState(false)
  const [showAlbumSelector, setShowAlbumSelector] = useState(false)
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('')

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      setError('Please log in to view your photos')
      setLoading(false)
      return
    }

    // Fetch photos and albums from the database
    const fetchData = async () => {
      try {
        setError(null)
        
        // Fetch photos
        const photosResponse = await fetch('/api/photos?limit=50&sortBy=date&sortOrder=desc')
        if (photosResponse.ok) {
          const photosData = await photosResponse.json()
          console.log('✅ Fetched photos from API:', photosData)
          setPhotos(photosData.photos || [])
        }
        
        // Fetch albums
        const albumsResponse = await fetch('/api/albums?userId=admin')
        if (albumsResponse.ok) {
          const albumsData = await albumsResponse.json()
          console.log('✅ Fetched albums from API:', albumsData)
          setAlbums(albumsData || [])
        }
        
        if (!photosResponse.ok && !albumsResponse.ok) {
          throw new Error('Failed to fetch data')
        }
      } catch (error) {
        console.error('Error fetching data:', error)
        setError('Failed to load data. Using fallback data.')
        
        // Keep clean state - no fallback mock data for production
        setPhotos([])
        setAlbums([])
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [session, status])

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Unknown date'
    return new Date(dateString).toLocaleDateString()
  }

  // Get album names for a photo
  const getAlbumNames = (photo: Photo) => {
    if (!photo.albumIds || photo.albumIds.length === 0) return []
    return photo.albumIds
      .map(albumId => albums.find(album => album.id === albumId)?.title)
      .filter(Boolean)
  }

  // Add photos to album
  const addPhotosToAlbum = async (photoIds: string[], albumId: string) => {
    try {
      // In a real app, this would call an API endpoint
      console.log(`Adding photos ${photoIds.join(', ')} to album ${albumId}`)
      
      // Update local state
      setPhotos(prev => prev.map(photo => 
        photoIds.includes(photo.id) 
          ? { ...photo, albumIds: [...(photo.albumIds || []), albumId] }
          : photo
      ))
      
      // Update album photo count
      setAlbums(prev => prev.map(album => 
        album.id === albumId 
          ? { ...album, photoCount: album.photoCount + photoIds.length }
          : album
      ))
      
      setSelectedPhotos([])
      setShowAlbumSelector(false)
      alert(`Successfully added ${photoIds.length} photo(s) to album`)
    } catch (error) {
      console.error('Error adding photos to album:', error)
      alert('Failed to add photos to album')
    }
  }

  // Photo viewer handlers
  const handlePhotoClick = (photoId: string) => {
    setSelectedPhotoId(photoId)
    setShowPhotoViewer(true)
  }

  const handleCloseViewer = () => {
    setShowPhotoViewer(false)
    setSelectedPhotoId(null)
  }

  const handleNextPhoto = () => {
    if (!selectedPhotoId) return
    const currentIndex = photos.findIndex(p => p.id === selectedPhotoId)
    const nextIndex = (currentIndex + 1) % photos.length
    setSelectedPhotoId(photos[nextIndex].id)
  }

  const handlePreviousPhoto = () => {
    if (!selectedPhotoId) return
    const currentIndex = photos.findIndex(p => p.id === selectedPhotoId)
    const previousIndex = currentIndex === 0 ? photos.length - 1 : currentIndex - 1
    setSelectedPhotoId(photos[previousIndex].id)
  }

  const handleDeletePhoto = (photoId: string) => {
    // Remove photo from local state
    setPhotos(prev => prev.filter(p => p.id !== photoId))
  }

  // Selection handlers
  const togglePhotoSelection = (photoId: string) => {
    setSelectedPhotos(prev => 
      prev.includes(photoId) 
        ? prev.filter(id => id !== photoId)
        : [...prev, photoId]
    )
  }

  const selectAllPhotos = () => {
    setSelectedPhotos(photos.map(p => p.id))
  }

  const clearSelection = () => {
    setSelectedPhotos([])
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading photos...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-400">Please log in to view your photos.</p>
            <Button 
              className="mt-4" 
              onClick={() => window.location.href = '/auth/login'}
            >
              Log In
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Error Banner */}
        {error && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Modern Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-bold text-gradient pulse-glow">
              📸 Photo Library
            </h1>
            <div className="h-1 w-24 bg-gradient-primary rounded-full"></div>
            <p className="text-lg text-muted-foreground mt-4">
              Your visual story collection ✨
            </p>
          </div>
          <div className="flex items-center space-x-3">
            {/* Album Management */}
            {selectedPhotos.length > 0 && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowAlbumSelector(true)}
              >
                <FolderOpen className="h-4 w-4 mr-2" />
                Add to Album ({selectedPhotos.length})
              </Button>
            )}
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/dashboard/albums'}
            >
              <FolderOpen className="h-4 w-4 mr-2" />
              Go to Albums
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/dashboard/import'}
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Photos
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowTagManager(true)}
            >
              <Tag className="h-4 w-4 mr-2" />
              Manage Tags
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              {showFilters ? 'Hide Filters' : 'Filter'}
            </Button>
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
              <Button 
                variant={viewMode === 'grid' ? 'default' : 'ghost'} 
                size="sm"
                onClick={() => setViewMode('grid')}
                className={`${viewMode === 'grid' 
                  ? 'bg-white dark:bg-gray-700 shadow-sm' 
                  : 'hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <Grid3X3 className="h-4 w-4 mr-2" />
                Grid
              </Button>
              <Button 
                variant={viewMode === 'list' ? 'default' : 'ghost'} 
                size="sm"
                onClick={() => setViewMode('list')}
                className={`${viewMode === 'list' 
                  ? 'bg-white dark:bg-gray-700 shadow-sm' 
                  : 'hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <List className="h-4 w-4 mr-2" />
                List
              </Button>
            </div>
          </div>
        </div>

        {/* Selection Actions */}
        {selectedPhotos.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                  {selectedPhotos.length} photo(s) selected
                </span>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={clearSelection}
                  className="text-blue-600 border-blue-300 hover:bg-blue-100 dark:text-blue-400 dark:border-blue-600 dark:hover:bg-blue-900/20"
                >
                  Clear Selection
                </Button>
              </div>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowAlbumSelector(true)}
                >
                  <FolderOpen className="h-4 w-4 mr-2" />
                  Add to Album
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Image className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Photos</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{photos.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Heart className="h-8 w-8 text-red-600 dark:text-red-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Favorites</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {photos.filter(p => p.rating === 5).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Download className="h-8 w-8 text-green-600 dark:text-green-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Size</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatBytes(photos.reduce((sum, p) => sum + p.fileSize, 0))}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <FolderOpen className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">In Albums</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {photos.filter(p => p.albumIds && p.albumIds.length > 0).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Album
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option value="">All Albums</option>
                  {albums.map(album => (
                    <option key={album.id} value={album.id}>{album.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Rating
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option value="">All Ratings</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4+ Stars</option>
                  <option value="3">3+ Stars</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date Range
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option value="">All Time</option>
                  <option value="7">Last 7 Days</option>
                  <option value="30">Last 30 Days</option>
                  <option value="365">Last Year</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Sort By
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option value="date">Date Taken</option>
                  <option value="name">Filename</option>
                  <option value="size">File Size</option>
                  <option value="rating">Rating</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Photos Grid/List */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {photos.map((photo) => (
              <div 
                key={photo.id} 
                className={`relative group bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer ${
                  selectedPhotos.includes(photo.id) ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => togglePhotoSelection(photo.id)}
              >
                {/* Selection Checkbox */}
                <div className="absolute top-2 left-2 z-10">
                  <input
                    type="checkbox"
                    checked={selectedPhotos.includes(photo.id)}
                    onChange={(e) => {
                      e.stopPropagation()
                      togglePhotoSelection(photo.id)
                    }}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>

                {/* Photo Placeholder */}
                <div className="aspect-square bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <Image className="h-16 w-16 text-gray-400" />
                </div>
                
                {/* Photo Info */}
                <div className="p-3">
                  <h3 className="font-medium text-gray-900 dark:text-white truncate text-sm">
                    {photo.filename}
                  </h3>
                  
                  {/* Album Badges */}
                  {photo.albumIds && photo.albumIds.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {getAlbumNames(photo).map((albumName, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                        >
                          <FolderOpen className="h-3 w-3 mr-1" />
                          {albumName}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {/* Photo Meta */}
                  <div className="flex items-center justify-between mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <span>{formatDate(photo.takenAt)}</span>
                    <span>{formatBytes(photo.fileSize)}</span>
                  </div>
                  
                  {/* Rating */}
                  {photo.rating && (
                    <div className="flex items-center mt-2">
                      {[...Array(5)].map((_, i) => (
                        <Heart
                          key={i}
                          className={`h-3 w-3 ${
                            i < photo.rating! 
                              ? 'text-red-500 fill-current' 
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      handlePhotoClick(photo.id)
                    }}
                    className="h-8 w-8 p-0 bg-white/80 dark:bg-gray-800/80 hover:bg-white dark:hover:bg-gray-800"
                  >
                    <Image className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={selectedPhotos.length === photos.length}
                      onChange={(e) => e.target.checked ? selectAllPhotos() : clearSelection()}
                      className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Photo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Filename
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Albums
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Size
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Rating
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {photos.map((photo) => (
                  <tr 
                    key={photo.id}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer ${
                      selectedPhotos.includes(photo.id) ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                    }`}
                    onClick={() => togglePhotoSelection(photo.id)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedPhotos.includes(photo.id)}
                        onChange={(e) => {
                          e.stopPropagation()
                          togglePhotoSelection(photo.id)
                        }}
                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="h-12 w-12 bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center">
                        <Image className="h-6 w-6 text-gray-400" />
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {photo.filename}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {photo.width} × {photo.height}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {photo.albumIds && photo.albumIds.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {getAlbumNames(photo).map((albumName, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                            >
                              <FolderOpen className="h-3 w-3 mr-1" />
                              {albumName}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-500">No albums</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatDate(photo.takenAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {formatBytes(photo.fileSize)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {photo.rating ? (
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Heart
                              key={i}
                              className={`h-3 w-3 ${
                                i < photo.rating! 
                                  ? 'text-red-500 fill-current' 
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-500">No rating</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handlePhotoClick(photo.id)
                        }}
                      >
                        <Image className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Gen Z Empty State */}
        {photos.length === 0 && (
          <div className="text-center py-16 px-6 space-y-8">
            {/* Animated background */}
            <div className="relative">
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-gradient-primary opacity-10 rounded-full blur-3xl animate-pulse"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-gradient-secondary opacity-20 rounded-full blur-2xl animate-pulse delay-1000"></div>
              
              {/* Icon with glass effect */}
              <div className="relative z-10 glass card-glow w-32 h-32 mx-auto rounded-3xl flex items-center justify-center mb-8">
                <div className="p-6 bg-gradient-primary rounded-2xl">
                  <Image className="h-12 w-12 text-white" />
                </div>
              </div>
            </div>
            
            {/* Trendy heading */}
            <div className="space-y-4">
              <h3 className="text-4xl font-bold text-gradient pulse-glow">
                📸 Your Canvas Awaits
              </h3>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Time to fill this space with your incredible memories! ✨ 
                Your photo journey starts with just one upload.
              </p>
              <div className="flex items-center justify-center space-x-2 mt-4">
                <div className="w-2 h-2 bg-gradient-primary rounded-full animate-pulse"></div>
                <span className="text-sm text-muted-foreground font-medium">Ready to create magic?</span>
                <div className="w-2 h-2 bg-gradient-primary rounded-full animate-pulse"></div>
              </div>
            </div>
            
            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-12">
              <button
                onClick={() => window.location.href = '/dashboard/import'}
                className="btn-primary text-lg font-bold px-8 py-4 relative overflow-hidden group"
              >
                <span className="relative z-10 flex items-center">
                  <Upload className="h-5 w-5 mr-2" />
                  🚀 Upload First Photo
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
              </button>
              
              <button
                onClick={() => window.location.href = '/dashboard/albums'}
                className="glass neon-border px-8 py-4 rounded-2xl font-bold text-foreground hover-lift transition-all duration-300 group"
              >
                <span className="flex items-center">
                  <FolderOpen className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform duration-300" />
                  ✨ Create Album
                </span>
              </button>
            </div>
            
            {/* Fun tips */}
            <div className="glass rounded-3xl p-6 mt-12 max-w-2xl mx-auto">
              <h4 className="text-lg font-bold text-gradient mb-4">💡 Pro Tips</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                <div className="flex items-start space-x-2">
                  <span className="text-gradient font-bold">📱</span>
                  <span>Drag & drop photos directly from your device</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="text-gradient font-bold">🏷️</span>
                  <span>Auto-tag photos with AI-powered recognition</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="text-gradient font-bold">📂</span>
                  <span>Organize into smart albums automatically</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="text-gradient font-bold">🔒</span>
                  <span>Your memories stay private & secure</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Album Selector Modal */}
        {showAlbumSelector && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-3">
                  <FolderOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Add to Album
                  </h2>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setShowAlbumSelector(false)}>
                  ×
                </Button>
              </div>
              
              <div className="p-6 space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Select an album to add {selectedPhotos.length} selected photo(s) to:
                </p>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Album
                  </label>
                  <select
                    value={selectedAlbumId}
                    onChange={(e) => setSelectedAlbumId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">Select an album...</option>
                    {albums.map(album => (
                      <option key={album.id} value={album.id}>{album.title}</option>
                    ))}
                  </select>
                </div>
                
                <div className="flex items-center justify-end space-x-3 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAlbumSelector(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={() => {
                      if (selectedAlbumId) {
                        addPhotosToAlbum(selectedPhotos, selectedAlbumId)
                      }
                    }}
                    disabled={!selectedAlbumId}
                  >
                    <FolderOpen className="h-4 w-4 mr-2" />
                    Add to Album
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Photo Viewer Modal */}
        {showPhotoViewer && selectedPhotoId && (
          <PhotoViewerModal
            photoId={selectedPhotoId}
            isOpen={showPhotoViewer}
            onClose={handleCloseViewer}
            onNext={handleNextPhoto}
            onPrevious={handlePreviousPhoto}
            onDelete={handleDeletePhoto}
          />
        )}

        {/* Tag Manager Modal */}
        {showTagManager && (
          <TagManager
            isOpen={showTagManager}
            onClose={() => setShowTagManager(false)}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
