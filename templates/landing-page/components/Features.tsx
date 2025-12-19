interface Feature {
  title: string
  description: string
  icon?: string
}

interface FeaturesProps {
  features?: Feature[]
}

export default function Features({ features = [] }: FeaturesProps) {
  const defaultFeatures: Feature[] = [
    { title: "Fast", description: "Lightning-fast performance" },
    { title: "Reliable", description: "99.9% uptime guarantee" },
    { title: "Secure", description: "Enterprise-grade security" }
  ]

  const displayFeatures = features.length > 0 ? features : defaultFeatures

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-6xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-center mb-12 text-gray-900">
          Features
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {displayFeatures.map((feature, index) => (
            <div key={index} className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-3 text-gray-900">
                {feature.title}
              </h3>
              <p className="text-gray-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
