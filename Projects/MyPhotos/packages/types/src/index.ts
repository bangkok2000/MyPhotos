// Core entity types
export interface User {
  id: string;
  username: string;
  emailHash?: string;
  isAdmin: boolean;
  role: 'admin' | 'user' | 'moderator';
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  privacyMode: 'strict' | 'balanced' | 'permissive';
  features: FeatureFlags;
}

export interface FeatureFlags {
  faces: boolean;
  vectors: boolean;
  mlProcessing: boolean;
  advancedSearch: boolean;
}

export interface Photo {
  id: string;
  hash: string;
  filename: string;
  takenAt?: Date;
  importedAt: Date;
  fileSize: number;
  mimeType: string;
  width: number;
  height: number;
  exif: ExifData;
  latitude?: number;
  longitude?: number;
  rating?: number;
  flags: PhotoFlags;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExifData {
  camera?: string;
  lens?: string;
  aperture?: number;
  shutterSpeed?: number;
  iso?: number;
  focalLength?: number;
  gps?: GpsData;
  software?: string;
  copyright?: string;
  [key: string]: any;
}

export interface GpsData {
  latitude: number;
  longitude: number;
  altitude?: number;
  timestamp?: Date;
}

export interface PhotoFlags {
  isFavorite: boolean;
  isHidden: boolean;
  isDeleted: boolean;
  needsReview: boolean;
}

export interface AssetVariant {
  id: string;
  photoId: string;
  kind: 'thumbnail' | 'card' | 'preview' | 'web' | 'original';
  width: number;
  height: number;
  fileSize: number;
  format: string;
  s3Key: string;
  createdAt: Date;
}

export interface Album {
  id: string;
  title: string;
  description?: string;
  isPublic: boolean;
  smartRules?: SmartAlbumRules;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SmartAlbumRules {
  conditions: SmartAlbumCondition[];
  operator: 'AND' | 'OR';
}

export interface SmartAlbumCondition {
  field: 'date' | 'rating' | 'tags' | 'location' | 'camera' | 'people';
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'between';
  value: any;
  value2?: any;
}

export interface Tag {
  id: string;
  name: string;
  color?: string;
  userId: string;
  createdAt: Date;
}

export interface Person {
  id: string;
  name?: string;
  clusterId?: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FaceCluster {
  id: string;
  name?: string;
  embeddings: number[];
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ShareLink {
  id: string;
  token: string;
  scope: 'photo' | 'album' | 'selection';
  scopeData: any;
  expiresAt?: Date;
  passwordHash?: string;
  isActive: boolean;
  userId: string;
  createdAt: Date;
}

export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  payload: any;
  progress: number;
  result?: any;
  error?: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export type JobType = 
  | 'photo_import'
  | 'variant_generation'
  | 'face_detection'
  | 'indexing'
  | 'export'
  | 'cleanup';

export type JobStatus = 
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface EventLog {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  metadata: any;
  createdAt: Date;
}

export interface Setting {
  key: string;
  value: any;
  updatedAt: Date;
}

// API types
export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface SearchFilters {
  dateRange?: { start: Date; end: Date };
  tags?: string[];
  rating?: number;
  location?: { lat: number; lon: number; radius: number };
  people?: string[];
  camera?: string;
  lens?: string;
}

export interface SearchParams {
  query?: string;
  filters?: SearchFilters;
  facets?: string[];
  sortBy?: 'date' | 'name' | 'rating' | 'size' | 'relevance';
  sortOrder?: 'asc' | 'desc';
  page: number;
  limit: number;
}

// Upload types
export interface UploadFile {
  name: string;
  size: number;
  hash: string;
  metadata?: any;
}

export interface UploadRequest {
  files: UploadFile[];
  albumId?: string;
  tags?: string[];
}

// Error types
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
  requestId: string;
}

// UI types
export interface Theme {
  name: 'light' | 'dark' | 'high-contrast';
  colors: ColorPalette;
}

export interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  error: string;
  warning: string;
  success: string;
  info: string;
}
