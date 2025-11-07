import React from 'react'
import { prisma } from '@/lib/prisma'

export default async function OverviewPage() {
  // Fetch all brands, categories, items and stores
  const [brands, categories, items, stores] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: 'asc' } }),
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    prisma.item.findMany({ orderBy: { name: 'asc' }, include: { brand: true, category: true } }),
    prisma.store.findMany({ orderBy: { name: 'asc' } })
  ])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Master Data Overview</h1>

      <section className="mb-6">
        <h2 className="text-lg font-semibold">Summary</h2>
        <div className="mt-2 grid grid-cols-2 gap-4 max-w-2xl">
          <div className="p-3 border rounded">
            <div className="text-sm text-gray-500">Brands</div>
            <div className="text-xl font-medium">{brands.length}</div>
          </div>
          <div className="p-3 border rounded">
            <div className="text-sm text-gray-500">Categories</div>
            <div className="text-xl font-medium">{categories.length}</div>
          </div>
          <div className="p-3 border rounded">
            <div className="text-sm text-gray-500">Items</div>
            <div className="text-xl font-medium">{items.length}</div>
          </div>
          <div className="p-3 border rounded">
            <div className="text-sm text-gray-500">Stores</div>
            <div className="text-xl font-medium">{stores.length}</div>
          </div>
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold">Brands (showing all {brands.length})</h2>
        <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-96 overflow-y-auto">
          {brands.map((b) => (
            <li key={b.id} className="p-2 border rounded">{b.name}</li>
          ))}
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold">Categories (showing all {categories.length})</h2>
        <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-96 overflow-y-auto">
          {categories.map((c) => (
            <li key={c.id} className="p-2 border rounded">
              {c.name} {c.parentId ? <span className="text-xs text-gray-500">(child)</span> : null}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Items (showing all {items.length})</h2>
        <div className="mt-2 overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-white">
              <tr>
                <th className="p-2 border">SKU</th>
                <th className="p-2 border">Name</th>
                <th className="p-2 border">Brand</th>
                <th className="p-2 border">Category</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="p-2 border">{it.sku}</td>
                  <td className="p-2 border">{it.name}</td>
                  <td className="p-2 border">{it.brand?.name || '-'}</td>
                  <td className="p-2 border">{it.category?.name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
