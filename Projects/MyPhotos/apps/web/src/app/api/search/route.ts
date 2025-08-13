import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../lib/auth'
import { AISearchEngine, AISearchOptions } from '../../../lib/ai-search'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const body = await request.json()
    const { query, filters, searchType, limit, includeSimilar, similarityThreshold }: AISearchOptions = body

    if (!query) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      )
    }

    // Perform AI search
    const aiSearch = AISearchEngine.getInstance()
    const results = await aiSearch.search({
      query,
      filters,
      searchType: searchType || 'all',
      limit: limit || 50,
      includeSimilar: includeSimilar || false,
      similarityThreshold: similarityThreshold || 0.7
    })

    return NextResponse.json({
      results,
      query,
      total: results.length,
      searchType,
      filters
    })

  } catch (error) {
    console.error('Search API error:', error)
    return NextResponse.json(
      { error: 'Search failed' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const searchType = searchParams.get('type') as any
    const limit = parseInt(searchParams.get('limit') || '50')
    const includeSimilar = searchParams.get('similar') === 'true'

    if (!query) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      )
    }

    // Parse filters from query params
    const filters: any = {}
    const dateRange = searchParams.get('dateRange')
    const location = searchParams.get('location')
    const camera = searchParams.get('camera')
    const rating = searchParams.get('rating')
    const tags = searchParams.get('tags')

    if (dateRange) {
      const [start, end] = dateRange.split(',')
      filters.dateRange = {
        start: start ? new Date(start) : undefined,
        end: end ? new Date(end) : undefined
      }
    }

    if (location) filters.location = location
    if (camera) filters.camera = camera
    if (rating) filters.rating = parseInt(rating)
    if (tags) filters.tags = tags.split(',')

    // Perform AI search
    const aiSearch = AISearchEngine.getInstance()
    const results = await aiSearch.search({
      query,
      filters,
      searchType: searchType || 'all',
      limit,
      includeSimilar
    })

    return NextResponse.json({
      results,
      query,
      total: results.length,
      searchType,
      filters
    })

  } catch (error) {
    console.error('Search API error:', error)
    return NextResponse.json(
      { error: 'Search failed' },
      { status: 500 }
    )
  }
}

