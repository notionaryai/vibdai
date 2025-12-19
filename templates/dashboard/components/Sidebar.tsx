"use client"

import { useState } from "react"

interface MenuItem {
  name: string
  href: string
  icon?: string
}

interface SidebarProps {
  menuItems?: MenuItem[]
}

export default function Sidebar({ menuItems = [] }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true)

  const defaultMenuItems: MenuItem[] = [
    { name: "Dashboard", href: "/dashboard" },
    { name: "Analytics", href: "/analytics" },
    { name: "Users", href: "/users" },
    { name: "Settings", href: "/settings" }
  ]

  const displayItems = menuItems.length > 0 ? menuItems : defaultMenuItems

  return (
    <aside className={`${isOpen ? "w-64" : "w-20"} bg-gray-900 text-white min-h-screen transition-all duration-300`}>
      <div className="p-4 flex items-center justify-between">
        <h1 className={`text-xl font-bold ${!isOpen && "hidden"}`}>
          {{APP_NAME}}
        </h1>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 hover:bg-gray-800 rounded"
        >
          {isOpen ? "←" : "→"}
        </button>
      </div>
      <nav className="mt-8">
        {displayItems.map((item, index) => (
          <a
            key={index}
            href={item.href}
            className="flex items-center px-4 py-3 hover:bg-gray-800 transition-colors"
          >
            <span className={!isOpen ? "mx-auto" : ""}>
              {item.name}
            </span>
          </a>
        ))}
      </nav>
    </aside>
  )
}
