import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/storefront/products
 * Get products for storefront with filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = (page - 1) * limit

    // Filters
    const search = searchParams.get('search')
    const categorySlug = searchParams.get('category')
    const brandName = searchParams.get('brand')
    const minPrice = parseFloat(searchParams.get('minPrice') || '0')
    const maxPrice = parseFloat(searchParams.get('maxPrice') || '999999')
    const sortBy = searchParams.get('sortBy') || 'newest' // newest, price-low, price-high, name
    const inStockOnly = searchParams.get('inStockOnly') === 'true'

    // Build where clause
    const where = {
      isActive: true,
      isOnline: true,
      sellingPrice: {
        gte: minPrice,
        lte: maxPrice
      },
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
          { barcode: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(categorySlug && {
        category: {
          slug: categorySlug
        }
      }),
      ...(brandName && {
        brand: {
          name: { equals: brandName, mode: 'insensitive' as const }
        }
      })
    }

    // Build order by clause
    let orderBy = {}
    switch (sortBy) {
      case 'price-low':
        orderBy = { sellingPrice: 'asc' }
        break
      case 'price-high':
        orderBy = { sellingPrice: 'desc' }
        break
      case 'name':
        orderBy = { name: 'asc' }
        break
      case 'newest':
      default:
        orderBy = { createdAt: 'desc' }
        break
    }

    // Get products
    const [products, totalCount] = await Promise.all([
      prisma.item.findMany({
        where,
        include: {
          category: {
            select: {
              name: true,
              slug: true
            }
          },
          brand: {
            select: {
              name: true
            }
          },
          inventory: {
            select: {
              quantity: true,
              store: {
                select: {
                  name: true,
                  type: true
                }
              }
            }
          }
        },
        orderBy,
        skip: offset,
        take: limit
      }),
      prisma.item.count({ where })
    ])

    // Format products for frontend
    const formattedProducts = products
      .map(item => {
        const totalStock = item.inventory.reduce(
          (sum, inv) => sum + Number(inv.quantity), 
          0
        )

        // Skip out of stock items if requested
        if (inStockOnly && totalStock <= 0) {
          return null
        }

        const isOnSale = Number(item.sellingPrice) < Number(item.mrp)
        const discountPercent = isOnSale 
          ? Math.round(((Number(item.mrp) - Number(item.sellingPrice)) / Number(item.mrp)) * 100)
          : 0

        return {
          id: item.id,
          name: item.name,
          description: item.description,
          barcode: item.barcode,
          hsnCode: item.description?.match(/\d{8}/)?.[0] || null,
          price: Number(item.sellingPrice),
          originalPrice: Number(item.mrp),
          images: item.images || [],
          category: {
            name: item.category?.name || 'Uncategorized',
            slug: item.category?.slug
          },
          brand: item.brand?.name,
          inStock: totalStock > 0,
          stockCount: totalStock,
          isOnSale,
          discountPercent,
          // Mock ratings - replace with actual review system
          rating: 3.5 + Math.random() * 1.5,
          reviewCount: Math.floor(Math.random() * 50) + 5,
          weight: item.weight ? Number(item.weight) : null,
          dimensions: item.dimensions
        }
      })
      .filter(Boolean) // Remove null items (out of stock when filtering)

    // Get filter options for the frontend
    const filterOptions = await getFilterOptions(where)

    return NextResponse.json({
      products: formattedProducts,
      pagination: {
        page,
        limit,
        total: totalCount,
        pages: Math.ceil(totalCount / limit),
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1
      },
      filters: filterOptions
    })
  } catch (error) {
    console.error('Products fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}

/**
 * Get available filter options based on current filters
 */
async function getFilterOptions(baseWhere: Record<string, unknown>) {
  try {
    // Get available categories
    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
        items: {
          some: baseWhere
        }
      },
      select: {
        name: true,
        slug: true,
        _count: {
          select: {
            items: {
              where: baseWhere
            }
          }
        }
      },
      orderBy: { name: 'asc' }
    })

    // Get available brands
    const brands = await prisma.brand.findMany({
      where: {
        isActive: true,
        items: {
          some: baseWhere
        }
      },
      select: {
        name: true,
        _count: {
          select: {
            items: {
              where: baseWhere
            }
          }
        }
      },
      orderBy: { name: 'asc' }
    })

    // Get price range
    const priceStats = await prisma.item.aggregate({
      where: baseWhere,
      _min: { sellingPrice: true },
      _max: { sellingPrice: true }
    })

    return {
      categories: categories.map(cat => ({
        name: cat.name,
        slug: cat.slug,
        count: cat._count.items
      })),
      brands: brands.map(brand => ({
        name: brand.name,
        count: brand._count.items
      })),
      priceRange: {
        min: Number(priceStats._min.sellingPrice || 0),
        max: Number(priceStats._max.sellingPrice || 0)
      }
    }
  } catch (error) {
    console.error('Filter options fetch error:', error)
    return {
      categories: [],
      brands: [],
      priceRange: { min: 0, max: 0 }
    }
  }
}