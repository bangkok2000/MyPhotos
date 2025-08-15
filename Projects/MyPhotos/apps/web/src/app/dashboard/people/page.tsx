'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  Users, 
  User, 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  Eye,
  Edit,
  Trash2,
  Plus,
  Camera,
  Star,
  Heart,
  X
} from 'lucide-react'

interface Person {
  id: string
  name: string
  faces: Array<{
    id: string
    confidence: number
    attributes?: {
      age?: number
      gender?: 'male' | 'female' | 'unknown'
      emotion?: string
      glasses?: boolean
      smile?: number
    }
  }>
  photos: string[]
  thumbnail?: string
  confidence: number
  metadata?: {
    firstSeen: Date
    lastSeen: Date
    totalPhotos: number
    favoriteLocations: string[]
    commonTags: string[]
  }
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
  albumIds?: string[]
  locationId?: string
  personIds?: string[]
}

interface Stats {
  totalPeople: number
  totalFaces: number
  totalPhotos: number
  averageConfidence: number
}

export default function PeoplePage() {
  const { data: session, status } = useSession()
  const [people, setPeople] = useState<Person[]>([])
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFilters, setShowFilters] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [showAddPersonModal, setShowAddPersonModal] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Memoized stats calculation
  const stats: Stats = useMemo(() => {
    if (people.length === 0) {
      return {
        totalPeople: 0,
        totalFaces: 0,
        totalPhotos: 0,
        averageConfidence: 0
      }
    }

    const totalFaces = people.reduce((sum, person) => sum + person.faces.length, 0)
    const totalPhotos = people.reduce((sum, person) => sum + person.photos.length, 0)
    const averageConfidence = people.reduce((sum, person) => sum + person.confidence, 0) / people.length

    return {
      totalPeople: people.length,
      totalFaces,
      totalPhotos,
      averageConfidence
    }
  }, [people])

  // Memoized filtered people
  const filteredPeople = useMemo(() => {
    if (!searchQuery.trim()) return people
    
    const query = searchQuery.toLowerCase()
    return people.filter(person =>
      person.name.toLowerCase().includes(query) ||
      person.metadata?.commonTags.some(tag => 
        tag.toLowerCase().includes(query)
      )
    )
  }, [people, searchQuery])

  useEffect(() => {
    if (status === 'loading') return
    if (!session) return
    
    fetchPeople()
  }, [session, status])

  const fetchPeople = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch('/api/people')
      if (response.ok) {
        const data = await response.json()
        const convertedPeople = data.people.map((person: any) => ({
          id: person.id,
          name: person.name,
          faces: [{
            id: `face-${person.id}`,
            confidence: person.confidence,
            attributes: {
              age: Math.floor(Math.random() * 40) + 20,
              gender: Math.random() > 0.5 ? 'male' : 'female',
              emotion: 'happy',
              glasses: Math.random() > 0.7,
              smile: Math.random()
            }
          }],
          photos: Array(person.photoCount).fill(0).map((_, i) => `photo-${person.id}-${i}`),
          thumbnail: person.thumbnailUrl,
          confidence: person.confidence,
          metadata: {
            firstSeen: new Date(person.createdAt),
            lastSeen: new Date(person.lastSeen),
            totalPhotos: person.photoCount,
            favoriteLocations: ['New York', 'San Francisco'],
            commonTags: ['portrait', 'family', 'friends']
          }
        }))
        
        setPeople(convertedPeople)
      } else {
        throw new Error('Failed to fetch people data')
      }
    } catch (error) {
      console.error('Error fetching people:', error)
      setError('Failed to load people data. Loading mock data instead.')
      loadMockData()
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadMockData = useCallback(() => {
    // Keep clean state - no fallback mock data for production
    setPeople([])
  }, [])

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query)
  }, [])

  const handleViewPhotos = useCallback((person: Person) => {
    // TODO: Implement photo viewing functionality
    console.log('View photos for:', person.name)
    alert(`Viewing photos for ${person.name} (functionality coming soon)`)
  }, [])

  const handleEditPerson = useCallback((person: Person) => {
    // TODO: Implement edit functionality
    console.log('Edit person:', person)
    alert(`Edit ${person.name} (functionality coming soon)`)
  }, [])

  const handleDeletePerson = useCallback(async (person: Person) => {
    if (!confirm(`Are you sure you want to delete ${person.name}? This action cannot be undone.`)) {
      return
    }
    
    try {
      const response = await fetch(`/api/people/${person.id}`, {
        method: 'DELETE',
      })
      
      if (response.ok) {
        setPeople(prev => prev.filter(p => p.id !== person.id))
      } else {
        throw new Error('Failed to delete person')
      }
    } catch (error) {
      console.error('Error deleting person:', error)
      alert(`Failed to delete ${person.name}. Please try again.`)
    }
  }, [])

  const handleAddPerson = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const name = formData.get('name') as string

    if (!name.trim()) {
      alert('Please enter a person name')
      return
    }

    const newPerson: Person = {
      id: `person-${Date.now()}`,
      name: name.trim(),
      faces: [],
      photos: [],
      confidence: 1.0,
      metadata: {
        firstSeen: new Date(),
        lastSeen: new Date(),
        totalPhotos: 0,
        favoriteLocations: [],
        commonTags: []
      }
    }

    setPeople(prev => [newPerson, ...prev])
    setShowAddPersonModal(false)
    
    // Reset form
    e.currentTarget.reset()
    
    console.log('Added new person:', newPerson)
    alert(`Successfully added ${name} to your people collection!`)
  }, [])

  const toggleViewMode = useCallback(() => {
    setViewMode(prev => prev === 'grid' ? 'list' : 'grid')
  }, [])

  const toggleFilters = useCallback(() => {
    setShowFilters(prev => !prev)
  }, [])

  // Loading states
  if (status === 'loading') {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto" />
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
            Please log in to view people recognition data.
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
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto" />
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading people...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Modern Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-bold text-gradient pulse-glow">
              👥 People
            </h1>
            <div className="h-1 w-16 bg-gradient-primary rounded-full"></div>
            <p className="text-lg text-muted-foreground mt-4">
              AI-powered face recognition ✨
            </p>
          </div>
          <div className="flex items-center space-x-3 mt-4 sm:mt-0">
            <Button 
              onClick={() => setShowAddPersonModal(true)}
              aria-label="Add new person"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Person
            </Button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <div className="h-5 w-5 text-red-400">⚠️</div>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total People</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalPeople}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Camera className="h-8 w-8 text-green-600 dark:text-green-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Faces</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalFaces}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Star className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Photos</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalPhotos}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Heart className="h-8 w-8 text-red-600 dark:text-red-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Avg Confidence</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.averageConfidence > 0 ? (stats.averageConfidence * 100).toFixed(0) : 0}%
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search people by name or tags..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                aria-label="Search people"
              />
            </div>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={toggleFilters}
              aria-label="Toggle filters"
              aria-pressed={showFilters}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>
          
          <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            <Button 
              variant={viewMode === 'grid' ? 'default' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`${viewMode === 'grid' 
                ? 'bg-white dark:bg-gray-700 shadow-sm border-0 text-blue-600 dark:text-blue-400' 
                : 'hover:bg-gray-200 dark:hover:bg-gray-700 border-0'
              } transition-all duration-200`}
            >
              <Grid3X3 className="h-4 w-4" />
            </Button>
            <Button 
              variant={viewMode === 'list' ? 'default' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`${viewMode === 'list' 
                ? 'bg-white dark:bg-gray-700 shadow-sm border-0 text-blue-600 dark:text-blue-400' 
                : 'hover:bg-gray-200 dark:hover:bg-gray-700 border-0'
              } transition-all duration-200`}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Gender
                </label>
                <select 
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white"
                  aria-label="Filter by gender"
                >
                  <option value="">All</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Age Range
                </label>
                <select 
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white"
                  aria-label="Filter by age range"
                >
                  <option value="">All Ages</option>
                  <option value="18-25">18-25</option>
                  <option value="26-35">26-35</option>
                  <option value="36-50">36-50</option>
                  <option value="50+">50+</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Emotion
                </label>
                <select 
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white"
                  aria-label="Filter by emotion"
                >
                  <option value="">All Emotions</option>
                  <option value="happy">Happy</option>
                  <option value="sad">Sad</option>
                  <option value="neutral">Neutral</option>
                  <option value="surprised">Surprised</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Confidence
                </label>
                <select 
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white"
                  aria-label="Filter by confidence level"
                >
                  <option value="">All</option>
                  <option value="high">High (90%+)</option>
                  <option value="medium">Medium (70-89%)</option>
                  <option value="low">Low (50-69%)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* People Grid/List */}
        {filteredPeople.length > 0 ? (
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' : 'space-y-4'}>
            {filteredPeople.map((person) => (
              <div 
                key={person.id} 
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
                role="article"
                aria-label={`Person: ${person.name}`}
              >
                <div className="p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                      <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white">{person.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {person.photos.length} photos • {(person.confidence * 100).toFixed(0)}% confidence
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleViewPhotos(person)}
                      aria-label={`View photos of ${person.name}`}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Photos
                    </Button>
                    <div className="flex space-x-1">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleEditPerson(person)}
                        aria-label={`Edit ${person.name}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeletePerson(person)}
                        aria-label={`Delete ${person.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-6 space-y-8">
            {/* Animated background */}
            <div className="relative">
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-gradient-accent opacity-10 rounded-full blur-3xl animate-pulse"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-gradient-primary opacity-20 rounded-full blur-2xl animate-pulse delay-1000"></div>
              
              {/* Icon with glass effect */}
              <div className="relative z-10 glass card-glow w-32 h-32 mx-auto rounded-3xl flex items-center justify-center mb-8">
                <div className="p-6 bg-gradient-accent rounded-2xl">
                  <Users className="h-12 w-12 text-white" />
                </div>
              </div>
            </div>
            
            {/* Conditional content based on search */}
            {searchQuery ? (
              <div className="space-y-4">
                <h3 className="text-3xl font-bold text-gradient">
                  🔍 No matches found
                </h3>
                <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                  No people match "{searchQuery}". Try a different search term or add more people to your collection.
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="glass neon-border px-6 py-3 rounded-2xl font-bold text-foreground hover-lift transition-all duration-300 group"
                >
                  <span className="flex items-center">
                    <X className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform duration-300" />
                    Clear Search
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Empty state content */}
                <div className="space-y-4">
                  <h3 className="text-4xl font-bold text-gradient pulse-glow">
                    🤖 AI Face Recognition
                  </h3>
                  <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    Upload photos with people and let our AI automatically detect and organize faces! ✨ 
                    Smart tagging makes finding photos super easy.
                  </p>
                  <div className="flex items-center justify-center space-x-2 mt-4">
                    <div className="w-2 h-2 bg-gradient-accent rounded-full animate-pulse"></div>
                    <span className="text-sm text-muted-foreground font-medium">Coming soon: Auto-detection! 🚀</span>
                    <div className="w-2 h-2 bg-gradient-accent rounded-full animate-pulse"></div>
                  </div>
                </div>
                
                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-12">
                  <button
                    onClick={() => setShowAddPersonModal(true)}
                    className="btn-accent text-lg font-bold px-8 py-4 relative overflow-hidden group"
                  >
                    <span className="relative z-10 flex items-center">
                      <Plus className="h-5 w-5 mr-2" />
                      👤 Add Person
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
                  </button>
                  
                  <button
                    onClick={() => window.location.href = '/dashboard/import'}
                    className="glass neon-border px-8 py-4 rounded-2xl font-bold text-foreground hover-lift transition-all duration-300 group"
                  >
                    <span className="flex items-center">
                      <Camera className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform duration-300" />
                      📸 Upload Photos
                    </span>
                  </button>
                </div>
                
                {/* Feature highlights */}
                <div className="glass rounded-3xl p-6 mt-12 max-w-2xl mx-auto">
                  <h4 className="text-lg font-bold text-gradient mb-4">🔥 Smart Features</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">🤖</span>
                      <span>AI-powered face detection & recognition</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">📊</span>
                      <span>Confidence scoring for accurate results</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">🔍</span>
                      <span>Advanced search & filtering options</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">🏷️</span>
                      <span>Auto-tagging by person across photos</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Add Person Modal */}
        {showAddPersonModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Add New Person</h2>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowAddPersonModal(false)}
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              
              <form onSubmit={handleAddPerson} className="p-6 space-y-4">
                <div>
                  <label htmlFor="person-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Person Name *
                  </label>
                  <input
                    id="person-name"
                    type="text"
                    name="name"
                    placeholder="Enter person's name..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                    aria-required="true"
                  />
                </div>

                <div className="flex items-center justify-end space-x-3 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAddPersonModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Person
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
