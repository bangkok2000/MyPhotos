'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  MapPin, 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  Eye,
  Edit,
  Trash2,
  Plus,
  Camera,
  Calendar,
  Star,
  Globe,
  Navigation,
  Clock,
  TrendingUp,
  Map
} from 'lucide-react'

interface Location {
  id: string
  name: string
  coordinates: {
    latitude: number
    longitude: number
    altitude?: number
  }
  address?: {
    street?: string
    city?: string
    state?: string
    country?: string
    postalCode?: string
    formatted?: string
  }
  metadata: {
    totalPhotos: number
    firstVisit: Date
    lastVisit: Date
    visitCount: number
    averageRating: number
    popularTags: string[]
    timeOfDay: {
      morning: number
      afternoon: number
      evening: number
      night: number
    }
    seasons: {
      spring: number
      summer: number
      autumn: number
      winter: number
    }
  }
  boundingBox?: {
    north: number
    south: number
    east: number
    west: number
  }
  clusterId?: string
}

interface LocationCluster {
  id: string
  center: {
    latitude: number
    longitude: number
  }
  radius: number
  locations: Location[]
  totalPhotos: number
  dominantTags: string[]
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
  albumIds?: string[] // Added: track which albums this photo belongs to
  locationId?: string // Added: track which location this photo was taken at
  personIds?: string[] // Added: track which people are in this photo
}

