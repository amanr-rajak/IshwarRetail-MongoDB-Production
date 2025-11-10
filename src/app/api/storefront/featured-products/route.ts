import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/storefront/featured-products
 * Get featured products for the homepage
 */
export async function GET() {
  try {
    // Get active items that are marked for online display
    const featuredProducts = await prisma.item.findMany({
      where: {
        isActive: true,
        isOnline: true
      },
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
        tax: {
          select: {
            rate: true
          }
        },
        // Get inventory to check stock availability
        inventory: {
          select: {
            quantity: true,
            store: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: [
        { updatedAt: 'desc' },
        { createdAt: 'desc' }
      ],
      take: 12 // Limit to 12 featured products
    })

    const formattedProducts = featuredProducts.map(item => {
      // Calculate total stock across all stores
      const totalStock = item.inventory.reduce(
        (sum, inv) => sum + Number(inv.quantity), 
        0
      )

      // Check if item is on sale (simplified logic - you can enhance this)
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
        originalPrice: isOnSale ? Number(item.mrp) : undefined,
        images: item.images || [],
        category: item.category?.name || 'Uncategorized',
        categorySlug: item.category?.slug,
        brand: item.brand?.name,
        inStock: totalStock > 0,
        stockCount: totalStock,
        isOnSale,
        discountPercent,
        // Mock rating data - you can add a reviews system later
        rating: 4.0 + Math.random() * 1, // Random rating between 4.0-5.0
        reviewCount: Math.floor(Math.random() * 100) + 10, // Random review count
        taxRate: item.tax?.rate ? Number(item.tax.rate) : 0
      }
    })

    return NextResponse.json(formattedProducts)
  } catch (error) {
    console.error('Featured products fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch featured products' },
      { status: 500 }
    )
  }
}