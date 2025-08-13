'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { AlbumModal } from '../../../components/ui/album-modal'
import { Button } from '@myphotos/ui'
import { 
  FolderOpen, 
  Plus, 
  Search, 
  Filter,
  MoreHorizontal,
  Image,
  Calendar,
  Users,
  Lock,
  Globe,
  Edit,
  Eye,
  Trash2,
  Upload
} from 'lucide-react'

interface Album {
  id: string
  title: string
  description?: string
  isPublic: number
  photoCount: number
  createdAt: string
  updatedAt: string
}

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
}

export default function AlbumsPage() {
  const { data: session, status } = useSession()
  const [showFilters, setShowFilters] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [modalState, setModalState] = useState<{
    isOpen: boolean
    mode: 'create' | 'edit' | 'view'
    album: Album | null
  }>({ isOpen: false, mode: 'create', album: null })
  const [albums, setAlbums] = useState<Album[]>([])
  const [albumPhotos, setAlbumPhotos] = useState<{ [albumId: string]: Photo[] }>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      setError('Please log in to view your albums')
      setLoading(false)
      return
    }

    // Fetch albums from the database
    const fetchAlbums = async () => {
      try {
        setError(null)
        const response = await fetch('/api/albums')
        
        if (response.ok) {
          const data = await response.json()
          console.log('✅ Fetched albums from API:', data)
          setAlbums(data || [])
        } else if (response.status === 401) {
          setError('Authentication required. Please log in again.')
        } else {
          throw new Error(`API error: ${response.status}`)
        }
      } catch (error) {
        console.error('Error fetching albums:', error)
        setError('Failed to load albums. Using fallback data.')
        
        // Fallback to mock data if API fails
        setAlbums([
          {
            id: '1',
            title: 'Nature Collection',
            description: 'Beautiful landscapes and wildlife photos',
            isPublic: 1,
            photoCount: 24,
            createdAt: '2024-01-15',
            updatedAt: '2024-01-20'
          },
          {
            id: '2',
            title: 'City Life',
            description: 'Urban photography and street scenes',
            isPublic: 0,
            photoCount: 18,
            createdAt: '2024-01-10',
            updatedAt: '2024-01-18'
          },
          {
            id: '3',
            title: 'Portraits',
            description: 'Professional portrait photography',
            isPublic: 0,
            photoCount: 12,
            createdAt: '2024-01-05',
            updatedAt: '2024-01-15'
          }
        ])
      } finally {
        setLoading(false)
      }
    }

    fetchAlbums()
  }, [session, status])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const openModal = (mode: 'create' | 'edit' | 'view', album?: Album) => {
    setModalState({
      isOpen: true,
      mode,
      album: album || null
    })
  }

  const closeModal = () => {
    setModalState({ isOpen: false, mode: 'create', album: null })
  }

  // Fetch photos for a specific album
  const fetchAlbumPhotos = async (albumId: string) => {
    try {
      // In a real app, this would call an API endpoint like /api/albums/{id}/photos
      // For now, we'll use mock data
      const mockPhotos: Photo[] = [
        {
          id: `photo-${albumId}-1`,
          filename: `sample-${albumId}-1.jpg`,
          takenAt: '2024-01-15',
          fileSize: 2048576,
          width: 4000,
          height: 3000,
          rating: 5,
          tags: [{ name: 'sample' }],
          thumbnailUrl: null,
          previewUrl: null,
          originalUrl: null
        },
        {
          id: `photo-${albumId}-2`,
          filename: `sample-${albumId}-2.jpg`,
          takenAt: '2024-01-20',
          fileSize: 1843200,
          width: 4000,
          height: 3000,
          rating: 4,
          tags: [{ name: 'sample' }],
          thumbnailUrl: null,
          previewUrl: null,
          originalUrl: null
        }
      ]
      
      setAlbumPhotos(prev => ({
        ...prev,
        [albumId]: mockPhotos
      }))
    } catch (error) {
      console.error('Error fetching album photos:', error)
    }
  }

  const handleSaveAlbum = async (albumData: Partial<Album>) => {
    try {
      if (modalState.mode === 'create') {
        // Create new album
        const response = await fetch('/api/albums', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(albumData)
        })

        if (response.ok) {
          const newAlbum = await response.json()
          setAlbums(prev => [newAlbum, ...prev])
        } else {
          throw new Error('Failed to create album')
        }
      } else if (modalState.mode === 'edit' && modalState.album) {
        // Update existing album
        const response = await fetch(`/api/albums/${modalState.album.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(albumData)
        })

        if (response.ok) {
          const updatedAlbum = await response.json()
          setAlbums(prev => prev.map(album => 
            album.id === modalState.album!.id ? updatedAlbum : album
          ))
        } else {
          throw new Error('Failed to update album')
        }
      }
    } catch (error) {
      console.error('Error saving album:', error)
      throw error
    }
  }

  const handleDeleteAlbum = async (albumId: string) => {
    try {
      const response = await fetch(`/api/albums/${albumId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setAlbums(prev => prev.filter(album => album.id !== albumId))
      } else {
        throw new Error('Failed to delete album')
      }
    } catch (error) {
      console.error('Error deleting album:', error)
      throw error
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading albums...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Albums
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Organize your photos into beautiful collections
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setSearchQuery(searchQuery ? '' : 'Search albums...')}
            >
              <Search className="h-4 w-4 mr-2" />
              {searchQuery ? 'Clear' : 'Search'}
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              {showFilters ? 'Hide Filters' : 'Filter'}
            </Button>
            <Button 
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/dashboard/library'}
            >
              <Image className="h-4 w-4 mr-2" />
              Go to Library
            </Button>
            <Button 
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/dashboard/import'}
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Photos
            </Button>
            <Button onClick={() => openModal('create')}>
              <Plus className="h-4 w-4 mr-2" />
              Create Album
            </Button>
          </div>
        </div>

        {/* Search Input */}
        {searchQuery && (
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <input
              type="text"
              placeholder="Search albums..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        )}

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Privacy
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option>All Albums</option>
                  <option>Public Only</option>
                  <option>Private Only</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Sort By
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option>Date Created</option>
                  <option>Date Updated</option>
                  <option>Photo Count</option>
                  <option>Alphabetical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date Range
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option>All Time</option>
                  <option>Last 7 Days</option>
                  <option>Last 30 Days</option>
                  <option>Last Year</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <FolderOpen className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Albums</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{albums.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Image className="h-8 w-8 text-green-600 dark:text-green-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Photos</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {albums.reduce((sum, album) => sum + album.photoCount, 0)}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Globe className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Public Albums</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {albums.filter(album => album.isPublic === 1).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Lock className="h-8 w-8 text-orange-600 dark:text-orange-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Private Albums</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {albums.filter(album => album.isPublic === 0).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Albums Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {albums.map((album) => (
            <div key={album.id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow">
              {/* Album Cover Placeholder */}
              <div className="aspect-video bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                <FolderOpen className="h-16 w-16 text-gray-400" />
              </div>
              
              {/* Album Info */}
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <h3 className="font-medium text-gray-900 dark:text-white truncate flex-1">
                    {album.title}
                  </h3>
                  <div className="relative group">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    <div className="absolute right-0 top-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 min-w-[120px]">
                      <button
                        onClick={() => openModal('view', album)}
                        className="flex items-center w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </button>
                      <button
                        onClick={() => openModal('edit', album)}
                        className="flex items-center w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteAlbum(album.id)}
                        className="flex items-center w-full px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
                
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                  {album.description || 'No description'}
                </p>
                
                {/* Album Meta */}
                <div className="flex items-center space-x-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center space-x-1">
                    <Image className="h-4 w-4" />
                    <span>{album.photoCount} photos</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>{formatDate(album.updatedAt)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    {album.isPublic === 1 ? (
                      <>
                        <Globe className="h-4 w-4" />
                        <span>Public</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>Private</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 mt-4">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => {
                      if (!albumPhotos[album.id]) {
                        fetchAlbumPhotos(album.id)
                      }
                      openModal('view', album)
                    }}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => openModal('edit', album)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {albums.length === 0 && (
          <div className="text-center py-12">
            <FolderOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No albums yet</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Get started by creating your first album.
            </p>
            <div className="mt-6">
              <Button onClick={() => openModal('create')}>
                <Plus className="h-4 w-4 mr-2" />
                Create Album
              </Button>
            </div>
          </div>
        )}

        {/* Album Modal */}
        <AlbumModal
          isOpen={modalState.isOpen}
          onClose={closeModal}
          album={modalState.album}
          mode={modalState.mode}
          onSave={handleSaveAlbum}
          onDelete={handleDeleteAlbum}
          photos={modalState.album ? albumPhotos[modalState.album.id] || [] : []}
        />
      </div>
    </DashboardLayout>
  )
}