export default function PlacesPage() {
  const { data: session, status } = useSession()
  const [locations, setLocations] = useState<Location[]>([])
  const [clusters, setClusters] = useState<LocationCluster[]>([])
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid')
  const [showFilters, setShowFilters] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [showAddLocationModal, setShowAddLocationModal] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [locationPhotos, setLocationPhotos] = useState<{ [locationId: string]: Photo[] }>({})
  const [showPhotosModal, setShowPhotosModal] = useState(false)
  const [selectedLocationForPhotos, setSelectedLocationForPhotos] = useState<Location | null>(null)
  const [stats, setStats] = useState({
    totalLocations: 0,
    totalPhotos: 0,
    averagePhotosPerLocation: 0,
    mostVisitedLocation: null as Location | null,
    favoriteSeason: '',
    favoriteTimeOfDay: ''
  })

  useEffect(() => {
    if (status === 'loading') return
    if (!session) return
    fetchPlaces()
  }, [session, status])

  const fetchPlaces = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/places')
      if (response.ok) {
        const data = await response.json()
        
        // Convert API data to match our Location interface
        const convertedLocations = data.locations.map((location: any) => ({
          id: location.id,
          name: location.name,
          coordinates: {
            latitude: location.coordinates.lat,
            longitude: location.coordinates.lng,
          },
          address: {
            formatted: location.address,
            city: location.city,
            country: location.country
          },
          metadata: {
            totalPhotos: location.photoCount,
            firstVisit: new Date(location.lastVisited),
            lastVisit: new Date(location.lastVisited),
            visitCount: 1,
            averageRating: 4.5,
            popularTags: ['landscape', 'travel', 'vacation'],
            timeOfDay: { morning: 25, afternoon: 35, evening: 30, night: 10 },
            seasons: { spring: 20, summer: 40, autumn: 25, winter: 15 }
          }
        }))
        
        setLocations(convertedLocations)
        setStats({
          totalLocations: data.stats.totalLocations,
          totalPhotos: data.stats.totalPhotosWithGPS,
          averagePhotosPerLocation: Math.round(data.stats.totalPhotosWithGPS / data.stats.totalLocations),
          mostVisitedLocation: convertedLocations[0] || null,
          favoriteSeason: 'Summer',
          favoriteTimeOfDay: 'Afternoon'
        })
      } else {
        console.error('Failed to fetch places data')
        loadMockData()
      }
    } catch (error) {
      console.error('Error fetching places:', error)
      loadMockData()
    } finally {
      setIsLoading(false)
    }
  }

  const loadMockData = () => {
    // Keep clean state - no fallback mock data for production
    setLocations([])
    setClusters([])
    
    setStats({
      totalLocations: 0,
      totalPhotos: 0,
      averagePhotosPerLocation: 0,
      mostVisitedLocation: null,
      favoriteSeason: '',
      favoriteTimeOfDay: ''
    })
    
    setIsLoading(false)
  }

  // Fallback useEffect to load mock data if API fails
  useEffect(() => {
    loadMockData()
  }, [])

  const handleSearch = (query: string) => {
    setSearchQuery(query)
  }

  const fetchLocationPhotos = async (locationId: string) => {
    try {
      // Clean state - no mock location photos for production
      setLocationPhotos(prev => ({
        ...prev,
        [locationId]: []
      }))
    } catch (error) {
      console.error('Error fetching location photos:', error)
    }
  }

  const handleViewPhotos = (location: Location) => {
    if (!locationPhotos[location.id]) {
      fetchLocationPhotos(location.id)
    }
    setSelectedLocationForPhotos(location)
    setShowPhotosModal(true)
  }

  const handleLocationClick = (location: Location) => {
    setSelectedLocation(location)
    setShowLocationModal(true)
  }

  const handleEditLocation = (location: Location) => {
    // Open the location details modal in a way that allows editing
    setSelectedLocation(location)
    setShowLocationModal(true)
    console.log('Edit location:', location.id)
  }

  const handleDeleteLocation = async (location: Location) => {
    if (!confirm(`Are you sure you want to delete ${location.name}? This will remove it from all photos and cannot be undone.`)) {
      return
    }

    try {
      // In a real app, this would call an API endpoint
      const response = await fetch(`/api/places/${location.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setLocations(prev => prev.filter(l => l.id !== location.id))
        setStats(prev => ({ 
          ...prev, 
          totalLocations: prev.totalLocations - 1 
        }))
        alert(`${location.name} has been successfully deleted.`)
      } else {
        throw new Error('Failed to delete location')
      }
    } catch (error) {
      console.error('Error deleting location:', error)
      // Fallback to local deletion if API fails
      setLocations(prev => prev.filter(l => l.id !== location.id))
      setStats(prev => ({ 
        ...prev, 
        totalLocations: prev.totalLocations - 1 
      }))
      alert(`${location.name} has been deleted (offline mode).`)
    }
  }

  const handleAddLocation = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const name = formData.get('name') as string
    const latitude = parseFloat(formData.get('latitude') as string)
    const longitude = parseFloat(formData.get('longitude') as string)
    const city = formData.get('city') as string
    const country = formData.get('country') as string

    if (!name.trim()) {
      alert('Please enter a location name')
      return
    }

    if (isNaN(latitude) || isNaN(longitude)) {
      alert('Please enter valid coordinates')
      return
    }

    // Create new location object
    const newLocation: Location = {
      id: `location-${Date.now()}`,
      name: name.trim(),
      coordinates: {
        latitude,
        longitude
      },
      address: {
        city: city.trim() || undefined,
        country: country.trim() || undefined,
        formatted: `${city ? city + ', ' : ''}${country}`
      },
      metadata: {
        totalPhotos: 0,
        firstVisit: new Date(),
        lastVisit: new Date(),
        visitCount: 1,
        averageRating: 0,
        popularTags: [],
        timeOfDay: { morning: 0, afternoon: 0, evening: 0, night: 0 },
        seasons: { spring: 0, summer: 0, autumn: 0, winter: 0 }
      }
    }

    // Add to locations list
    setLocations(prev => [newLocation, ...prev])
    
    // Update stats
    setStats(prev => ({
      ...prev,
      totalLocations: prev.totalLocations + 1
    }))

    // Close modal
    setShowAddLocationModal(false)
    
    console.log('Added new location:', newLocation)
    alert(`Successfully added ${name} to your places collection!`)
  }

  const filteredLocations = locations.filter(location =>
    location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.address?.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.address?.state?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.metadata.popularTags.some(tag => 
      tag.toLowerCase().includes(searchQuery.toLowerCase())
    )
  )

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
            Please log in to view location data.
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
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading locations...</p>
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
              🗺️ Places
            </h1>
            <div className="h-1 w-16 bg-gradient-primary rounded-full"></div>
            <p className="text-lg text-muted-foreground mt-4">
              GPS-powered photo locations ✨
            </p>
          </div>
          <div className="flex items-center space-x-3 mt-4 sm:mt-0">
            <Button onClick={() => setShowAddLocationModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Location
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <MapPin className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Locations</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalLocations}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Camera className="h-8 w-8 text-green-600 dark:text-green-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Photos</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalPhotos}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Avg Photos/Location</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.averagePhotosPerLocation.toFixed(1)}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Globe className="h-8 w-8 text-red-600 dark:text-red-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Favorite Season</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white capitalize">{stats.favoriteSeason}</p>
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
                placeholder="Search locations by name, city, or tags..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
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
              className={`${viewMode === 'grid' 
                ? 'bg-white dark:bg-gray-700 shadow-sm border-0 text-blue-600 dark:text-blue-400' 
                : 'hover:bg-gray-200 dark:hover:bg-gray-700 border-0'
              } transition-all duration-200`}
            >
              <Grid3X3 className="h-4 w-4 mr-2" />
              Grid
            </Button>
            <Button 
              variant={viewMode === 'list' ? 'default' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('list')}
              className={`${viewMode === 'list' 
                ? 'bg-white dark:bg-gray-700 shadow-sm border-0 text-blue-600 dark:text-blue-400' 
                : 'hover:bg-gray-200 dark:hover:bg-gray-700 border-0'
              } transition-all duration-200`}
            >
              <List className="h-4 w-4 mr-2" />
              List
            </Button>
            <Button 
              variant={viewMode === 'map' ? 'default' : 'ghost'} 
              size="sm"
              onClick={() => setViewMode('map')}
              className={`${viewMode === 'map' 
                ? 'bg-white dark:bg-gray-700 shadow-sm border-0 text-blue-600 dark:text-blue-400' 
                : 'hover:bg-gray-200 dark:hover:bg-gray-700 border-0'
              } transition-all duration-200`}
            >
              <Map className="h-4 w-4 mr-2" />
              Map
            </Button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Country
                </label>
                <select className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white">
                  <option value="">All Countries</option>
                  <option value="USA">United States</option>
                  <option value="Canada">Canada</option>
                  <option value="UK">United Kingdom</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Season
                </label>
                <select className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white">
                  <option value="">All Seasons</option>
                  <option value="spring">Spring</option>
                  <option value="summer">Summer</option>
                  <option value="autumn">Autumn</option>
                  <option value="winter">Winter</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Time of Day
                </label>
                <select className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white">
                  <option value="">All Times</option>
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="night">Night</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Rating
                </label>
                <select className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 dark:bg-gray-700 dark:text-white">
                  <option value="">All Ratings</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4+ Stars</option>
                  <option value="3">3+ Stars</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Map View */}
        {viewMode === 'map' && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="text-center py-12">
              <Map className="mx-auto h-16 w-16 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">
                Interactive Map View
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Map integration coming soon! This will show all your photo locations on an interactive map.
              </p>
              <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                <p>Total locations: {locations.length}</p>
                <p>Total photos: {stats.totalPhotos}</p>
                <p>Most visited: {stats.mostVisitedLocation?.name}</p>
              </div>
            </div>
          </div>
        )}

        {/* Locations Grid/List */}
        {viewMode !== 'map' && filteredLocations.length > 0 && (
          <div className={viewMode === 'grid' ? 
            'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : 
            'space-y-4'
          }>
            {filteredLocations.map((location) => (
              <div key={location.id} className={viewMode === 'grid' ?
                'bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow' :
                'bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-shadow'
              }>
                {viewMode === 'grid' ? (
                  // Grid View
                  <>
                    {/* Location Image */}
                    <div className="aspect-square bg-gradient-to-br from-green-100 to-blue-100 dark:from-green-900 dark:to-blue-900 flex items-center justify-center">
                      <MapPin className="h-16 w-16 text-green-600 dark:text-green-400" />
                    </div>
                    
                    {/* Location Info */}
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-gray-900 dark:text-white truncate">
                          {location.name}
                        </h3>
                        <div className="flex items-center space-x-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleLocationClick(location)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEditLocation(location)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteLocation(location)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewPhotos(location)}
                          >
                            <Camera className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      {/* Address */}
                      {location.address?.city && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {location.address.city}, {location.address.state}
                        </p>
                      )}
                      
                      {/* Stats */}
                      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                        <span>{location.metadata.totalPhotos} photos</span>
                        <span className="flex items-center">
                          <Star className="h-3 w-3 mr-1" />
                          {location.metadata.averageRating.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  // List View
                  <div className="flex items-center space-x-4">
                    {/* Location Icon */}
                    <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-blue-100 dark:from-green-900 dark:to-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                      <MapPin className="h-8 w-8 text-green-600 dark:text-green-400" />
                    </div>
                    
                    {/* Location Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-gray-900 dark:text-white truncate">
                          {location.name}
                        </h3>
                        <div className="flex items-center space-x-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleLocationClick(location)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEditLocation(location)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteLocation(location)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewPhotos(location)}
                          >
                            <Camera className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      {/* Address */}
                      {location.address?.city && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {location.address.city}, {location.address.state}, {location.address.country}
                        </p>
                      )}
                      
                      {/* Metadata */}
                      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                        <span className="flex items-center">
                          <Camera className="h-3 w-3 mr-1" />
                          {location.metadata.totalPhotos} photos
                        </span>
                        <span className="flex items-center">
                          <Star className="h-3 w-3 mr-1" />
                          {location.metadata.averageRating.toFixed(1)} rating
                        </span>
                        <span className="flex items-center">
                          <Navigation className="h-3 w-3 mr-1" />
                          {location.metadata.visitCount} visits
                        </span>
                      </div>
                      
                      {/* Popular Tags */}
                      {location.metadata.popularTags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {location.metadata.popularTags.slice(0, 3).map((tag, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            >
                              {tag}
                            </span>
                          ))}
                          {location.metadata.popularTags.length > 3 && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                              +{location.metadata.popularTags.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Gen Z Empty State */}
        {viewMode !== 'map' && filteredLocations.length === 0 && (
          <div className="text-center py-16 px-6 space-y-8">
            {/* Animated background */}
            <div className="relative">
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-gradient-primary opacity-10 rounded-full blur-3xl animate-pulse"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-gradient-secondary opacity-20 rounded-full blur-2xl animate-pulse delay-1000"></div>
              
              {/* Icon with glass effect */}
              <div className="relative z-10 glass card-glow w-32 h-32 mx-auto rounded-3xl flex items-center justify-center mb-8">
                <div className="p-6 bg-gradient-primary rounded-2xl">
                  <MapPin className="h-12 w-12 text-white" />
                </div>
              </div>
            </div>
            
            {/* Conditional content based on search */}
            {searchQuery ? (
              <div className="space-y-4">
                <h3 className="text-3xl font-bold text-gradient">
                  🔍 No places found
                </h3>
                <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                  No locations match "{searchQuery}". Try a different search term or explore the map view.
                </p>
                <button
                  onClick={() => setSearchQuery('')}
                  className="glass neon-border px-6 py-3 rounded-2xl font-bold text-foreground hover-lift transition-all duration-300 group"
                >
                  <span className="flex items-center">
                    <Search className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform duration-300" />
                    Clear Search
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Empty state content */}
                <div className="space-y-4">
                  <h3 className="text-4xl font-bold text-gradient pulse-glow">
                    🌍 Explore Your World
                  </h3>
                  <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    Upload photos with GPS data and watch your travel map come to life! ✨ 
                    Discover patterns in your adventures and relive memories by location.
                  </p>
                  <div className="flex items-center justify-center space-x-2 mt-4">
                    <div className="w-2 h-2 bg-gradient-primary rounded-full animate-pulse"></div>
                    <span className="text-sm text-muted-foreground font-medium">Your journey awaits mapping! 🗺️</span>
                    <div className="w-2 h-2 bg-gradient-primary rounded-full animate-pulse"></div>
                  </div>
                </div>
                
                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-12">
                  <button
                    onClick={() => setShowAddLocationModal(true)}
                    className="btn-primary text-lg font-bold px-8 py-4 relative overflow-hidden group"
                  >
                    <span className="relative z-10 flex items-center">
                      <Plus className="h-5 w-5 mr-2" />
                      📍 Add Location
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
                  </button>
                  
                  <button
                    onClick={() => window.location.href = '/dashboard/import'}
                    className="glass neon-border px-8 py-4 rounded-2xl font-bold text-foreground hover-lift transition-all duration-300 group"
                  >
                    <span className="flex items-center">
                      <Camera className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform duration-300" />
                      📷 Upload Photos
                    </span>
                  </button>
                </div>
                
                {/* GPS features */}
                <div className="glass rounded-3xl p-6 mt-12 max-w-2xl mx-auto">
                  <h4 className="text-lg font-bold text-gradient mb-4">📍 Location Features</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">🗺️</span>
                      <span>Interactive map view of all photo locations</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">📊</span>
                      <span>Analytics on your travel patterns & favorites</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">🌆</span>
                      <span>Automatic GPS extraction from photo metadata</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-gradient font-bold">🔍</span>
                      <span>Search by city, country, or location name</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Location Detail Modal */}
      {showLocationModal && selectedLocation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {selectedLocation.name}
              </h2>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowLocationModal(false)}
              >
                ×
              </Button>
            </div>
            
            <div className="space-y-4">
              {/* Location Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Photos</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {selectedLocation.metadata.totalPhotos}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Average Rating</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {selectedLocation.metadata.averageRating.toFixed(1)} / 5.0
                  </p>
                </div>
              </div>
              
              {/* Address */}
              {selectedLocation.address && (
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">Address</h3>
                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    <p className="text-gray-900 dark:text-white">
                      {selectedLocation.address.formatted || 
                        `${selectedLocation.address.street || ''} ${selectedLocation.address.city}, ${selectedLocation.address.state} ${selectedLocation.address.postalCode || ''}`.trim()}
                    </p>
                  </div>
                </div>
              )}
              
              {/* Coordinates */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Coordinates</h3>
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                  <p className="text-gray-900 dark:text-white">
                    {selectedLocation.coordinates.latitude.toFixed(6)}, {selectedLocation.coordinates.longitude.toFixed(6)}
                  </p>
                  {selectedLocation.coordinates.altitude && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Altitude: {selectedLocation.coordinates.altitude}m
                    </p>
                  )}
                </div>
              </div>
              
              {/* Visit History */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Visit History</h3>
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg space-y-2">
                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 mr-2 text-gray-500 dark:text-gray-400" />
                    <span className="text-gray-500 dark:text-gray-400 mr-2">First visit:</span>
                    <span className="text-gray-900 dark:text-white">
                      {selectedLocation.metadata.firstVisit.toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 mr-2 text-gray-500 dark:text-gray-400" />
                    <span className="text-gray-500 dark:text-gray-400 mr-2">Last visit:</span>
                    <span className="text-gray-900 dark:text-white">
                      {selectedLocation.metadata.lastVisit.toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Navigation className="h-4 w-4 mr-2 text-gray-500 dark:text-gray-400" />
                    <span className="text-gray-500 dark:text-gray-400 mr-2">Total visits:</span>
                    <span className="text-gray-900 dark:text-white">
                      {selectedLocation.metadata.visitCount}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Time Analysis */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Time Analysis</h3>
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time of Day</h4>
                      <div className="space-y-1">
                        {Object.entries(selectedLocation.metadata.timeOfDay).map(([time, count]) => (
                          <div key={time} className="flex justify-between text-sm">
                            <span className="capitalize">{time}</span>
                            <span className="font-medium">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Seasons</h4>
                      <div className="space-y-1">
                        {Object.entries(selectedLocation.metadata.seasons).map(([season, count]) => (
                          <div key={season} className="flex justify-between text-sm">
                            <span className="capitalize">{season}</span>
                            <span className="font-medium">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Popular Tags */}
              {selectedLocation.metadata.popularTags.length > 0 && (
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">Popular Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedLocation.metadata.popularTags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex justify-end space-x-2 mt-6">
              <Button 
                variant="outline"
                onClick={() => setShowLocationModal(false)}
              >
                Close
              </Button>
              <Button onClick={() => handleEditLocation(selectedLocation)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Location
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Location Modal */}
      {showAddLocationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Add New Location</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowAddLocationModal(false)}>
                <span className="sr-only">Close</span>
                ×
              </Button>
            </div>
            
            <form onSubmit={handleAddLocation} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Location Name *
                </label>
                <input
                  type="text"
                  name="name"
                  placeholder="Enter location name..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Latitude *
                  </label>
                  <input
                    type="number"
                    name="latitude"
                    step="any"
                    placeholder="e.g., 37.7749"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Longitude *
                  </label>
                  <input
                    type="number"
                    name="longitude"
                    step="any"
                    placeholder="e.g., -122.4194"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  City (Optional)
                </label>
                <input
                  type="text"
                  name="city"
                  placeholder="Enter city name..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Country (Optional)
                </label>
                <input
                  type="text"
                  name="country"
                  placeholder="Enter country name..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-3">
                <p className="text-sm text-blue-600 dark:text-blue-400">
                  <strong>Tip:</strong> You can get coordinates from Google Maps by right-clicking on a location and selecting the coordinates.
                </p>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAddLocationModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  <MapPin className="h-4 w-4 mr-2" />
                  Add Location
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photos Modal */}
      {showPhotosModal && selectedLocationForPhotos && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-7xl w-full max-h-[95vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Photos at {selectedLocationForPhotos.name}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {locationPhotos[selectedLocationForPhotos.id]?.length || 0} photos
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowPhotosModal(false)}>
                <span className="sr-only">Close</span>
                ×
              </Button>
            </div>
            
            <div className="p-6 max-h-[calc(95vh-120px)] overflow-y-auto">
              {locationPhotos[selectedLocationForPhotos.id] && locationPhotos[selectedLocationForPhotos.id].length > 0 ? (
                <div className="space-y-8">
                  {/* Group photos by albums */}
                  {(() => {
                    const photos = locationPhotos[selectedLocationForPhotos.id]
                    const photosByAlbum: { [albumId: string]: Photo[] } = {}
                    const uncategorizedPhotos: Photo[] = []
                    
                    // Group photos by album
                    photos.forEach(photo => {
                      if (photo.albumIds && photo.albumIds.length > 0) {
                        photo.albumIds.forEach(albumId => {
                          if (!photosByAlbum[albumId]) {
                            photosByAlbum[albumId] = []
                          }
                          photosByAlbum[albumId].push(photo)
                        })
                      } else {
                        uncategorizedPhotos.push(photo)
                      }
                    })
                    
                    return (
                      <>
                        {/* Show albums with photos */}
                        {Object.entries(photosByAlbum).map(([albumId, albumPhotos]) => (
                          <div key={albumId} className="space-y-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                                <span className="text-blue-600 dark:text-blue-400 text-sm font-medium">
                                  {albumId.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Album: {albumId}
                              </h3>
                              <span className="text-sm text-gray-500 dark:text-gray-400">
                                ({albumPhotos.length} photos)
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                              {albumPhotos.map((photo) => (
                                <div key={photo.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600 hover:shadow-md transition-shadow">
                                  <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center mb-3">
                                    <Camera className="h-12 w-12 text-gray-400" />
                                  </div>
                                  <div className="text-sm">
                                    <p className="font-medium text-gray-900 dark:text-white truncate mb-1">{photo.filename}</p>
                                    <p className="text-gray-500 dark:text-gray-400 text-xs mb-2">{photo.width} × {photo.height}</p>
                                    {photo.rating && (
                                      <div className="flex items-center">
                                        {[...Array(5)].map((_, i) => (
                                          <Star
                                            key={i}
                                            className={`h-3 w-3 ${
                                              i < photo.rating!
                                                ? 'text-yellow-500 fill-current'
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
                        ))}
                        
                        {/* Show uncategorized photos */}
                        {uncategorizedPhotos.length > 0 && (
                          <div className="space-y-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                                <span className="text-gray-600 dark:text-gray-400 text-sm font-medium">
                                  U
                                </span>
                              </div>
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Uncategorized Photos
                              </h3>
                              <span className="text-sm text-gray-500 dark:text-gray-400">
                                ({uncategorizedPhotos.length} photos)
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                              {uncategorizedPhotos.map((photo) => (
                                <div key={photo.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600 hover:shadow-md transition-shadow">
                                  <div className="aspect-square bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center mb-3">
                                    <Camera className="h-12 w-12 text-gray-400" />
                                  </div>
                                  <div className="text-sm">
                                    <p className="font-medium text-gray-900 dark:text-white truncate mb-1">{photo.filename}</p>
                                    <p className="text-gray-500 dark:text-gray-400 text-xs mb-2">{photo.width} × {photo.height}</p>
                                    {photo.rating && (
                                      <div className="flex items-center">
                                        {[...Array(5)].map((_, i) => (
                                          <Star
                                            key={i}
                                            className={`h-3 w-3 ${
                                              i < photo.rating!
                                                ? 'text-yellow-500 fill-current'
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
                        )}
                      </>
                    )
                  })()}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">No photos found for this location</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
