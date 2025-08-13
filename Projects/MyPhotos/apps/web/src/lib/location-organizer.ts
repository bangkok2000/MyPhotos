import { logger } from './logger'

export interface Location {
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

export interface LocationCluster {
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

export interface LocationAnalysis {
  locations: Location[]
  clusters: LocationCluster[]
  statistics: {
    totalLocations: number
    totalPhotos: number
    averagePhotosPerLocation: number
    mostVisitedLocation: Location | null
    favoriteSeason: string
    favoriteTimeOfDay: string
    geographicDistribution: {
      continents: Record<string, number>
      countries: Record<string, number>
      cities: Record<string, number>
    }
  }
  recommendations: {
    nearbyPlaces: Location[]
    seasonalSuggestions: string[]
    timeBasedSuggestions: string[]
  }
}

export interface LocationExtractionOptions {
  enableReverseGeocoding?: boolean
  clusteringThreshold?: number
  enableTimeAnalysis?: boolean
  enableSeasonalAnalysis?: boolean
  maxClusterRadius?: number
}

/**
 * Location-based Photo Organization System
 * Groups photos by location, extracts GPS data, and provides location insights
 */
export class LocationOrganizer {
  private static instance: LocationOrganizer
  private locations: Map<string, Location> = new Map()
  private locationClusters: Map<string, LocationCluster> = new Map()
  private processingQueue: Map<string, Promise<Location[]>> = new Map()

  static getInstance(): LocationOrganizer {
    if (!LocationOrganizer.instance) {
      LocationOrganizer.instance = new LocationOrganizer()
    }
    return LocationOrganizer.instance
  }

  /**
   * Extract and organize locations from photos
   */
  async extractLocations(
    photos: Array<{ id: string; metadata: any; tags: string[] }>,
    options: LocationExtractionOptions = {}
  ): Promise<Location[]> {
    const processingId = `locations-${Date.now()}`
    
    // Check if already processing
    if (this.processingQueue.has(processingId)) {
      return this.processingQueue.get(processingId)!
    }

    const processingPromise = this.extractLocationsInternal(photos, options)
    this.processingQueue.set(processingId, processingPromise)

    try {
      const result = await processingPromise
      this.processingQueue.delete(processingId)
      return result
    } catch (error) {
      this.processingQueue.delete(processingId)
      throw error
    }
  }

  /**
   * Internal location extraction implementation
   */
  private async extractLocationsInternal(
    photos: Array<{ id: string; metadata: any; tags: string[] }>,
    options: LocationExtractionOptions = {}
  ): Promise<Location[]> {
    try {
      const locations: Location[] = []
      
      for (const photo of photos) {
        const location = await this.extractLocationFromPhoto(photo, options)
        if (location) {
          locations.push(location)
        }
      }

      // Cluster nearby locations
      if (options.clusteringThreshold !== undefined) {
        await this.clusterLocations(locations, options)
      }

      // Update location metadata
      for (const location of locations) {
        this.updateLocationMetadata(location)
        this.locations.set(location.id, location)
      }

      logger.info('Location extraction completed', {
        photosProcessed: photos.length,
        locationsFound: locations.length,
        clustersCreated: this.locationClusters.size
      })

      return locations
    } catch (error) {
      logger.error('Location extraction failed', {
        error: error as Error
      })
      throw error
    }
  }

  /**
   * Extract location information from a single photo
   */
  private async extractLocationFromPhoto(
    photo: { id: string; metadata: any; tags: string[] },
    options: LocationExtractionOptions
  ): Promise<Location | null> {
    // Extract GPS coordinates from photo metadata
    const gpsData = this.extractGPSData(photo.metadata)
    if (!gpsData) {
      return null
    }

    // Generate location ID based on coordinates
    const locationId = this.generateLocationId(gpsData.latitude, gpsData.longitude)
    
    // Check if location already exists
    let location = this.locations.get(locationId)
    
    if (location) {
      // Update existing location
      this.updateLocationWithPhoto(location, photo)
      return location
    } else {
      // Create new location
      location = await this.createNewLocation(gpsData, photo, options)
      return location
    }
  }

