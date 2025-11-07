import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/storefront/categories
 * Get categories for the storefront
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeItemCount = searchParams.get('includeItemCount') === 'true'
    const parentOnly = searchParams.get('parentOnly') === 'true'

    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
        ...(parentOnly && { parentId: null })
      },
      include: {
        children: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            slug: true,
            image: true,
            sortOrder: true
          },
          orderBy: { sortOrder: 'asc' }
        },
        ...(includeItemCount && {
          items: {
            where: {
              isActive: true,
              isOnline: true
            },
            select: {
              id: true
            }
          }
        })
      },
      orderBy: [
        { sortOrder: 'asc' },
        { name: 'asc' }
      ]
    })

    const formattedCategories = categories.map(category => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.image,
      sortOrder: category.sortOrder,
      itemCount: includeItemCount ? category.items?.length || 0 : undefined,
      children: category.children.map(child => ({
        id: child.id,
        name: child.name,
        slug: child.slug,
        image: child.image,
        sortOrder: child.sortOrder
      }))
    }))

    return NextResponse.json(formattedCategories)
  } catch (error) {
    console.error('Categories fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    )
  }
}