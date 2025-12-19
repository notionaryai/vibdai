import ProductCard from "./ProductCard"

interface Product {
  id: string | number
  name: string
  description: string
  price: number
  image_url?: string
}

interface ProductGridProps {
  products?: Product[]
  onAddToCart?: (product: Product) => void
}

export default function ProductGrid({ products = [], onAddToCart }: ProductGridProps) {
  const defaultProducts: Product[] = [
    {
      id: 1,
      name: "Product 1",
      description: "High-quality product with great features",
      price: 99.99
    },
    {
      id: 2,
      name: "Product 2",
      description: "Amazing product for everyday use",
      price: 149.99
    },
    {
      id: 3,
      name: "Product 3",
      description: "Premium product with lifetime warranty",
      price: 199.99
    }
  ]

  const displayProducts = products.length > 0 ? products : defaultProducts

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {displayProducts.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={onAddToCart}
        />
      ))}
    </div>
  )
}
