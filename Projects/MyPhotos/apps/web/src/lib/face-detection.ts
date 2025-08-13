import { logger } from './logger'

export interface Face {
  id: string
  boundingBox: {
    x: number
    y: number
    width: number
    height: number
  }
  confidence: number
  landmarks?: {
    leftEye: { x: number; y: number }
    rightEye: { x: number; y: number }
    nose: { x: number; y: number }
    leftMouth: { x: number; y: number }
    rightMouth: { x: number; y: number }
  }
  attributes?: {
    age?: number
    gender?: 'male' | 'female' | 'unknown'
    emotion?: 'happy' | 'sad' | 'angry' | 'surprised' | 'neutral'
    glasses?: boolean
    beard?: boolean
    smile?: number
  }
  embedding?: number[]
}

export interface Person {
  id: string
  name: string
  faces: Face[]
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

export interface FaceDetectionResult {
  faces: Face[]
  people: Person[]
  processingTime: number
  confidence: number
}

export interface FaceRecognitionOptions {
  minConfidence?: number
  enableAttributes?: boolean
  enableLandmarks?: boolean
  enableEmbeddings?: boolean
  groupSimilarFaces?: boolean
  maxGroupSize?: number
}

/**
 * Advanced Face Detection & Recognition System
 * Identifies people in photos and groups them together
 */
export class FaceDetectionSystem {
  private static instance: FaceDetectionSystem
  private peopleDatabase: Map<string, Person> = new Map()
  private faceEmbeddings: Map<string, number[]> = new Map()
  private processingQueue: Map<string, Promise<FaceDetectionResult>> = new Map()

  static getInstance(): FaceDetectionSystem {
    if (!FaceDetectionSystem.instance) {
      FaceDetectionSystem.instance = new FaceDetectionSystem()
    }
    return FaceDetectionSystem.instance
  }

