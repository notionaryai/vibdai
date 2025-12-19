import Sidebar from "../components/Sidebar"
import StatsCard from "../components/StatsCard"
import DataTable from "../components/DataTable"

export default function Dashboard() {
  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />
      <main className="flex-1 p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>
        <div className="space-y-8">
          <StatsCard />
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Activity</h2>
            <DataTable />
          </div>
        </div>
      </main>
    </div>
  )
}
