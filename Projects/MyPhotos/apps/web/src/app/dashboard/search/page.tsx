'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  Image,
  Calendar,
  MapPin,
  Tag,
  Star,
  Sparkles,
  Camera,
  Settings
} from 'lucide-react'

export default function SearchPage() {
  const { data: session, status } = useSession()
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [filters, setFilters] = useState({
    dateRange: '',
    location: '',
    camera: '',
    rating: ''
  })
  
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  // Perform AI search
  const performSearch = async (searchQuery: string) => {
    if (!session) {
      setSearchError('Please log in to search photos')
      return
    }

    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    setSearchError(null)

    try {
      console.log('🔍 Searching for:', searchQuery, 'with filters:', filters)
      
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: searchQuery,
          filters,
          searchType: 'all',
          limit: 50,
          includeSimilar: true
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Search failed' }))
        if (response.status === 401) {
          setSearchError('Please log in to search photos')
        } else {
          throw new Error(errorData.error || `Search failed with status ${response.status}`)
        }
        return
      }

      const data = await response.json()
      console.log('✅ Search results:', data)
      setSearchResults(data.results || [])
      
      if (data.results?.length === 0) {
        setSearchError('No photos found matching your search')
      }
    } catch (error) {
      console.error('❌ Search error:', error)
      setSearchError(error instanceof Error ? error.message : 'Search failed. Please try again.')
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  // Handle search input changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchQuery(query)
    
    // Debounced search
    setTimeout(() => {
      performSearch(query)
    }, 500)
  }

  // Handle AI search button click
  const handleAISearch = () => {
    if (searchQuery.trim()) {
      performSearch(searchQuery)
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Search Photos
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Find your photos using AI-powered search and advanced filters
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search by description, location, camera, or use natural language..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white text-lg"
          />
          <Button 
            className="absolute right-2 top-1/2 transform -translate-y-1/2"
            onClick={handleAISearch}
            disabled={isSearching}
          >
            <Sparkles className="h-4 w-4 mr-2" />
            AI Search
          </Button>
        </div>

        {/* AI Search Suggestions */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center space-x-2 mb-3">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h3 className="font-medium text-blue-900 dark:text-blue-100">AI Search Suggestions</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="text-blue-700 border-blue-300 hover:bg-blue-50"
              onClick={() => setSearchQuery('Photos from last summer')}
            >
              "Photos from last summer"
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="text-blue-700 border-blue-300 hover:bg-blue-50"
              onClick={() => setSearchQuery('Landscape photos with mountains')}
            >
              "Landscape photos with mountains"
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="text-blue-700 border-blue-300 hover:bg-blue-50"
              onClick={() => setSearchQuery('Portraits taken with Canon camera')}
            >
              "Portraits taken with Canon camera"
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="text-blue-700 border-blue-300 hover:bg-blue-50"
              onClick={() => setSearchQuery('Photos from San Francisco')}
            >
              "Photos from San Francisco"
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900 dark:text-white">Advanced Filters</h3>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowMoreFilters(!showMoreFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              {showMoreFilters ? 'Hide Filters' : 'More Filters'}
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Date Range
              </label>
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <input
                  type="date"
                  value={filters.dateRange}
                  onChange={(e) => setFilters(prev => ({ ...prev, dateRange: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Location
              </label>
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.location}
                  onChange={(e) => setFilters(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="City, country..."
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Camera
              </label>
              <div className="flex items-center space-x-2">
                <Camera className="h-4 w-4 text-gray-400" />
                <select 
                  value={filters.camera}
                  onChange={(e) => setFilters(prev => ({ ...prev, camera: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Any camera</option>
                  <option value="canon">Canon</option>
                  <option value="sony">Sony</option>
                  <option value="nikon">Nikon</option>
                </select>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Rating
              </label>
              <div className="flex items-center space-x-2">
                <Star className="h-4 w-4 text-gray-400" />
                <select 
                  value={filters.rating}
                  onChange={(e) => setFilters(prev => ({ ...prev, rating: e.target.value }))}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Any rating</option>
                  <option value="5">5 stars</option>
                  <option value="4">4+ stars</option>
                  <option value="3">3+ stars</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Search Status */}
        {isSearching && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Searching with AI...</p>
          </div>
        )}

        {searchError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-red-800 dark:text-red-200">{searchError}</p>
          </div>
        )}

        {/* Search Results Header */}
        {!isSearching && searchResults.length > 0 && (
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Search Results
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {searchResults.length} photos found
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                variant={viewMode === 'grid' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 className="h-4 w-2 mr-2" />
                Grid
              </Button>
              <Button 
                variant={viewMode === 'list' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4 mr-2" />
                List
              </Button>
            </div>
          </div>
        )}

        {/* Search Results */}
        {!isSearching && searchResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {searchResults.map((photo) => (
              <div key={photo.id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow">
                {/* Photo Placeholder */}
                <div className="aspect-square bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                  <Image className="h-16 w-16 text-gray-400" />
                </div>
                
                {/* Photo Info */}
                <div className="p-4">
                  <h3 className="font-medium text-gray-900 dark:text-white truncate">
                    {photo.filename}
                  </h3>
                  
                  {/* AI Description */}
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2">
                    {photo.aiDescription}
                  </p>
                  
                  {/* Metadata */}
                  <div className="mt-3 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-3 w-3" />
                      <span>{photo.takenAt}</span>
                    </div>
                    {photo.location && (
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-3 w-3" />
                        <span>{photo.location}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-2">
                      <Camera className="h-3 w-3" />
                      <span>{photo.camera}</span>
                    </div>
                  </div>
                  
                  {/* Tags */}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {photo.tags && Array.isArray(photo.tags) && photo.tags.slice(0, 3).map((tag: string) => (
                      <span
                        key={tag}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                      >
                        {tag}
                      </span>
                    ))}
                    {photo.tags && Array.isArray(photo.tags) && photo.tags.length > 3 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                        +{photo.tags.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Rating */}
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center space-x-1">
                      {[...Array(photo.rating || 0)].map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={async () => {
                          try {
                            const response = await fetch(`/api/search?q=similar&photoId=${photo.id}&limit=5`)
                            if (response.ok) {
                              const data = await response.json()
                              console.log('Similar photos:', data.results)
                              // TODO: Show similar photos modal
                              alert(`Found ${data.results.length} similar photos`)
                            }
                          } catch (error) {
                            console.error('Error finding similar photos:', error)
                          }
                        }}
                      >
                        <Sparkles className="h-4 w-4 mr-1" />
                        Similar
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          // TODO: Implement photo actions menu
                          console.log('Photo actions for:', photo.id)
                        }}
                      >
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isSearching && searchResults.length === 0 && searchQuery && (
          <div className="text-center py-12">
            <Search className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No photos found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Try adjusting your search criteria or use different keywords.
            </p>
          </div>
        )}

        {/* Initial State */}
        {!isSearching && searchResults.length === 0 && !searchQuery && (
          <div className="text-center py-12">
            <Search className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Start searching</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Use the search bar above to find your photos with AI-powered search.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
