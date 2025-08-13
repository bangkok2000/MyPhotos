import { NextRequest, NextResponse } from 'next/server'
import { photoImport, ImportOptions } from '../../../lib/photo-import'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const options = JSON.parse(formData.get('options') as string) as ImportOptions
    const userId = formData.get('userId') as string

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      )
    }

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Import photos
    const results = await photoImport.importPhotos(files, userId, options)

    // Count results
    const successful = results.filter(r => r.success).length
    const duplicates = results.filter(r => r.duplicate).length
    const errors = results.filter(r => !r.success).length

    return NextResponse.json({
      results,
      summary: {
        total: files.length,
        successful,
        duplicates,
        errors
      }
    })

  } catch (error) {
    console.error('Import API error:', error)
    return NextResponse.json(
      { error: 'Import failed' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Return import status and recent imports
    return NextResponse.json({
      status: 'ready',
      recentImports: [],
      supportedFormats: ['JPEG', 'PNG', 'GIF', 'WebP', 'HEIC', 'TIFF', 'BMP'],
      maxFileSize: '50MB'
    })

  } catch (error) {
    console.error('Import status API error:', error)
    return NextResponse.json(
      { error: 'Failed to get import status' },
      { status: 500 }
    )
  }
}

