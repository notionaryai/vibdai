import ItemCard from "./ItemCard"

interface Item {
  id: string | number
  title: string
  description?: string
  status?: string
  created_at?: string
}

interface ItemListProps {
  items?: Item[]
  onEdit?: (item: Item) => void
  onDelete?: (id: string | number) => void
}

export default function ItemList({ items = [], onEdit, onDelete }: ItemListProps) {
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-12 text-center">
        <p className="text-gray-600 text-lg">No items yet. Create your first one!</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <ItemCard
          key={item.id}
          item={item}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
