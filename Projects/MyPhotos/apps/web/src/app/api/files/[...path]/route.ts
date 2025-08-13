import { NextRequest, NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import { fileStorage } from '../../../../lib/file-storage'

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const filePath = params.path.join('/')
    
    // Security check: ensure the path is within our storage directory
    const fullPath = path.resolve(process.cwd(), filePath)
    const storageRoot = path.resolve(process.cwd(), 'data', 'storage')
    
    if (!fullPath.startsWith(storageRoot)) {
      return new NextResponse('Forbidden', { status: 403 })
    }

    // Check if file exists
    const exists = await fileStorage.fileExists(filePath)
    if (!exists) {
      return new NextResponse('File not found', { status: 404 })
    }

    // Read the file
    const fileBuffer = await fileStorage.getFile(filePath)
    
    // Determine content type based on file extension
    const ext = path.extname(filePath).toLowerCase()
    let contentType = 'application/octet-stream'
    
    switch (ext) {
      case '.jpg':
      case '.jpeg':
        contentType = 'image/jpeg'
        break
      case '.png':
        contentType = 'image/png'
        break
      case '.webp':
        contentType = 'image/webp'
        break
      case '.gif':
        contentType = 'image/gif'
        break
      case '.bmp':
        contentType = 'image/bmp'
        break
      case '.tiff':
      case '.tif':
        contentType = 'image/tiff'
        break
      case '.svg':
        contentType = 'image/svg+xml'
        break
    }

    // Set appropriate headers
    const headers = new Headers()
    headers.set('Content-Type', contentType)
    headers.set('Cache-Control', 'public, max-age=31536000, immutable') // Cache for 1 year
    headers.set('Content-Length', fileBuffer.length.toString())

    return new NextResponse(fileBuffer as any, {
      status: 200,
      headers
    })

  } catch (error) {
    console.error('File serving error:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}
