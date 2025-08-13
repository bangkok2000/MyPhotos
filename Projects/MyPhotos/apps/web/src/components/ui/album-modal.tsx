'use client'

import { useState, useEffect } from 'react'
import { Button } from '@myphotos/ui'
import { X, FolderOpen, Globe, Lock, Save, Trash2, Image, Heart } from 'lucide-react'

interface Album {
  id: string
  title: string
  description?: string
  isPublic: number
  photoCount: number
  createdAt: string
  updatedAt: string
}

interface AlbumModalProps {
  isOpen: boolean
  onClose: () => void
  album?: Album | null
  mode: 'create' | 'edit' | 'view'
  onSave: (albumData: Partial<Album>) => Promise<void>
  onDelete?: (albumId: string) => Promise<void>
  photos?: Photo[] // Added: photos to display in view mode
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

export function AlbumModal({ 
  isOpen, 
  onClose, 
  album, 
  mode, 
  onSave, 
  onDelete,
  photos = []
}: AlbumModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    isPublic: 0
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (album && (mode === 'edit' || mode === 'view')) {
      setFormData({
        title: album.title,
        description: album.description || '',
        isPublic: album.isPublic
      })
    } else {
      setFormData({
        title: '',
        description: '',
        isPublic: 0
      })
    }
    setError(null)
  }, [album, mode, isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      setError('Album title is required')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await onSave(formData)
      onClose()
    } catch (error) {
      console.error('Error saving album:', error)
      setError('Failed to save album. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!album || !onDelete) return
    
    if (!confirm('Are you sure you want to delete this album? This action cannot be undone.')) {
      return
    }

    setLoading(true)
    try {
      await onDelete(album.id)
      onClose()
    } catch (error) {
      console.error('Error deleting album:', error)
      setError('Failed to delete album. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const isReadOnly = mode === 'view'
  const isEditing = mode === 'edit'
  const isCreating = mode === 'create'

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <FolderOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {isCreating && 'Create Album'}
              {isEditing && 'Edit Album'}
              {isReadOnly && 'Album Details'}
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-3">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Album Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter album title..."
              disabled={isReadOnly}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white disabled:bg-gray-100 dark:disabled:bg-gray-800"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter album description..."
              disabled={isReadOnly}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white disabled:bg-gray-100 dark:disabled:bg-gray-800"
            />
          </div>

          {/* Privacy Setting */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Privacy
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="privacy"
                  value={0}
                  checked={formData.isPublic === 0}
                  onChange={(e) => setFormData(prev => ({ ...prev, isPublic: 0 }))}
                  disabled={isReadOnly}
                  className="mr-2"
                />
                <Lock className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Private</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="privacy"
                  value={1}
                  checked={formData.isPublic === 1}
                  onChange={(e) => setFormData(prev => ({ ...prev, isPublic: 1 }))}
                  disabled={isReadOnly}
                  className="mr-2"
                />
                <Globe className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Public</span>
              </label>
            </div>
          </div>

          {/* Album Stats (View mode only) */}
          {isReadOnly && album && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
              <h4 className="font-medium text-gray-900 dark:text-white">Album Statistics</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Photos:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">{album.photoCount}</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Created:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {new Date(album.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Updated:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {new Date(album.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Privacy:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">
                    {album.isPublic ? 'Public' : 'Private'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Photos Display (View mode only) */}
          {isReadOnly && photos.length > 0 && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-gray-900 dark:text-white">Photos in Album</h4>
                <span className="text-sm text-gray-500 dark:text-gray-400">{photos.length} photo{photos.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="max-h-96 overflow-y-auto">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {photos.map((photo) => (
                    <div key={photo.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600 hover:shadow-md transition-shadow">
                      <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center mb-3">
                        <Image className="h-12 w-12 text-gray-400" />
                      </div>
                      <div className="text-sm">
                        <p className="font-medium text-gray-900 dark:text-white truncate mb-1">{photo.filename}</p>
                        <p className="text-gray-500 dark:text-gray-400 text-xs mb-2">{photo.width} × {photo.height}</p>
                        {photo.rating && (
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
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {photos.length > 24 && (
                <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                  +{photos.length - 24} more photos...
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-4">
            {isEditing && onDelete && (
              <Button
                type="button"
                variant="outline"
                onClick={handleDelete}
                disabled={loading}
                className="text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-600 dark:hover:bg-red-900/20"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}
            
            <div className="flex items-center space-x-3 ml-auto">
              <Button type="button" variant="outline" onClick={onClose}>
                {isReadOnly ? 'Close' : 'Cancel'}
              </Button>
              
              {!isReadOnly && (
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  {isCreating ? 'Create' : 'Save'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
