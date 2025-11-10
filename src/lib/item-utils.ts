/**
 * Utility functions for handling item data in the frontend
 */

/**
 * Extract HSN code from item description
 * Looks for 8-digit HSN codes in the description text
 */
export function extractHSNCode(description?: string | null): string | null {
  if (!description) return null
  
  // Match 8-digit HSN codes
  const hsnMatch = description.match(/\b\d{8}\b/)
  return hsnMatch ? hsnMatch[0] : null
}

/**
 * Format HSN code for display
 */
export function formatHSNCode(hsnCode: string | null): string {
  if (!hsnCode) return 'N/A'
  
  // Format as XXXX XXXX for better readability
  return hsnCode.replace(/(\d{4})(\d{4})/, '$1 $2')
}

/**
 * Get brand display name
 */
export function getBrandDisplayName(brand?: { name: string } | null): string {
  return brand?.name || 'No Brand'
}

/**
 * Generate item identifier for display (prefer barcode, fallback to ID)
 */
export function getItemIdentifier(item: { barcode?: string | null; id: string }): string {
  return item.barcode || `ID: ${item.id.substring(0, 8)}`
}

/**
 * Format item display text for POS and admin interfaces
 */
export function formatItemDisplay(item: {
  id: string
  name: string
  barcode?: string | null
  description?: string | null
  brand?: { name: string } | null
}) {
  const hsnCode = extractHSNCode(item.description)
  const brandName = getBrandDisplayName(item.brand)
  
  return {
    name: item.name,
    identifier: getItemIdentifier(item),
    brandName,
    hsnCode,
    hsnFormatted: formatHSNCode(hsnCode),
    hasHSN: Boolean(hsnCode),
    hasBrand: Boolean(item.brand?.name)
  }
}

/**
 * Search helper for items (name, brand, barcode, HSN)
 */
export function itemMatchesSearch(
  item: {
    id: string
    name: string
    barcode?: string | null
    description?: string | null
    brand?: { name: string } | null
  },
  searchTerm: string
): boolean {
  if (!searchTerm.trim()) return true
  
  const search = searchTerm.toLowerCase()
  const itemData = formatItemDisplay(item)
  
  return (
    item.name.toLowerCase().includes(search) ||
    Boolean(item.barcode && item.barcode.toLowerCase().includes(search)) ||
    Boolean(itemData.brandName.toLowerCase().includes(search)) ||
    Boolean(itemData.hsnCode && itemData.hsnCode.includes(search)) ||
    Boolean(item.description && item.description.toLowerCase().includes(search))
  )
}

/**
 * Sort items by relevance for search results
 */
export function sortItemsByRelevance(
  items: Array<{
    id: string
    name: string
    barcode?: string | null
    description?: string | null
    brand?: { name: string } | null
  }>,
  searchTerm: string
) {
  if (!searchTerm.trim()) return items
  
  const search = searchTerm.toLowerCase()
  
  return [...items].sort((a, b) => {
    // Exact name match gets highest priority
    const aNameExact = a.name.toLowerCase() === search ? 1 : 0
    const bNameExact = b.name.toLowerCase() === search ? 1 : 0
    if (aNameExact !== bNameExact) return bNameExact - aNameExact
    
    // Name starts with search term
    const aNameStarts = a.name.toLowerCase().startsWith(search) ? 1 : 0
    const bNameStarts = b.name.toLowerCase().startsWith(search) ? 1 : 0
    if (aNameStarts !== bNameStarts) return bNameStarts - aNameStarts
    
    // Barcode exact match
    const aBarcodeExact = a.barcode?.toLowerCase() === search ? 1 : 0
    const bBarcodeExact = b.barcode?.toLowerCase() === search ? 1 : 0
    if (aBarcodeExact !== bBarcodeExact) return bBarcodeExact - aBarcodeExact
    
    // HSN exact match
    const aHSN = extractHSNCode(a.description)
    const bHSN = extractHSNCode(b.description)
    const aHSNExact = aHSN === search.replace(/\s/g, '') ? 1 : 0
    const bHSNExact = bHSN === search.replace(/\s/g, '') ? 1 : 0
    if (aHSNExact !== bHSNExact) return bHSNExact - aHSNExact
    
    // Brand name match
    const aBrandMatch = a.brand?.name.toLowerCase().includes(search) ? 1 : 0
    const bBrandMatch = b.brand?.name.toLowerCase().includes(search) ? 1 : 0
    if (aBrandMatch !== bBrandMatch) return bBrandMatch - aBrandMatch
    
    // Fallback to alphabetical
    return a.name.localeCompare(b.name)
  })
}

const itemUtils = {
  extractHSNCode,
  formatHSNCode,
  getBrandDisplayName,
  getItemIdentifier,
  formatItemDisplay,
  itemMatchesSearch,
  sortItemsByRelevance
}

export default itemUtils