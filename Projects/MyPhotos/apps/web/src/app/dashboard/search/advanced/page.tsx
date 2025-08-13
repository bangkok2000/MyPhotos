'use client'

import { useState, useEffect } from 'react'
import { DashboardLayout } from '../../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  Search, 
  Image, 
  Brain, 
  Sparkles, 
  Filter, 
  Grid3X3, 
  List, 
  Sliders,
  Camera,
  MapPin,
  Users,
  Calendar,
  Star,
  Tag,
  Download,
  Share2,
  Heart,
  Eye
} from 'lucide-react'

interface SearchResult {
  id: string
  score: number
  type: 'exact' | 'semantic' | 'similar' | 'tag'
  metadata: {
    filename?: string
    tags?: string[]
    description?: string
    location?: string
    people?: string[]
    similarity?: number
    rating?: number
    date?: string
    camera?: string
    lens?: string
  }
}

interface SearchFilters {
  tags: string[]
  location: string[]
  people: string[]
  dateRange: { start: Date | null; end: Date | null }
  rating: number
  camera: string[]
  lens: string[]
}

export default function AdvancedSearchPage() {
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState<'all' | 'semantic' | 'similar' | 'exact'>('all')
  const [includeSimilar, setIncludeSimilar] = useState(true)
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>({
    tags: [],
    location: [],
    people: [],
    dateRange: { start: null, end: null },
    rating: 0,
    camera: [],
    lens: []
  })

  // Mock search results for demonstration
  const mockResults: SearchResult[] = [
    {
      id: '1',
      score: 1.0,
      type: 'exact',
      metadata: {
        filename: 'nature-landscape-1.jpg',
        tags: ['Nature', 'Landscape', 'Mountains'],
        location: 'Yosemite National Park, CA',
        rating: 5,
        date: '2024-01-15',
        camera: 'Canon EOS R5',
        lens: 'RF 24-70mm f/2.8L'
      }
    },
    {
      id: '2',
      score: 0.85,
      type: 'semantic',
      metadata: {
        filename: 'portrait-woman-1.jpg',
        tags: ['Portrait', 'People', 'Professional'],
        description: 'Professional headshot in natural lighting',
        rating: 4,
        date: '2024-01-10',
        camera: 'Sony A7R IV',
        lens: 'FE 85mm f/1.4 GM'
      }
    },
    {
      id: '3',
      score: 0.78,
      type: 'semantic',
      metadata: {
        filename: 'city-architecture-1.jpg',
        tags: ['Architecture', 'Urban', 'City'],
        location: 'San Francisco, CA',
        rating: 4,
        date: '2024-01-08',
        camera: 'Nikon Z9',
        lens: 'Z 14-24mm f/2.8'
      }
    },
    {
      id: '4',
      score: 0.92,
      type: 'similar',
      metadata: {
        filename: 'similar-nature-1.jpg',
        tags: ['Nature', 'Landscape'],
        similarity: 0.92,
        rating: 5,
        date: '2024-01-12',
        camera: 'Canon EOS R5',
        lens: 'RF 70-200mm f/2.8L'
      }
    }
  ]

  const handleSearch = async () => {
    if (!query.trim()) return

    setIsSearching(true)
    
    // Simulate AI search
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Filter results based on search type
    let filteredResults = mockResults
    
    if (searchType === 'exact') {
      filteredResults = mockResults.filter(r => r.type === 'exact')
    } else if (searchType === 'semantic') {
      filteredResults = mockResults.filter(r => r.type === 'semantic')
    } else if (searchType === 'similar') {
      filteredResults = mockResults.filter(r => r.type === 'similar')
    }
    
    setResults(filteredResults)
    setIsSearching(false)
  }

  const handleFilterChange = (filterType: keyof SearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }))
  }

  const getSearchTypeIcon = (type: string) => {
    switch (type) {
      case 'exact': return <Search className="h-4 w-4" />
      case 'semantic': return <Brain className="h-4 w-4" />
      case 'similar': return <Image className="h-4 w-4" />
      default: return <Tag className="h-4 w-4" />
    }
  }

  const getSearchTypeColor = (type: string) => {
    switch (type) {
      case 'exact': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'semantic': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      case 'similar': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Advanced Search
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              AI-powered search with semantic understanding and image similarity
            </p>
          </div>

          <div className="mt-4 sm:mt-0 flex items-center space-x-2">
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
            <Button
              variant="outline"
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            >
              {viewMode === 'grid' ? (
                <List className="h-4 w-4 mr-2" />
              ) : (
                <Grid3X3 className="h-4 w-4 mr-2" />
              )}
              {viewMode === 'grid' ? 'List' : 'Grid'}
            </Button>
          </div>
        </div>

        {/* Search Interface */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="space-y-4">
            {/* Search Input */}
            <div className="flex space-x-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search photos with natural language, tags, or upload an image..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <Button onClick={handleSearch} disabled={isSearching}>
                {isSearching ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <Search className="h-5 w-5" />
                )}
                {isSearching ? 'Searching...' : 'Search'}
              </Button>
            </div>

            {/* Search Options */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Search Type
                </label>
                <select
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="all">All Types</option>
                  <option value="exact">Exact Match</option>
                  <option value="semantic">Semantic Search</option>
                  <option value="similar">Similar Images</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  AI Features
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="includeSimilar"
                    checked={includeSimilar}
                    onChange={(e) => setIncludeSimilar(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="includeSimilar" className="text-sm text-gray-700 dark:text-gray-300">
                    Include Similar Images
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Results Limit
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white">
                  <option value="50">50 results</option>
                  <option value="100">100 results</option>
                  <option value="200">200 results</option>
                </select>
              </div>
            </div>

            {/* AI Features Info */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Brain className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                    AI-Powered Search Features
                  </h3>
                  <div className="mt-2 text-sm text-blue-700 dark:text-blue-300 space-y-1">
                    <p>• <strong>Semantic Search:</strong> Understands context and meaning beyond exact text</p>
                    <p>• <strong>Image Similarity:</strong> Finds visually similar photos using AI</p>
                    <p>• <strong>Smart Tagging:</strong> Automatically suggests relevant tags</p>
                    <p>• <strong>Natural Language:</strong> Search with phrases like "sunset over mountains"</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Advanced Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tags
                </label>
                <input
                  type="text"
                  placeholder="Nature, Portrait, etc."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  placeholder="City, Country, etc."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  People
                </label>
                <input
                  type="text"
                  placeholder="Person names"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Rating
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white">
                  <option value="0">Any rating</option>
                  <option value="1">1+ stars</option>
                  <option value="2">2+ stars</option>
                  <option value="3">3+ stars</option>
                  <option value="4">4+ stars</option>
                  <option value="5">5 stars only</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Search Results */}
        {results.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                Search Results ({results.length})
              </h2>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Showing {results.length} results
              </div>
            </div>

            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {results.map((result) => (
                  <div
                    key={result.id}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow"
                  >
                    {/* Image Placeholder */}
                    <div className="aspect-square bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                      <Image className="h-12 w-12 text-gray-400" />
                    </div>

                    {/* Result Info */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {result.metadata.filename}
                          </h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Score: {result.score.toFixed(2)}
                          </p>
                        </div>
                        <div className={`px-2 py-1 rounded-full text-xs font-medium ${getSearchTypeColor(result.type)}`}>
                          <div className="flex items-center space-x-1">
                            {getSearchTypeIcon(result.type)}
                            <span>{result.type}</span>
                          </div>
                        </div>
                      </div>

                      {/* Tags */}
                      {result.metadata.tags && result.metadata.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {result.metadata.tags.slice(0, 3).map((tag, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-300 rounded"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Metadata */}
                      <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                        {result.metadata.location && (
                          <div className="flex items-center space-x-1">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate">{result.metadata.location}</span>
                          </div>
                        )}
                        {result.metadata.rating && (
                          <div className="flex items-center space-x-1">
                            <Star className="h-3 w-3" />
                            <span>{result.metadata.rating}/5</span>
                          </div>
                        )}
                        {result.metadata.camera && (
                          <div className="flex items-center space-x-1">
                            <Camera className="h-3 w-3" />
                            <span className="truncate">{result.metadata.camera}</span>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center space-x-2">
                          <button className="p-1 text-gray-400 hover:text-red-500 transition-colors">
                            <Heart className="h-4 w-4" />
                          </button>
                          <button className="p-1 text-gray-400 hover:text-blue-500 transition-colors">
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button className="p-1 text-gray-400 hover:text-green-500 transition-colors">
                            <Download className="h-4 w-4" />
                          </button>
                          <button className="p-1 text-gray-400 hover:text-purple-500 transition-colors">
                            <Share2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((result) => (
                  <div
                    key={result.id}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4"
                  >
                    <div className="flex items-center space-x-4">
                      {/* Image Placeholder */}
                      <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Image className="h-8 w-8 text-gray-400" />
                      </div>

                      {/* Result Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                              {result.metadata.filename}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                              Score: {result.score.toFixed(2)} • {result.metadata.date}
                            </p>
                          </div>
                          <div className={`px-2 py-1 rounded-full text-xs font-medium ${getSearchTypeColor(result.type)} ml-2`}>
                            <div className="flex items-center space-x-1">
                              {getSearchTypeIcon(result.type)}
                              <span>{result.type}</span>
                            </div>
                          </div>
                        </div>

                        {/* Tags and Description */}
                        <div className="mt-2">
                          {result.metadata.tags && result.metadata.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-2">
                              {result.metadata.tags.map((tag, index) => (
                                <span
                                  key={index}
                                  className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-300 rounded"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                          {result.metadata.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                              {result.metadata.description}
                            </p>
                          )}
                        </div>

                        {/* Metadata */}
                        <div className="mt-3 flex items-center space-x-6 text-xs text-gray-500 dark:text-gray-400">
                          {result.metadata.location && (
                            <div className="flex items-center space-x-1">
                              <MapPin className="h-3 w-3" />
                              <span>{result.metadata.location}</span>
                            </div>
                          )}
                          {result.metadata.rating && (
                            <div className="flex items-center space-x-1">
                              <Star className="h-3 w-3" />
                              <span>{result.metadata.rating}/5</span>
                            </div>
                          )}
                          {result.metadata.camera && (
                            <div className="flex items-center space-x-1">
                              <Camera className="h-3 w-3" />
                              <span>{result.metadata.camera}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <button className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                          <Heart className="h-4 w-4" />
                        </button>
                        <button className="p-2 text-gray-400 hover:text-blue-500 transition-colors">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button className="p-2 text-gray-400 hover:text-green-500 transition-colors">
                          <Download className="h-4 w-4" />
                        </button>
                        <button className="p-2 text-gray-400 hover:text-purple-500 transition-colors">
                          <Share2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* No Results */}
        {query && !isSearching && results.length === 0 && (
          <div className="text-center py-12">
            <Search className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
              No results found
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Try adjusting your search terms or filters to find what you're looking for.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
