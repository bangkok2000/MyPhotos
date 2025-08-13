'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  Upload, 
  FolderOpen, 
  Image as ImageIcon,
  X,
  CheckCircle,
  AlertCircle,
  Clock,
  FileText,
  Settings,
  Image,
  Loader2
} from 'lucide-react'

interface UploadFile {
  id: string
  file: File
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  error?: string
  preview?: string
}

interface Album {
  id: string
  title: string
  description: string
  isPublic: number
  photoCount: number
  createdAt: string
  updatedAt: string
}

interface Person {
  id: string
  name: string
  description?: string
  photoCount: number
}

interface Location {
  id: string
  name: string
  latitude: number
  longitude: number
  city?: string
  country?: string
  photoCount: number
}

export default function ImportPage() {
  const { data: session, status } = useSession()
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedAlbum, setSelectedAlbum] = useState<string>('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [albums, setAlbums] = useState<Album[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedPeople, setSelectedPeople] = useState<string[]>([])
  const [selectedLocation, setSelectedLocation] = useState<string>('')
  const [autoDetectPeople, setAutoDetectPeople] = useState(true)
  const [autoDetectLocation, setAutoDetectLocation] = useState(true)
  const [extractMetadata, setExtractMetadata] = useState(true)
  const [generateThumbnails, setGenerateThumbnails] = useState(true)
  const [showAlbumSelector, setShowAlbumSelector] = useState(false)
  const [uploadSettings, setUploadSettings] = useState({
    generateThumbnails: true,
    extractMetadata: true,
    deduplicate: true,
    autoTag: false
  })
  const [isUploading, setIsUploading] = useState(false)

  // Fetch albums, people, and locations for linking
  const fetchData = async () => {
    try {
      // Fetch albums
      const albumsResponse = await fetch('/api/albums?userId=admin')
      if (albumsResponse.ok) {
        const albumsData = await albumsResponse.json()
        setAlbums(albumsData || [])
      }

      // Fetch people
      const peopleResponse = await fetch('/api/people')
      if (peopleResponse.ok) {
        const peopleData = await peopleResponse.json()
        setPeople(peopleData || [])
      }

      // Fetch locations
      const locationsResponse = await fetch('/api/places')
      if (locationsResponse.ok) {
        const locationsData = await locationsResponse.json()
        setLocations(locationsData || [])
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Fetch albums on component mount
  const fetchAlbums = useCallback(async () => {
    try {
      const response = await fetch('/api/albums?userId=admin')
      if (response.ok) {
        const albumsData = await response.json()
        setAlbums(albumsData || [])
      }
    } catch (error) {
      console.error('Error fetching albums:', error)
      // Fallback to mock data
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
    }
  }, [])

  // Fetch albums when component mounts
  React.useEffect(() => {
    fetchAlbums()
  }, [fetchAlbums])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    
    const files = Array.from(e.dataTransfer.files)
    const imageFiles = files.filter(file => file.type.startsWith('image/'))
    
    if (imageFiles.length > 0) {
      const newUploadFiles: UploadFile[] = imageFiles.map((file, index) => ({
        id: `upload-${Date.now()}-${index}`,
        file,
        status: 'pending',
        progress: 0,
        preview: URL.createObjectURL(file)
      }))
      
      setUploadFiles(prev => [...prev, ...newUploadFiles])
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const imageFiles = files.filter(file => file.type.startsWith('image/'))
    
    if (imageFiles.length > 0) {
      const newUploadFiles: UploadFile[] = imageFiles.map((file, index) => ({
        id: `upload-${Date.now()}-${index}`,
        file,
        status: 'pending',
        progress: 0,
        preview: URL.createObjectURL(file)
      }))
      
      setUploadFiles(prev => [...prev, ...newUploadFiles])
    }
  }, [])

  const handleFolderSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    // Note: This is a simplified implementation
    // In a real app, you'd need to handle directory uploads more carefully
    const files = Array.from(e.target.files || [])
    const imageFiles = files.filter(file => file.type.startsWith('image/'))
    
    if (imageFiles.length > 0) {
      const newUploadFiles: UploadFile[] = imageFiles.map((file, index) => ({
        id: `upload-${Date.now()}-${index}`,
        file,
        status: 'pending',
        progress: 0,
        preview: URL.createObjectURL(file)
      }))
      
      setUploadFiles(prev => [...prev, ...newUploadFiles])
    }
  }, [])

  const removeFile = useCallback((id: string) => {
    setUploadFiles(prev => {
      const file = prev.find(f => f.id === id)
      if (file?.preview) {
        URL.revokeObjectURL(file.preview)
      }
      return prev.filter(f => f.id !== id)
    })
  }, [])

  const startUpload = useCallback(async () => {
    if (!session) {
      alert('Please log in to upload photos')
      return
    }

    if (uploadFiles.length === 0) return

    const pendingFiles = uploadFiles.filter(f => f.status === 'pending')
    if (pendingFiles.length === 0) return

    setIsUploading(true)

    try {
      // Create FormData for upload
      const formData = new FormData()
      
      // Add files
      pendingFiles.forEach(uploadFile => {
        formData.append('files', uploadFile.file)
      })
      
      // Add upload options
      formData.append('generateThumbnails', generateThumbnails.toString())
      formData.append('extractMetadata', extractMetadata.toString())
      formData.append('deduplicate', uploadSettings.deduplicate.toString())
      formData.append('autoTag', uploadSettings.autoTag.toString())
      
      if (selectedAlbum) {
        formData.append('albumId', selectedAlbum)
      }
      
      if (selectedPeople.length > 0) {
        selectedPeople.forEach(personId => {
          formData.append('personIds', personId)
        })
      }
      
      if (selectedLocation) {
        formData.append('locationId', selectedLocation)
      }
      
      if (selectedTags.length > 0) {
        formData.append('tags', JSON.stringify(selectedTags))
      }
      
      // Add auto-detection options
      formData.append('autoDetectPeople', autoDetectPeople.toString())
      formData.append('autoDetectLocation', autoDetectLocation.toString())
      
      // Update status to uploading
      setUploadFiles(prev => prev.map(f => 
        pendingFiles.some(pf => pf.id === f.id) ? { ...f, status: 'uploading', progress: 0 } : f
      ))

      console.log('🚀 Starting upload of', pendingFiles.length, 'files')

      // Upload to API
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Upload failed' }))
        throw new Error(errorData.error || `Upload failed with status ${response.status}`)
      }

      const result = await response.json()
      console.log('✅ Upload result:', result)
      
      // Update file statuses based on results
      setUploadFiles(prev => prev.map(f => {
        const pendingFile = pendingFiles.find(pf => pf.id === f.id)
        if (!pendingFile) return f

        const uploadResult = result.results?.find((r: any) => 
          r.filename === pendingFile.file.name
        )
        
        if (uploadResult) {
          if (uploadResult.success) {
            return { ...f, status: 'completed', progress: 100 }
          } else {
            return { ...f, status: 'error', error: uploadResult.error || 'Upload failed' }
          }
        }
        
        // If no specific result found, assume success if overall upload was successful
        return { ...f, status: 'completed', progress: 100 }
      }))

      // Show success message
      if (result.summary?.successful > 0) {
        console.log(`✅ Successfully imported ${result.summary.successful} photos`)
        
        // Optional: Show notification or redirect to library
        setTimeout(() => {
          if (confirm('Photos uploaded successfully! Would you like to view them in your library?')) {
            window.location.href = '/dashboard/library'
          }
        }, 1000)
      }

    } catch (error) {
      console.error('❌ Upload error:', error)
      
      // Mark all pending files as error
      setUploadFiles(prev => prev.map(f => 
        pendingFiles.some(pf => pf.id === f.id) 
          ? { ...f, status: 'error', error: error instanceof Error ? error.message : 'Upload failed' }
          : f
      ))
    } finally {
      setIsUploading(false)
    }
  }, [uploadFiles, uploadSettings, selectedAlbum, selectedTags, session, generateThumbnails, extractMetadata, selectedPeople, selectedLocation, autoDetectPeople, autoDetectLocation])

  const clearCompleted = useCallback(() => {
    setUploadFiles(prev => {
      // Revoke object URLs for completed files
      prev.forEach(file => {
        if (file.status === 'completed' && file.preview) {
          URL.revokeObjectURL(file.preview)
        }
      })
      return prev.filter(f => f.status !== 'completed')
    })
  }, [])

  const pendingCount = uploadFiles.filter(f => f.status === 'pending').length
  const uploadingCount = uploadFiles.filter(f => f.status === 'uploading').length
  const processingCount = uploadFiles.filter(f => f.status === 'processing').length
  const completedCount = uploadFiles.filter(f => f.status === 'completed').length
  const errorCount = uploadFiles.filter(f => f.status === 'error').length

  if (status === 'loading') {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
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
            <p className="text-gray-600 dark:text-gray-400">Please log in to upload photos.</p>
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
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Upload Photos</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Import photos and organize them with albums, people, and locations
            </p>
          </div>
          <div className="flex space-x-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/dashboard/library'}
            >
              <ImageIcon className="h-4 w-4 mr-2" />
              Go to Library
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/dashboard/albums'}
            >
              <FolderOpen className="h-4 w-4 mr-2" />
              Go to Albums
            </Button>
          </div>
        </div>

        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragOver
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Drop photos here or click to browse
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Support for JPEG, PNG, GIF, WebP, and HEIC formats
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => document.getElementById('file-input')?.click()}>
              <ImageIcon className="h-4 w-4 mr-2" />
              Select Files
            </Button>
            <Button variant="outline" onClick={() => document.getElementById('folder-input')?.click()}>
              <FolderOpen className="h-4 w-4 mr-2" />
              Select Folder
            </Button>
          </div>
          
          <input
            id="file-input"
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            id="folder-input"
            type="file"
            multiple
            accept="image/*"
            onChange={handleFolderSelect}
            className="hidden"
            {...({ webkitdirectory: "" } as any)}
          />
        </div>

        {/* Upload Settings */}
        {uploadFiles.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Upload Settings</h3>
            
            {/* Album Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Add to Album (Optional)
              </label>
              <select
                value={selectedAlbum}
                onChange={(e) => setSelectedAlbum(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">No album</option>
                {albums.map((album) => (
                  <option key={album.id} value={album.id}>
                    {album.title} ({album.photoCount} photos)
                  </option>
                ))}
              </select>
            </div>

            {/* People Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tag People (Optional)
              </label>
              <div className="space-y-2">
                {people.map((person) => (
                  <label key={person.id} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedPeople.includes(person.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPeople([...selectedPeople, person.id])
                        } else {
                          setSelectedPeople(selectedPeople.filter(id => id !== person.id))
                        }
                      }}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      {person.name} ({person.photoCount} photos)
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Location Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Set Location (Optional)
              </label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">No location</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name} {location.city && `(${location.city})`}
                  </option>
                ))}
              </select>
            </div>

            {/* Processing Options */}
            <div className="grid grid-cols-2 gap-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={autoDetectPeople}
                  onChange={(e) => setAutoDetectPeople(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  Auto-detect people in photos
                </span>
              </label>
              
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={autoDetectLocation}
                  onChange={(e) => setAutoDetectLocation(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  Auto-detect location from GPS
                </span>
              </label>
              
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={extractMetadata}
                  onChange={(e) => setExtractMetadata(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  Extract EXIF metadata
                </span>
              </label>
              
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={generateThumbnails}
                  onChange={(e) => setGenerateThumbnails(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  Generate thumbnails
                </span>
              </label>
            </div>

            {/* Upload Button */}
            <Button
              onClick={startUpload}
              disabled={pendingCount === 0 || isUploading || !session}
              className="w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Start Upload
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
