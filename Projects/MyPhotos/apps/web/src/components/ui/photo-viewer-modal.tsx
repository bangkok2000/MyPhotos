'use client'

import { useState, useEffect } from 'react'
import { Button } from '@myphotos/ui'
import { 
  X, 
  Heart, 
  Download, 
  Share2, 
  Edit3, 
  Save, 
  Trash2,
  ChevronLeft,
  ChevronRight,
  Star,
  Tag,
  Calendar,
  Camera,
  MapPin,
  Info
} from 'lucide-react'

interface PhotoViewerModalProps {
  photoId: string
  isOpen: boolean
  onClose: () => void
  onNext?: () => void
  onPrevious?: () => void
  onDelete?: (photoId: string) => void
}

interface PhotoDetails {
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
  exifData?: any
  description?: string
  title?: string
}

export function PhotoViewerModal({ 
  photoId, 
  isOpen, 
  onClose, 
  onNext, 
  onPrevious, 
  onDelete 
}: PhotoViewerModalProps) {
  const [photo, setPhoto] = useState<PhotoDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({
    rating: 0,
    title: '',
    description: '',
    tags: [] as string[]
  })
  const [saving, setSaving] = useState(false)

  // Fetch photo details
  useEffect(() => {
    if (!isOpen || !photoId) return

    const fetchPhoto = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/photos/${photoId}`)
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Photo not found')
          } else if (response.status === 401) {
            throw new Error('Please log in to view photo details')
          } else {
            throw new Error('Failed to load photo details')
          }
        }

        const photoData = await response.json()
        setPhoto(photoData)
        
        // Initialize edit data
        setEditData({
          rating: photoData.rating || 0,
          title: photoData.title || '',
          description: photoData.description || '',
          tags: photoData.tags?.map((t: any) => t.name) || []
        })
      } catch (error) {
        console.error('Error fetching photo:', error)
        setError(error instanceof Error ? error.message : 'Failed to load photo')
      } finally {
        setLoading(false)
      }
    }

    fetchPhoto()
  }, [photoId, isOpen])

  // Save photo updates
  const handleSave = async () => {
    if (!photo) return

    setSaving(true)
    try {
      const response = await fetch(`/api/photos/${photo.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editData)
      })

      if (!response.ok) {
        throw new Error('Failed to update photo')
      }

      const updatedPhoto = await response.json()
      setPhoto(updatedPhoto)
      setIsEditing(false)
      console.log('✅ Photo updated successfully')
    } catch (error) {
      console.error('Error updating photo:', error)
      alert('Failed to update photo. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!photo) return
    
    if (!confirm('Are you sure you want to delete this photo? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/photos/${photo.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Failed to delete photo')
      }

      console.log('✅ Photo deleted successfully')
      onDelete?.(photo.id)
      onClose()
    } catch (error) {
      console.error('Error deleting photo:', error)
      alert('Failed to delete photo. Please try again.')
    }
  }

  // Format file size
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  // Format date
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Unknown date'
    return new Date(dateString).toLocaleDateString()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75">
      <div className="relative w-full h-full max-w-7xl mx-auto flex">
        {/* Main Image Area */}
        <div className="flex-1 flex items-center justify-center p-4">
          {loading ? (
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
              <p className="mt-4 text-white">Loading photo...</p>
            </div>
          ) : error ? (
            <div className="text-center">
              <p className="text-red-400 mb-4">{error}</p>
              <Button onClick={onClose} variant="outline">Close</Button>
            </div>
          ) : photo ? (
            <div className="relative max-w-full max-h-full">
              <img
                src={photo.previewUrl || photo.originalUrl || photo.thumbnailUrl || ''}
                alt={photo.filename}
                className="max-w-full max-h-full object-contain"
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.style.display = 'none'
                }}
              />
              
              {/* Navigation Arrows */}
              {onPrevious && (
                <button
                  onClick={onPrevious}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-75"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
              )}
              
              {onNext && (
                <button
                  onClick={onNext}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-75"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              )}
            </div>
          ) : null}
        </div>

        {/* Sidebar */}
        <div className="w-96 bg-white dark:bg-gray-800 h-full overflow-y-auto">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Photo Details
              </h2>
              <div className="flex items-center space-x-2">
                {!isEditing ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save
                        </>
                      )}
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Content */}
          {photo && (
            <div className="p-4 space-y-6">
              {/* Basic Info */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Basic Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center">
                    <Info className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {photo.filename}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {formatDate(photo.takenAt)}
                    </span>
                  </div>
                  <div className="text-gray-600 dark:text-gray-400">
                    {photo.width} × {photo.height} • {formatBytes(photo.fileSize)}
                  </div>
                </div>
              </div>

              {/* Rating */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Rating
                </h3>
                {isEditing ? (
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setEditData(prev => ({ ...prev, rating: star }))}
                        className={`p-1 ${
                          star <= editData.rating 
                            ? 'text-yellow-400' 
                            : 'text-gray-300 dark:text-gray-600'
                        }`}
                      >
                        <Star className="h-5 w-5 fill-current" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center space-x-1">
                    {[...Array(photo.rating || 0)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                    {photo.rating === 0 && (
                      <span className="text-gray-500 dark:text-gray-400 text-sm">No rating</span>
                    )}
                  </div>
                )}
              </div>

              {/* Tags */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Tags
                </h3>
                <div className="flex flex-wrap gap-1">
                  {photo.tags?.map((tag) => (
                    <span
                      key={tag.name}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    >
                      <Tag className="h-3 w-3 mr-1" />
                      {tag.name}
                    </span>
                  ))}
                  {(!photo.tags || photo.tags.length === 0) && (
                    <span className="text-gray-500 dark:text-gray-400 text-sm">No tags</span>
                  )}
                </div>
              </div>

              {/* EXIF Data */}
              {photo.exifData && Object.keys(photo.exifData).length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Camera Information
                  </h3>
                  <div className="space-y-2 text-sm">
                    {photo.exifData.make && photo.exifData.model && (
                      <div className="flex items-center">
                        <Camera className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-gray-600 dark:text-gray-400">
                          {photo.exifData.make} {photo.exifData.model}
                        </span>
                      </div>
                    )}
                    {photo.exifData.GPS && (
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-gray-600 dark:text-gray-400">
                          GPS coordinates available
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="flex flex-col space-y-2">
                  <Button variant="outline" className="w-full">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                  <Button variant="outline" className="w-full">
                    <Share2 className="h-4 w-4 mr-2" />
                    Share
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                    onClick={handleDelete}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Photo
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
