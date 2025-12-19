interface Stat {
  label: string
  value: string | number
  change?: string
}

interface StatsCardProps {
  stats?: Stat[]
}

export default function StatsCard({ stats = [] }: StatsCardProps) {
  const defaultStats: Stat[] = [
    { label: "Total Users", value: "1,234", change: "+12%" },
    { label: "Revenue", value: "$45,678", change: "+8%" },
    { label: "Active Sessions", value: "89", change: "-3%" },
    { label: "Conversion Rate", value: "3.2%", change: "+0.5%" }
  ]

  const displayStats = stats.length > 0 ? stats : defaultStats

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {displayStats.map((stat, index) => (
        <div key={index} className="bg-white p-6 rounded-lg shadow-md">
          <p className="text-sm text-gray-600 mb-2">{stat.label}</p>
          <p className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</p>
          {stat.change && (
            <p className={`text-sm ${stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
              {stat.change}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