  /**
   * Extract GPS data from photo metadata
   */
  private extractGPSData(metadata: any): { latitude: number; longitude: number; altitude?: number } | null {
    // Check for GPS coordinates in metadata
    if (metadata?.exif?.gps) {
      return {
        latitude: metadata.exif.gps.latitude,
        longitude: metadata.exif.gps.longitude,
        altitude: metadata.exif.gps.altitude
      }
    }

    // Check for GPS coordinates in other metadata fields
    if (metadata?.gps) {
      return {
        latitude: metadata.gps.latitude,
        longitude: metadata.gps.longitude,
        altitude: metadata.gps.altitude
      }
    }

    // Mock GPS data for development (in production, this would be extracted from EXIF)
    if (process.env.NODE_ENV === 'development') {
      const mockLocations = [
        { lat: 37.7749, lng: -122.4194, name: 'San Francisco' },
        { lat: 40.7128, lng: -74.0060, name: 'New York' },
        { lat: 34.0522, lng: -118.2437, name: 'Los Angeles' },
        { lat: 41.8781, lng: -87.6298, name: 'Chicago' },
        { lat: 29.7604, lng: -95.3698, name: 'Houston' }
      ]
      
      const randomLocation = mockLocations[Math.floor(Math.random() * mockLocations.length)]
      return {
        latitude: randomLocation.lat + (Math.random() - 0.5) * 0.01,
        longitude: randomLocation.lng + (Math.random() - 0.5) * 0.01
      }
    }

    return null
  }

  /**
   * Generate unique location ID based on coordinates
   */
  private generateLocationId(latitude: number, longitude: number): string {
    // Round coordinates to create location clusters
    const latRounded = Math.round(latitude * 1000) / 1000
    const lngRounded = Math.round(longitude * 1000) / 1000
    return `loc-${latRounded}-${lngRounded}`
  }

  /**
   * Create new location
   */
  private async createNewLocation(
    gpsData: { latitude: number; longitude: number; altitude?: number },
    photo: { id: string; metadata: any; tags: string[] },
    options: LocationExtractionOptions
  ): Promise<Location> {
    const locationId = this.generateLocationId(gpsData.latitude, gpsData.longitude)
    const now = new Date()
    
    // Extract time information for analysis
    const photoTime = this.extractPhotoTime(photo.metadata)
    const timeOfDay = this.getTimeOfDay(photoTime)
    const season = this.getSeason(photoTime)
    
    const location: Location = {
      id: locationId,
      name: await this.generateLocationName(gpsData, options),
      coordinates: gpsData,
      metadata: {
        totalPhotos: 1,
        firstVisit: now,
        lastVisit: now,
        visitCount: 1,
        averageRating: 0,
        popularTags: photo.tags || [],
        timeOfDay: {
          morning: timeOfDay === 'morning' ? 1 : 0,
          afternoon: timeOfDay === 'afternoon' ? 1 : 0,
          evening: timeOfDay === 'evening' ? 1 : 0,
          night: timeOfDay === 'night' ? 1 : 0
        },
        seasons: {
          spring: season === 'spring' ? 1 : 0,
          summer: season === 'summer' ? 1 : 0,
          autumn: season === 'autumn' ? 1 : 0,
          winter: season === 'winter' ? 1 : 0
        }
      }
    }

    // Set bounding box for clustering
    location.boundingBox = {
      north: gpsData.latitude + 0.001,
      south: gpsData.latitude - 0.001,
      east: gpsData.longitude + 0.001,
      west: gpsData.longitude - 0.001
    }

    return location
  }

  /**
   * Update existing location with new photo
   */
  private updateLocationWithPhoto(
    location: Location,
    photo: { id: string; metadata: any; tags: string[] }
  ): void {
    const now = new Date()
    const photoTime = this.extractPhotoTime(photo.metadata)
    const timeOfDay = this.getTimeOfDay(photoTime)
    const season = this.getSeason(photoTime)
    
    // Update metadata
    location.metadata.totalPhotos++
    location.metadata.lastVisit = now
    location.metadata.visitCount++
    
    // Update time analysis
    if (timeOfDay) {
      location.metadata.timeOfDay[timeOfDay as keyof typeof location.metadata.timeOfDay]++
    }
    
    if (season) {
      location.metadata.seasons[season as keyof typeof location.metadata.seasons]++
    }
    
    // Update tags
    if (photo.tags) {
      location.metadata.popularTags.push(...photo.tags)
      // Keep only unique tags
      location.metadata.popularTags = [...new Set(location.metadata.popularTags)]
    }
  }

  /**
   * Generate location name using reverse geocoding or coordinates
   */
  private async generateLocationName(
    gpsData: { latitude: number; longitude: number; altitude?: number },
    options: LocationExtractionOptions
  ): Promise<string> {
    if (options.enableReverseGeocoding) {
      // In production, use a reverse geocoding service like Google Maps, OpenStreetMap, etc.
      try {
        // Mock reverse geocoding for development
        const mockNames = [
          'Downtown District',
          'City Center',
          'Historic Quarter',
          'Business District',
          'Residential Area',
          'Parkside',
          'Waterfront',
          'Mountain View',
          'Valley District',
          'Harbor Area'
        ]
        
        return mockNames[Math.floor(Math.random() * mockNames.length)]
      } catch (error) {
        logger.warn('Reverse geocoding failed, using coordinates', { error: error as Error })
      }
    }
    
    // Fallback to coordinate-based naming
    return `Location (${gpsData.latitude.toFixed(4)}, ${gpsData.longitude.toFixed(4)})`
  }

