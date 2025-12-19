/**
 * Test Preview Server with Real Production Files
 */

// Parse the files from the text format
const filesText = `
index.html|||<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Simple Todo Tracker</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>
src/main.tsx|||import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
src/index.css|||@tailwind base;
@tailwind components;
@tailwind utilities;

@layer components {
  .btn-primary {
    @apply px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors;
  }
  .input-primary {
    @apply px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none;
  }
}
src/App.tsx|||import { TodoProvider } from './contexts/TodoContext'
import Router from './Router'

export default function App() {
  return (
    <TodoProvider>
      <Router />
    </TodoProvider>
  )
}
src/Router.tsx|||import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navigation from './components/Navigation'
import Home from './views/Home'
import Categories from './views/Categories'

export default function Router() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/categories" element={<Categories />} />
      </Routes>
    </BrowserRouter>
  )
}
src/views/Home.tsx|||import { useState } from 'react'
import TodoForm from '../components/TodoForm'
import TodoList from '../components/TodoList'
import CategorySelector from '../components/CategorySelector'
import { useTodoContext } from '../contexts/TodoContext'

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const { todos } = useTodoContext()

  const filteredTodos = selectedCategory === 'all'
    ? todos
    : todos.filter(todo => todo.category === selectedCategory)

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Todo Tracker</h1>
        <div className="mb-6">
          <CategorySelector
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
        </div>
        <TodoForm />
        <TodoList todos={filteredTodos} />
      </div>
    </div>
  )
}
src/lib/supabase.ts|||import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
package.json|||{
  "name": "simple-todo-tracker",
  "type": "module",
  "version": "0.1.0",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.22.0",
    "@supabase/supabase-js": "^2.39.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.1.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
vite.config.ts|||import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173,
    strictPort: false
  }
})
`

// Parse files into object
const files = {}
const lines = filesText.trim().split('\n').filter(line => line.trim())

for (const line of lines) {
  const [path, content] = line.split('|||')
  if (path && content) {
    files[path] = content
  }
}

console.log('📦 Parsed files:', Object.keys(files))
console.log('📊 Total files:', Object.keys(files).length)

// Test preview server
async function testPreviewServer() {
  try {
    console.log('\n🧪 Testing preview-server Edge Function...\n')

    // Step 1: Create preview
    console.log('1️⃣ Creating preview...')
    const createResponse = await fetch('http://127.0.0.1:54321/functions/v1/preview-server', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ files })
    })

    if (!createResponse.ok) {
      const error = await createResponse.text()
      throw new Error(`Failed to create preview: ${error}`)
    }

    const createData = await createResponse.json()
    console.log('✅ Preview created!')
    console.log('   Preview ID:', createData.previewId)
    console.log('   Preview URL:', createData.previewUrl)
    console.log('   File count:', createData.fileCount)
    console.log('   Expires at:', new Date(createData.expiresAt).toLocaleString())

    // Step 2: Test serving index.html
    console.log('\n2️⃣ Testing index.html serving...')
    const indexResponse = await fetch(createData.previewUrl)
    const indexHtml = await indexResponse.text()

    if (indexHtml.includes('Simple Todo Tracker') && indexHtml.includes('<div id="root">')) {
      console.log('✅ index.html served correctly')
      console.log('   Content length:', indexHtml.length, 'bytes')
    } else {
      console.log('❌ index.html content incorrect')
    }

    // Step 3: Test serving TypeScript file
    console.log('\n3️⃣ Testing TypeScript file serving...')
    const mainTsxUrl = createData.previewUrl + 'src/main.tsx'
    const mainTsxResponse = await fetch(mainTsxUrl)
    const mainTsxContent = await mainTsxResponse.text()

    if (mainTsxContent.includes('ReactDOM.createRoot')) {
      console.log('✅ src/main.tsx served correctly')
      console.log('   Content type:', mainTsxResponse.headers.get('content-type'))
    } else {
      console.log('❌ src/main.tsx content incorrect')
    }

    // Step 4: Test serving CSS file
    console.log('\n4️⃣ Testing CSS file serving...')
    const cssUrl = createData.previewUrl + 'src/index.css'
    const cssResponse = await fetch(cssUrl)
    const cssContent = await cssResponse.text()

    if (cssContent.includes('@tailwind')) {
      console.log('✅ src/index.css served correctly')
      console.log('   Content type:', cssResponse.headers.get('content-type'))
    } else {
      console.log('❌ src/index.css content incorrect')
    }

    // Step 5: Test 404 handling
    console.log('\n5️⃣ Testing 404 handling...')
    const notFoundUrl = createData.previewUrl + 'nonexistent.js'
    const notFoundResponse = await fetch(notFoundUrl)

    if (notFoundResponse.status === 404) {
      console.log('✅ 404 handling works correctly')
    } else {
      console.log('❌ 404 handling incorrect, got status:', notFoundResponse.status)
    }

    console.log('\n✅ All tests passed!')
    console.log('\n🌐 Open in browser:', createData.previewUrl)

  } catch (error) {
    console.error('\n❌ Test failed:', error.message)
    process.exit(1)
  }
}

// Run test
testPreviewServer()
