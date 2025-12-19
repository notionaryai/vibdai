"use client"

import { useState } from "react"
import Cart from "../components/Cart"

export default function CartPage() {
  const [items, setItems] = useState([
    { id: 1, name: "Product 1", price: 99.99, quantity: 1 },
    { id: 2, name: "Product 2", price: 149.99, quantity: 2 }
  ])

  const handleUpdateQuantity = (id: string | number, quantity: number) => {
    if (quantity < 1) return
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    )
  }

  const handleRemoveItem = (id: string | number) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleCheckout = () => {
    // In a real app, this would redirect to Stripe checkout
    alert("Proceeding to checkout...")
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <a href="/products" className="text-blue-600 hover:text-blue-700">
            ← Continue Shopping
          </a>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-8">
        <Cart
          items={items}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onCheckout={handleCheckout}
        />
      </main>
    </div>
  )
}
