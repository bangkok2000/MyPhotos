'use client'

import { useState, useEffect } from 'react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  Share2, 
  Users, 
  Lock, 
  Globe, 
  Link, 
  Copy,
  MessageSquare,
  Calendar,
  Eye,
  EyeOff,
  Settings,
  Trash2,
  Plus,
  Search,
  Filter,
  X,
  Save
} from 'lucide-react'

interface ShareLink {
  id: string
  title: string
  description: string
  url: string
  accessLevel: 'public' | 'private' | 'restricted'
  permissions: {
    view: boolean
    download: boolean
    comment: boolean
    share: boolean
  }
  expiresAt?: string
  createdAt: string
  views: number
  isActive: boolean
}

interface Comment {
  id: string
  photoId: string
  userId: string
  userName: string
  content: string
  createdAt: string
  isEdited: boolean
  }

interface CreateShareLinkModalProps {
  onClose: () => void
  onSubmit: (formData: any) => void
}

function CreateShareLinkModal({ onClose, onSubmit }: CreateShareLinkModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    accessLevel: 'public',
    permissions: {
      view: true,
      download: false,
      comment: false,
      share: false
    },
    expiresAt: '',
    password: ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      alert('Please enter a title for your share link')
      return
    }
    
    const shareData = {
      ...formData,
      url: `https://myphotos.app/share/${formData.title.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`
    }
    
    onSubmit(shareData)
  }

  const handleChange = (field: string, value: any) => {
    if (field.startsWith('permissions.')) {
      const permissionKey = field.split('.')[1]
      setFormData(prev => ({
        ...prev,
        permissions: {
          ...prev.permissions,
          [permissionKey]: value
        }
      }))
    } else {
      setFormData(prev => ({ ...prev, [field]: value }))
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Create Share Link</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <span className="sr-only">Close</span>
            ×
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Enter share link title..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description (Optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Enter description..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Access Level
            </label>
            <select
              value={formData.accessLevel}
              onChange={(e) => handleChange('accessLevel', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="public">Public - Anyone with link can access</option>
              <option value="restricted">Restricted - Limited access with password</option>
              <option value="private">Private - Only you can access</option>
            </select>
          </div>

          {formData.accessLevel === 'restricted' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Password (Optional)
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Enter password for restricted access..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Expiration Date (Optional)
            </label>
            <input
              type="date"
              value={formData.expiresAt}
              onChange={(e) => handleChange('expiresAt', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Permissions
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.permissions.view}
                  onChange={(e) => handleChange('permissions.view', e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-gray-900 dark:text-gray-300">View photos</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.permissions.download}
                  onChange={(e) => handleChange('permissions.download', e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-gray-900 dark:text-gray-300">Download photos</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.permissions.comment}
                  onChange={(e) => handleChange('permissions.comment', e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-gray-900 dark:text-gray-300">Add comments</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.permissions.share}
                  onChange={(e) => handleChange('permissions.share', e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="ml-2 text-sm text-gray-900 dark:text-gray-300">Share with others</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              <Plus className="h-4 w-4 mr-2" />
              Create Share Link
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface EditShareLinkModalProps {
  link: ShareLink
  onClose: () => void
  onSave: (linkData: Partial<ShareLink>) => void
  onDelete: () => void
}

function EditShareLinkModal({ link, onClose, onSave, onDelete }: EditShareLinkModalProps) {
  const [formData, setFormData] = useState({
    title: link.title,
    description: link.description,
    accessLevel: link.accessLevel,
    permissions: { ...link.permissions },
    expiresAt: link.expiresAt || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      alert('Please enter a title for your share link')
      return
    }
    onSave(formData)
  }

  const handlePermissionChange = (permission: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permission]: checked
      }
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Edit Share Link: {link.title}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-5 w-5 text-gray-500" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="edit-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              id="edit-title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>

          <div>
            <label htmlFor="edit-description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description (Optional)
            </label>
            <textarea
              id="edit-description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Access Level
            </label>
            <div className="space-y-2">
              {['public', 'private', 'restricted'].map((level) => (
                <label key={level} className="flex items-center">
                  <input
                    type="radio"
                    name="accessLevel"
                    value={level}
                    checked={formData.accessLevel === level}
                    onChange={(e) => setFormData(prev => ({ ...prev, accessLevel: e.target.value as any }))}
                    className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-900 dark:text-gray-300 capitalize">{level}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Permissions
            </label>
            <div className="space-y-2">
              {Object.entries(formData.permissions).map(([permission, checked]) => (
                <label key={permission} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => handlePermissionChange(permission, e.target.checked)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-900 dark:text-gray-300 capitalize">
                    {permission === 'view' ? 'View photos' :
                     permission === 'download' ? 'Download photos' :
                     permission === 'comment' ? 'Add comments' :
                     permission === 'share' ? 'Share with others' : permission}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="edit-expires" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Expires At (Optional)
            </label>
            <input
              type="datetime-local"
              id="edit-expires"
              value={formData.expiresAt}
              onChange={(e) => setFormData(prev => ({ ...prev, expiresAt: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between space-x-3 pt-4">
            <Button 
              type="button" 
              variant="outline"
              onClick={onDelete}
              className="text-red-600 hover:text-red-700 border-red-300 hover:border-red-400"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Link
            </Button>
            <div className="flex space-x-3">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function SharePage() {
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedLink, setSelectedLink] = useState<ShareLink | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterAccess, setFilterAccess] = useState<string>('all')

  // Mock data for demonstration
  useEffect(() => {
    setShareLinks([
      {
        id: '1',
        title: 'Family Vacation Photos',
        description: 'Photos from our summer trip to Hawaii',
        url: 'https://myphotos.app/share/family-vacation-2024',
        accessLevel: 'restricted',
        permissions: {
          view: true,
          download: false,
          comment: true,
          share: false
        },
        expiresAt: '2024-12-31',
        createdAt: '2024-08-01',
        views: 45,
        isActive: true
      },
      {
        id: '2',
        title: 'Wedding Collection',
        description: 'Our special day captured in photos',
        url: 'https://myphotos.app/share/wedding-2024',
        accessLevel: 'public',
        permissions: {
          view: true,
          download: true,
          comment: true,
          share: true
        },
        createdAt: '2024-07-15',
        views: 156,
        isActive: true
      },
      {
        id: '3',
        title: 'Work Project Photos',
        description: 'Documentation photos for client project',
        url: 'https://myphotos.app/share/work-project-2024',
        accessLevel: 'private',
        permissions: {
          view: true,
          download: false,
          comment: false,
          share: false
        },
        expiresAt: '2024-09-30',
        createdAt: '2024-08-05',
        views: 12,
        isActive: true
      }
    ])

    setComments([
      {
        id: '1',
        photoId: 'photo1',
        userId: 'user1',
        userName: 'Sarah Johnson',
        content: 'Beautiful sunset! Where was this taken?',
        createdAt: '2024-08-10T14:30:00Z',
        isEdited: false
      },
      {
        id: '2',
        photoId: 'photo1',
        userId: 'user2',
        userName: 'Mike Chen',
        content: 'Thanks for sharing these amazing photos!',
        createdAt: '2024-08-10T15:45:00Z',
        isEdited: false
      }
    ])
  }, [])

  const createShareLink = async (formData: any) => {
    try {
      const response = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      
      if (response.ok) {
        const { shareLink } = await response.json()
        setShareLinks(prev => [shareLink, ...prev])
        setShowCreateForm(false)
        alert('Share link created successfully!')
      } else {
        throw new Error('Failed to create share link')
      }
    } catch (error) {
      console.error('Error creating share link:', error)
      alert('Failed to create share link. Please try again.')
    }
  }

  const copyToClipboard = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      alert('Link copied to clipboard!')
    } catch (error) {
      console.error('Failed to copy to clipboard:', error)
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement('textarea')
      textArea.value = url
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      alert('Link copied to clipboard!')
    }
  }

  const toggleLinkStatus = (linkId: string) => {
    const link = shareLinks.find(l => l.id === linkId)
    if (!link) return
    
    const action = link.isActive ? 'deactivate' : 'activate'
    if (confirm(`Are you sure you want to ${action} the share link "${link.title}"?`)) {
      setShareLinks(prev => 
        prev.map(link => 
          link.id === linkId 
            ? { ...link, isActive: !link.isActive }
            : link
        )
      )
      alert(`Share link ${action}d successfully!`)
    }
  }

  const deleteLink = (linkId: string) => {
    const link = shareLinks.find(l => l.id === linkId)
    if (!link) return
    
    if (confirm(`Are you sure you want to permanently delete the share link "${link.title}"? This action cannot be undone.`)) {
      setShareLinks(prev => prev.filter(link => link.id !== linkId))
      alert('Share link deleted successfully!')
    }
  }

  const filteredLinks = shareLinks.filter(link => {
    const matchesSearch = link.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         link.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = filterAccess === 'all' || link.accessLevel === filterAccess
    return matchesSearch && matchesFilter
  })

  const getAccessLevelIcon = (level: string) => {
    switch (level) {
      case 'public':
        return <Globe className="h-4 w-4 text-green-600" />
      case 'restricted':
        return <Users className="h-4 w-4 text-yellow-600" />
      case 'private':
        return <Lock className="h-4 w-4 text-red-600" />
      default:
        return <Lock className="h-4 w-4 text-gray-600" />
    }
  }

  const getAccessLevelColor = (level: string) => {
    switch (level) {
      case 'public':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'restricted':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'private':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Share & Collaborate
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Share photos securely and collaborate with others
            </p>
          </div>
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Share Link
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Share2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Links</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {shareLinks.filter(l => l.isActive).length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <Eye className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Views</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {shareLinks.reduce((sum, link) => sum + link.views, 0)}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <MessageSquare className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Comments</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {comments.length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <Users className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Collaborators</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">12</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search share links..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={filterAccess}
                onChange={(e) => setFilterAccess(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="all">All Access Levels</option>
                <option value="public">Public</option>
                <option value="restricted">Restricted</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>
        </div>

        {/* Share Links List */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Share Links ({filteredLinks.length})
          </h2>
          
          {filteredLinks.map((link) => (
            <div key={link.id} className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                      {link.title}
                    </h3>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getAccessLevelColor(link.accessLevel)}`}>
                      {getAccessLevelIcon(link.accessLevel)}
                      <span className="ml-1 capitalize">{link.accessLevel}</span>
                    </span>
                    {link.expiresAt && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                        <Calendar className="h-3 w-3 mr-1" />
                        Expires {new Date(link.expiresAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-400 mb-3">
                    {link.description}
                  </p>
                  
                  <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400 mb-4">
                    <span>Created {new Date(link.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{link.views} views</span>
                    <span>•</span>
                    <span className="flex items-center space-x-1">
                      {link.permissions.view && <Eye className="h-3 w-3" />}
                      {link.permissions.download && <span>⬇</span>}
                      {link.permissions.comment && <MessageSquare className="h-3 w-3" />}
                      {link.permissions.share && <Share2 className="h-3 w-3" />}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={link.url}
                      readOnly
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(link.url)}
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      Copy
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(link.url, '_blank')}
                    >
                      <Link className="h-4 w-4 mr-1" />
                      Open
                    </Button>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-4">
                  <Button
                    variant={link.isActive ? "outline" : "default"}
                    size="sm"
                    onClick={() => toggleLinkStatus(link.id)}
                  >
                    {link.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedLink(link)}
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteLink(link.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Comments */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Recent Comments
          </h2>
          
          <div className="space-y-4">
            {comments.map((comment) => (
              <div key={comment.id} className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                    {comment.userName.charAt(0)}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {comment.userName}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </span>
                    {comment.isEdited && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">(edited)</span>
                    )}
                  </div>
                  <p className="text-gray-700 dark:text-gray-300">
                    {comment.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Create Share Link Modal */}
        {showCreateForm && (
          <CreateShareLinkModal 
            onClose={() => setShowCreateForm(false)}
            onSubmit={createShareLink}
          />
        )}

        {/* Edit Share Link Modal */}
        {selectedLink && (
          <EditShareLinkModal 
            link={selectedLink}
            onClose={() => setSelectedLink(null)}
            onSave={(linkData) => {
              setShareLinks(prev => 
                prev.map(link => 
                  link.id === selectedLink.id 
                    ? { ...link, ...linkData }
                    : link
                )
              )
              setSelectedLink(null)
              alert('Share link updated successfully!')
            }}
            onDelete={() => {
              deleteLink(selectedLink.id)
              setSelectedLink(null)
            }}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
