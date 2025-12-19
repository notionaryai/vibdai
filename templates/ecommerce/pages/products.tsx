"use client"

import { useState } from "react"
import ProductGrid from "../components/ProductGrid"

export default function Products() {
  const [cartCount, setCartCount] = useState(0)

  const handleAddToCart = (product: any) => {
    setCartCount((prev) => prev + 1)
    // In a real app, this would add to cart state/database
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">{{APP_NAME}}</h1>
          <a href="/cart" className="relative">
            <span className="text-gray-700">Cart</span>
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </a>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">Our Products</h2>
        <ProductGrid onAddToCart={handleAddToCart} />
      </main>
    </div>
  )
}
