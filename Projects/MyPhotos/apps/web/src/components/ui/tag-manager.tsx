'use client'

import { useState, useEffect } from 'react'
import { Button } from '@myphotos/ui'
import { 
  Tag, 
  Plus, 
  X, 
  Edit3, 
  Save, 
  Trash2,
  Search
} from 'lucide-react'

interface TagData {
  id: string
  name: string
  color: string
  photoCount: number
  createdAt: string
}

interface TagManagerProps {
  isOpen: boolean
  onClose: () => void
}

export function TagManager({ isOpen, onClose }: TagManagerProps) {
  const [tags, setTags] = useState<TagData[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingTag, setEditingTag] = useState<string | null>(null)
  const [newTag, setNewTag] = useState({ name: '', color: '#6B7280' })
  const [editData, setEditData] = useState({ name: '', color: '' })

  // Fetch tags
  useEffect(() => {
    if (!isOpen) return

    const fetchTags = async () => {
      setLoading(true)
      try {
        const response = await fetch(`/api/tags?search=${encodeURIComponent(searchQuery)}`)
        
        if (response.ok) {
          const data = await response.json()
          setTags(data.tags || [])
        } else {
          console.error('Failed to fetch tags')
        }
      } catch (error) {
        console.error('Error fetching tags:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTags()
  }, [isOpen, searchQuery])

  // Create new tag
  const handleCreateTag = async () => {
    if (!newTag.name.trim()) return

    try {
      const response = await fetch('/api/tags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newTag)
      })

      if (response.ok) {
        const createdTag = await response.json()
        setTags(prev => [createdTag, ...prev])
        setNewTag({ name: '', color: '#6B7280' })
        setShowCreateForm(false)
        console.log('✅ Tag created successfully')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create tag')
      }
    } catch (error) {
      console.error('Error creating tag:', error)
      alert('Failed to create tag')
    }
  }

  // Update tag
  const handleUpdateTag = async (tagId: string) => {
    try {
      const response = await fetch(`/api/tags/${tagId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editData)
      })

      if (response.ok) {
        const updatedTag = await response.json()
        setTags(prev => prev.map(tag => 
          tag.id === tagId ? { ...tag, ...updatedTag } : tag
        ))
        setEditingTag(null)
        console.log('✅ Tag updated successfully')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update tag')
      }
    } catch (error) {
      console.error('Error updating tag:', error)
      alert('Failed to update tag')
    }
  }

  // Delete tag
  const handleDeleteTag = async (tagId: string, tagName: string) => {
    if (!confirm(`Are you sure you want to delete the tag "${tagName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await fetch(`/api/tags/${tagId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setTags(prev => prev.filter(tag => tag.id !== tagId))
        console.log('✅ Tag deleted successfully')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete tag')
      }
    } catch (error) {
      console.error('Error deleting tag:', error)
      alert('Failed to delete tag')
    }
  }

  // Start editing
  const startEditing = (tag: TagData) => {
    setEditingTag(tag.id)
    setEditData({ name: tag.name, color: tag.color })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Manage Tags
            </h2>
            <Button variant="ghost" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {/* Search and Create */}
          <div className="space-y-4 mb-6">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            {/* Create Tag Button */}
            {!showCreateForm ? (
              <Button onClick={() => setShowCreateForm(true)} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Create New Tag
              </Button>
            ) : (
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                <div className="flex items-center space-x-3 mb-3">
                  <input
                    type="text"
                    placeholder="Tag name"
                    value={newTag.name}
                    onChange={(e) => setNewTag(prev => ({ ...prev, name: e.target.value }))}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                  <input
                    type="color"
                    value={newTag.color}
                    onChange={(e) => setNewTag(prev => ({ ...prev, color: e.target.value }))}
                    className="w-12 h-10 border border-gray-300 dark:border-gray-600 rounded-md"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Button onClick={handleCreateTag} size="sm">
                    <Save className="h-4 w-4 mr-2" />
                    Create
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      setShowCreateForm(false)
                      setNewTag({ name: '', color: '#6B7280' })
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Tags List */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600 dark:text-gray-400">Loading tags...</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    {editingTag === tag.id ? (
                      <>
                        <input
                          type="text"
                          value={editData.name}
                          onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
                          className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        />
                        <input
                          type="color"
                          value={editData.color}
                          onChange={(e) => setEditData(prev => ({ ...prev, color: e.target.value }))}
                          className="w-8 h-8 border border-gray-300 dark:border-gray-600 rounded"
                        />
                      </>
                    ) : (
                      <>
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: tag.color }}
                        />
                        <span className="font-medium text-gray-900 dark:text-white">
                          {tag.name}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          ({tag.photoCount} photos)
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {editingTag === tag.id ? (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleUpdateTag(tag.id)}
                        >
                          <Save className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingTag(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing(tag)}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTag(tag.id, tag.name)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {tags.length === 0 && !loading && (
                <div className="text-center py-8">
                  <Tag className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No tags found</h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {searchQuery ? 'Try a different search term' : 'Create your first tag to get started'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
