"use client"

import { useState } from "react"
import ItemList from "../components/ItemList"
import ItemForm from "../components/ItemForm"

interface Item {
  id: string | number
  title: string
  description?: string
  status?: string
}

export default function Items() {
  const [items, setItems] = useState<Item[]>([
    { id: 1, title: "Sample Item 1", description: "This is a sample item", status: "active" },
    { id: 2, title: "Sample Item 2", description: "Another sample item", status: "active" }
  ])
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [showForm, setShowForm] = useState(false)

  const handleCreate = (data: Omit<Item, 'id'>) => {
    const newItem = {
      ...data,
      id: Date.now()
    }
    setItems((prev) => [...prev, newItem])
    setShowForm(false)
  }

  const handleUpdate = (data: Omit<Item, 'id'>) => {
    if (!editingItem) return
    setItems((prev) =>
      prev.map((item) =>
        item.id === editingItem.id ? { ...item, ...data } : item
      )
    )
    setEditingItem(null)
  }

  const handleDelete = (id: string | number) => {
    if (confirm("Are you sure you want to delete this item?")) {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }
  }

  const handleEdit = (item: Item) => {
    setEditingItem(item)
    setShowForm(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">{{APP_NAME}}</h1>
            <button
              onClick={() => {
                setShowForm(!showForm)
                setEditingItem(null)
              }}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {showForm ? "Cancel" : "Create New"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {(showForm || editingItem) && (
          <div className="mb-8">
            <ItemForm
              onSubmit={editingItem ? handleUpdate : handleCreate}
              onCancel={() => {
                setShowForm(false)
                setEditingItem(null)
              }}
              initialData={editingItem || undefined}
            />
          </div>
        )}

        <ItemList
          items={items}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </main>
    </div>
  )
}