  /**
   * Extract photo time from metadata
   */
  private extractPhotoTime(metadata: any): Date {
    if (metadata?.exif?.dateTime) {
      return new Date(metadata.exif.dateTime)
    }
    
    if (metadata?.takenAt) {
      return new Date(metadata.takenAt)
    }
    
    // Fallback to current time
    return new Date()
  }

  /**
   * Get time of day from photo time
   */
  private getTimeOfDay(photoTime: Date): string {
    const hour = photoTime.getHours()
    
    if (hour >= 5 && hour < 12) return 'morning'
    if (hour >= 12 && hour < 17) return 'afternoon'
    if (hour >= 17 && hour < 21) return 'evening'
    return 'night'
  }

  /**
   * Get season from photo time
   */
  private getSeason(photoTime: Date): string {
    const month = photoTime.getMonth() + 1
    
    if (month >= 3 && month <= 5) return 'spring'
    if (month >= 6 && month <= 8) return 'summer'
    if (month >= 9 && month <= 11) return 'autumn'
    return 'winter'
  }

  /**
   * Cluster nearby locations together
   */
  private async clusterLocations(
    locations: Location[],
    options: LocationExtractionOptions
  ): Promise<void> {
    const threshold = options.clusteringThreshold || 0.01 // Default 0.01 degrees (~1km)
    const clusters: LocationCluster[] = []
    
    for (const location of locations) {
      let addedToCluster = false
      
      // Try to add to existing cluster
      for (const cluster of clusters) {
        const distance = this.calculateDistance(
          location.coordinates,
          cluster.center
        )
        
        if (distance <= threshold) {
          cluster.locations.push(location)
          cluster.totalPhotos += location.metadata.totalPhotos
          location.clusterId = cluster.id
          addedToCluster = true
          break
        }
      }
      
      // Create new cluster if no match found
      if (!addedToCluster) {
        const cluster: LocationCluster = {
          id: `cluster-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          center: location.coordinates,
          radius: threshold,
          locations: [location],
          totalPhotos: location.metadata.totalPhotos,
          dominantTags: location.metadata.popularTags
        }
        
        clusters.push(cluster)
        location.clusterId = cluster.id
        this.locationClusters.set(cluster.id, cluster)
      }
    }
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(
    coord1: { latitude: number; longitude: number },
    coord2: { latitude: number; longitude: number }
  ): number {
    const R = 6371 // Earth's radius in kilometers
    const dLat = this.toRadians(coord2.latitude - coord1.latitude)
    const dLon = this.toRadians(coord2.longitude - coord1.longitude)
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(coord1.latitude)) * Math.cos(this.toRadians(coord2.latitude)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2)
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180)
  }

  /**
   * Update location metadata with aggregated information
   */
  private updateLocationMetadata(location: Location): void {
    // Calculate average rating
    if (location.metadata.totalPhotos > 0) {
      // In production, this would be calculated from actual photo ratings
      location.metadata.averageRating = Math.random() * 5
    }
    
    // Update bounding box if needed
    if (!location.boundingBox) {
      location.boundingBox = {
        north: location.coordinates.latitude + 0.001,
        south: location.coordinates.latitude - 0.001,
        east: location.coordinates.longitude + 0.001,
        west: location.coordinates.longitude - 0.001
      }
    }
  }

  /**
   * Get comprehensive location analysis
   */
  getLocationAnalysis(): LocationAnalysis {
    const locations = Array.from(this.locations.values())
    const clusters = Array.from(this.locationClusters.values())
    
    // Calculate statistics
    const totalPhotos = locations.reduce((sum, loc) => sum + loc.metadata.totalPhotos, 0)
    const averagePhotosPerLocation = locations.length > 0 ? totalPhotos / locations.length : 0
    
    // Find most visited location
    const mostVisitedLocation = locations.reduce((max, loc) => 
      loc.metadata.totalPhotos > max.metadata.totalPhotos ? loc : max
    , locations[0] || null)
    
    // Analyze favorite season and time of day
    const seasonCounts = { spring: 0, summer: 0, autumn: 0, winter: 0 }
    const timeCounts = { morning: 0, afternoon: 0, evening: 0, night: 0 }
    
    for (const location of locations) {
      for (const [season, count] of Object.entries(location.metadata.seasons)) {
        seasonCounts[season as keyof typeof seasonCounts] += count
      }
      for (const [time, count] of Object.entries(location.metadata.timeOfDay)) {
        timeCounts[time as keyof typeof timeCounts] += count
      }
    }
    
    const favoriteSeason = Object.entries(seasonCounts).reduce((a, b) => 
      seasonCounts[a[0] as keyof typeof seasonCounts] > seasonCounts[b[0] as keyof typeof seasonCounts] ? a : b
    )[0]
    
    const favoriteTimeOfDay = Object.entries(timeCounts).reduce((a, b) => 
      timeCounts[a[0] as keyof typeof timeCounts] > timeCounts[b[0] as keyof typeof timeCounts] ? a : b
    )[0]
    
    // Generate recommendations
    const nearbyPlaces = this.findNearbyPlaces(locations[0] || null, locations)
    const seasonalSuggestions = this.generateSeasonalSuggestions(favoriteSeason)
    const timeBasedSuggestions = this.generateTimeBasedSuggestions(favoriteTimeOfDay)
    
    return {
      locations,
      clusters,
      statistics: {
        totalLocations: locations.length,
        totalPhotos,
        averagePhotosPerLocation,
        mostVisitedLocation,
        favoriteSeason,
        favoriteTimeOfDay,
        geographicDistribution: {
          continents: { 'North America': locations.length }, // Simplified for development
          countries: { 'United States': locations.length },
          cities: { 'Various': locations.length }
        }
      },
      recommendations: {
        nearbyPlaces,
        seasonalSuggestions,
        timeBasedSuggestions
      }
    }
  }

  /**
   * Find nearby places to a given location
   */
  private findNearbyPlaces(
    targetLocation: Location | null,
    allLocations: Location[],
    maxDistance: number = 0.01
  ): Location[] {
    if (!targetLocation) return []
    
    return allLocations
      .filter(loc => loc.id !== targetLocation.id)
      .filter(loc => this.calculateDistance(targetLocation.coordinates, loc.coordinates) <= maxDistance)
      .sort((a, b) => this.calculateDistance(targetLocation.coordinates, a.coordinates) - 
                      this.calculateDistance(targetLocation.coordinates, b.coordinates))
      .slice(0, 5)
  }

  /**
   * Generate seasonal suggestions
   */
  private generateSeasonalSuggestions(favoriteSeason: string): string[] {
    const suggestions: Record<string, string[]> = {
      spring: ['Visit botanical gardens', 'Go hiking in nature reserves', 'Attend spring festivals'],
      summer: ['Visit beaches and coastal areas', 'Go camping in national parks', 'Attend outdoor concerts'],
      autumn: ['Visit vineyards during harvest', 'Go leaf-peeping in forests', 'Attend fall fairs'],
      winter: ['Visit ski resorts', 'Go ice skating', 'Attend winter festivals']
    }
    
    return suggestions[favoriteSeason] || ['Explore new locations', 'Try different activities']
  }

  /**
   * Generate time-based suggestions
   */
  private generateTimeBasedSuggestions(favoriteTimeOfDay: string): string[] {
    const suggestions: Record<string, string[]> = {
      morning: ['Visit sunrise viewpoints', 'Go for morning walks', 'Visit farmers markets'],
      afternoon: ['Visit museums and galleries', 'Go shopping in city centers', 'Visit parks and gardens'],
      evening: ['Visit sunset viewpoints', 'Go for evening strolls', 'Visit night markets'],
      night: ['Visit city lights viewpoints', 'Go stargazing', 'Visit nightlife districts']
    }
    
    return suggestions[favoriteTimeOfDay] || ['Explore different times of day', 'Try new activities']
  }

  /**
   * Get all locations
   */
  getAllLocations(): Location[] {
    return Array.from(this.locations.values())
  }

  /**
   * Get location by ID
   */
  getLocation(locationId: string): Location | undefined {
    return this.locations.get(locationId)
  }

  /**
   * Search locations by name or coordinates
   */
  searchLocations(query: string): Location[] {
    const results: Location[] = []
    const queryLower = query.toLowerCase()
    
    for (const location of this.locations.values()) {
      if (location.name.toLowerCase().includes(queryLower)) {
        results.push(location)
        continue
      }
      
      // Search in address fields
      if (location.address) {
        if (location.address.city?.toLowerCase().includes(queryLower) ||
            location.address.state?.toLowerCase().includes(queryLower) ||
            location.address.country?.toLowerCase().includes(queryLower)) {
          results.push(location)
        }
      }
    }
    
    return results
  }

  /**
   * Get processing queue status
   */
  getQueueStatus(): { processing: number; total: number } {
    return {
      processing: this.processingQueue.size,
      total: this.processingQueue.size
    }
  }

  /**
   * Clear processing queue
   */
  clearQueue(): void {
    this.processingQueue.clear()
    logger.info('Location organizer queue cleared')
  }
}

export const locationOrganizer = LocationOrganizer.getInstance()