  /**
   * Detect faces in an image
   */
  async detectFaces(
    imageBuffer: Buffer,
    imageId: string,
    options: FaceRecognitionOptions = {}
  ): Promise<FaceDetectionResult> {
    const startTime = Date.now()
    const processingId = `${imageId}-${Date.now()}`

    // Check if already processing
    if (this.processingQueue.has(processingId)) {
      return this.processingQueue.get(processingId)!
    }

    const processingPromise = this.detectFacesInternal(imageBuffer, imageId, options)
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
   * Internal face detection implementation
   */
  private async detectFacesInternal(
    imageBuffer: Buffer,
    imageId: string,
    options: FaceRecognitionOptions = {}
  ): Promise<FaceDetectionResult> {
    const startTime = Date.now()
    
    try {
      // Detect faces in the image
      const faces = await this.performFaceDetection(imageBuffer, options)
      
      // Recognize and group people
      const people = await this.recognizePeople(faces, imageId, options)
      
      const processingTime = Date.now() - startTime
      const confidence = this.calculateOverallConfidence(faces, people)
      
      logger.info('Face detection completed', {
        imageId,
        facesDetected: faces.length,
        peopleIdentified: people.length,
        processingTime,
        confidence
      })

      return {
        faces,
        people,
        processingTime,
        confidence
      }
    } catch (error) {
      logger.error('Face detection failed', {
        imageId,
        error: error as Error
      })
      throw error
    }
  }

  /**
   * Perform actual face detection
   */
  private async performFaceDetection(
    imageBuffer: Buffer,
    options: FaceRecognitionOptions
  ): Promise<Face[]> {
    // Simulate face detection (in production, use face-api.js, OpenCV, or cloud services)
    const faces: Face[] = []
    
    // Mock detection of 1-3 faces
    const numFaces = Math.floor(Math.random() * 3) + 1
    
    for (let i = 0; i < numFaces; i++) {
      const face: Face = {
        id: `face-${Date.now()}-${i}`,
        boundingBox: {
          x: Math.random() * 0.6 + 0.2,
          y: Math.random() * 0.6 + 0.2,
          width: Math.random() * 0.3 + 0.1,
          height: Math.random() * 0.3 + 0.1
        },
        confidence: Math.random() * 0.3 + 0.7,
        landmarks: options.enableLandmarks ? {
          leftEye: { x: 0.3, y: 0.4 },
          rightEye: { x: 0.7, y: 0.4 },
          nose: { x: 0.5, y: 0.5 },
          leftMouth: { x: 0.4, y: 0.7 },
          rightMouth: { x: 0.6, y: 0.7 }
        } : undefined,
        attributes: options.enableAttributes ? {
          age: Math.floor(Math.random() * 50) + 20,
          gender: Math.random() > 0.5 ? 'male' : 'female',
          emotion: ['happy', 'sad', 'angry', 'surprised', 'neutral'][Math.floor(Math.random() * 5)] as any,
          glasses: Math.random() > 0.7,
          beard: Math.random() > 0.8,
          smile: Math.random()
        } : undefined,
        embedding: options.enableEmbeddings ? 
          Array.from({ length: 128 }, () => Math.random() * 2 - 1) : undefined
      }
      
      faces.push(face)
    }

    return faces
  }

  /**
   * Recognize and group people based on detected faces
   */
  private async recognizePeople(
    faces: Face[],
    imageId: string,
    options: FaceRecognitionOptions
  ): Promise<Person[]> {
    const people: Person[] = []
    
    for (const face of faces) {
      if (face.confidence < (options.minConfidence || 0.6)) {
        continue
      }

      // Try to match with existing people
      let matchedPerson = await this.findMatchingPerson(face, options)
      
      if (matchedPerson) {
        // Update existing person
        matchedPerson.faces.push(face)
        matchedPerson.photos.push(imageId)
        matchedPerson.confidence = Math.max(matchedPerson.confidence, face.confidence)
        this.updatePersonMetadata(matchedPerson)
      } else {
        // Create new person
        const newPerson = await this.createNewPerson(face, imageId)
        people.push(newPerson)
        this.peopleDatabase.set(newPerson.id, newPerson)
      }
    }

    // Group similar faces if enabled
    if (options.groupSimilarFaces) {
      await this.groupSimilarFaces(people, options)
    }

    return people
  }

  /**
   * Find matching person based on face similarity
   */
  private async findMatchingPerson(
    face: Face,
    options: FaceRecognitionOptions
  ): Promise<Person | null> {
    if (!options.enableEmbeddings || !face.embedding) {
      return null
    }

    let bestMatch: Person | null = null
    let bestSimilarity = 0

    for (const person of this.peopleDatabase.values()) {
      for (const personFace of person.faces) {
        if (personFace.embedding) {
          const similarity = this.calculateSimilarity(face.embedding, personFace.embedding)
          if (similarity > bestSimilarity && similarity > 0.8) {
            bestSimilarity = similarity
            bestMatch = person
          }
        }
      }
    }

    return bestMatch
  }

  /**
   * Create new person from detected face
   */
  private async createNewPerson(face: Face, imageId: string): Promise<Person> {
    const personId = `person-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    const person: Person = {
      id: personId,
      name: `Person ${this.peopleDatabase.size + 1}`,
      faces: [face],
      photos: [imageId],
      confidence: face.confidence,
      metadata: {
        firstSeen: new Date(),
        lastSeen: new Date(),
        totalPhotos: 1,
        favoriteLocations: [],
        commonTags: []
      }
    }

    if (face.embedding) {
      this.faceEmbeddings.set(personId, face.embedding)
    }

    return person
  }

  /**
   * Group similar faces together
   */
  private async groupSimilarFaces(
    people: Person[],
    options: FaceRecognitionOptions
  ): Promise<void> {
    const maxGroupSize = options.maxGroupSize || 5
    
    for (let i = 0; i < people.length; i++) {
      for (let j = i + 1; j < people.length; j++) {
        if (people[i].faces.length + people[j].faces.length <= maxGroupSize) {
          const similarity = this.calculatePeopleSimilarity(people[i], people[j])
          
          if (similarity > 0.9) {
            // Merge people
            await this.mergePeople(people[i], people[j])
            people.splice(j, 1)
            j--
          }
        }
      }
    }
  }

  /**
   * Calculate similarity between two face embeddings
   */
  private calculateSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      return 0
    }

    let dotProduct = 0
    let norm1 = 0
    let norm2 = 0

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i]
      norm1 += embedding1[i] * embedding1[i]
      norm2 += embedding2[i] * embedding2[i]
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2))
  }

  /**
   * Calculate similarity between two people
   */
  private calculatePeopleSimilarity(person1: Person, person2: Person): number {
    let totalSimilarity = 0
    let comparisons = 0

    for (const face1 of person1.faces) {
      for (const face2 of person2.faces) {
        if (face1.embedding && face2.embedding) {
          totalSimilarity += this.calculateSimilarity(face1.embedding, face2.embedding)
          comparisons++
        }
      }
    }

    return comparisons > 0 ? totalSimilarity / comparisons : 0
  }

  /**
   * Merge two people (combine their data)
   */
  private async mergePeople(person1: Person, person2: Person): Promise<void> {
    // Merge faces and photos
    person1.faces.push(...person2.faces)
    person1.photos.push(...person2.photos)
    
    // Update confidence
    person1.confidence = Math.max(person1.confidence, person2.confidence)
    
    // Update metadata
    if (person2.metadata) {
      person1.metadata!.firstSeen = new Date(Math.min(
        person1.metadata!.firstSeen.getTime(),
        person2.metadata!.firstSeen.getTime()
      ))
      person1.metadata!.totalPhotos = person1.photos.length
    }

    // Remove person2 from database
    this.peopleDatabase.delete(person2.id)
    this.faceEmbeddings.delete(person2.id)

    logger.info('Merged people', {
      keptPerson: person1.id,
      mergedPerson: person2.id,
      totalFaces: person1.faces.length,
      totalPhotos: person1.photos.length
    })
  }

  /**
   * Update person metadata
   */
  private updatePersonMetadata(person: Person): void {
    if (person.metadata) {
      person.metadata.lastSeen = new Date()
      person.metadata.totalPhotos = person.photos.length
    }
  }

  /**
   * Calculate overall confidence score
   */
  private calculateOverallConfidence(faces: Face[], people: Person[]): number {
    if (faces.length === 0) return 0
    
    const faceConfidence = faces.reduce((sum, face) => sum + face.confidence, 0) / faces.length
    const peopleConfidence = people.length > 0 ? 
      people.reduce((sum, person) => sum + person.confidence, 0) / people.length : 0
    
    return (faceConfidence + peopleConfidence) / 2
  }

  /**
   * Get all people in the database
   */
  getAllPeople(): Person[] {
    return Array.from(this.peopleDatabase.values())
  }

  /**
   * Get person by ID
   */
  getPerson(personId: string): Person | undefined {
    return this.peopleDatabase.get(personId)
  }

  /**
   * Search people by name or attributes
   */
  searchPeople(query: string): Person[] {
    const results: Person[] = []
    const queryLower = query.toLowerCase()
    
    for (const person of this.peopleDatabase.values()) {
      if (person.name.toLowerCase().includes(queryLower)) {
        results.push(person)
        continue
      }
      
      // Search in attributes
      for (const face of person.faces) {
        if (face.attributes) {
          if (face.attributes.gender?.toLowerCase().includes(queryLower) ||
              face.attributes.emotion?.toLowerCase().includes(queryLower)) {
            results.push(person)
            break
          }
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
    logger.info('Face detection queue cleared')
  }

  /**
   * Get system statistics
   */
  getStats(): {
    totalPeople: number
    totalFaces: number
    totalPhotos: number
    averageConfidence: number
  } {
    const people = Array.from(this.peopleDatabase.values())
    const totalFaces = people.reduce((sum, person) => sum + person.faces.length, 0)
    const totalPhotos = people.reduce((sum, person) => sum + person.photos.length, 0)
    const averageConfidence = people.length > 0 ? 
      people.reduce((sum, person) => sum + person.confidence, 0) / people.length : 0
    
    return {
      totalPeople: people.length,
      totalFaces,
      totalPhotos,
      averageConfidence
    }
  }
}

export const faceDetection = FaceDetectionSystem.getInstance()
