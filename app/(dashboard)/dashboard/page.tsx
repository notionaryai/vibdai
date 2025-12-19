'use client'

import { useState, useEffect, Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { LoadingSpinner, useToast, Toast } from '@/components/shared'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { useProjectStore } from '@/lib/stores/projects'
import { projectsApi } from '@/lib/api/projects'
import { withErrorHandling } from '@/lib/utils/error-handler'
import { SettingsModal } from '@/components/dashboard/SettingsModal'
import { createSupabaseBrowser } from '@/app/lib/supabase'
import { initiateGitHubOAuth, getUserGitHubConnection } from '@/lib/github-integration'
import {
  Paperclip,
  Send,
  BarChart3,
  Dumbbell,
  Star,
  Gamepad2,
  Settings,
  Github,
  PanelRight
} from 'lucide-react'

function DashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [prompt, setPrompt] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [user, setUser] = useState<{ email: string; name: string } | null>(null)
  const [githubConnected, setGithubConnected] = useState(false)
  const { toasts, success, error } = useToast()

  // Get state and actions from store
  const { projects, loading, setProjects, addProject, setLoading, setError } = useProjectStore()

  // Check for openSettings query parameter on mount
  useEffect(() => {
    const shouldOpenSettings = searchParams.get('openSettings')
    if (shouldOpenSettings === 'true') {
      setSettingsOpen(true)
      // Remove the query parameter from URL to clean it up
      window.history.replaceState({}, '', '/dashboard')
    }
  }, [searchParams])

  // Get current user and GitHub connection status
  useEffect(() => {
    const getUser = async () => {
      const supabase = createSupabaseBrowser()
      const { data: { user: authUser } } = await supabase.auth.getUser()

      if (authUser) {
        setUser({
          email: authUser.email || '',
          name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'User'
        })

        // Check GitHub connection
        const connection = await getUserGitHubConnection(authUser.id)
        setGithubConnected(connection !== null)
      }
    }

    getUser()
  }, [])

  // Check for GitHub OAuth success/error
  useEffect(() => {
    const githubSuccess = searchParams.get('github_success')
    const githubError = searchParams.get('github_error')

    if (githubSuccess) {
      success('GitHub connected successfully!')
      setGithubConnected(true)
      window.history.replaceState({}, '', '/dashboard')
    }

    if (githubError) {
      error(`GitHub connection failed: ${githubError}`)
      window.history.replaceState({}, '', '/dashboard')
    }
  }, [searchParams, success, error])

  // Auto-fill prompt from landing page if user came from signup
  useEffect(() => {
    const savedPrompt = sessionStorage.getItem('vibd_initial_prompt')
    if (savedPrompt) {
      setPrompt(savedPrompt)
      // Clear it after using so it doesn't persist on subsequent visits
      sessionStorage.removeItem('vibd_initial_prompt')
    }
  }, [])

  // GitHub connection handler
  const handleGitHubConnect = () => {
    if (githubConnected) {
      success('GitHub is already connected!')
    } else {
      const oauthUrl = initiateGitHubOAuth()
      window.location.href = oauthUrl
    }
  }

  // Auto-close sidebar on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarOpen(false)
      } else {
        setSidebarOpen(true)
      }
    }

    // Set initial state
    handleResize()

    // Add event listener
    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const quickStartTemplates = [
    { icon: BarChart3, label: 'Habit tracker', color: 'text-gray-600', prompt: 'Create a habit tracking app with daily check-ins and progress visualization' },
    { icon: Dumbbell, label: 'Fitness tracker', color: 'text-gray-600', prompt: 'Build a fitness tracking app with workout logging and progress charts' },
    { icon: Star, label: 'Playful onboarding flow', color: 'text-gray-600', prompt: 'Design a playful and engaging onboarding flow for a mobile app' },
    { icon: Gamepad2, label: 'Fun memory game', color: 'text-gray-600', prompt: 'Create a fun memory matching game with multiple difficulty levels' },
    { icon: Settings, label: 'Multiplayer 4 in a row', color: 'text-gray-600', prompt: 'Build a multiplayer Connect 4 game with real-time gameplay' }
  ]

  // Load projects on mount
  useEffect(() => {
    const loadProjects = async () => {
      const data = await withErrorHandling(
        () => projectsApi.list(),
        (err) => error(err),
        setLoading,
        'Load Projects'
      )
      if (data) {
        setProjects(data)
      }
    }

    loadProjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Create a new project
  const handleCreateProject = async () => {
    const fullPrompt = prompt.trim()

    // Extract a clean project name from the prompt (first 4-5 words or max 40 chars)
    let projectName = 'New App'
    if (fullPrompt) {
      const words = fullPrompt.split(' ')
      const shortName = words.slice(0, 5).join(' ')
      projectName = shortName.length > 40 ? shortName.substring(0, 40) + '...' : shortName
    }

    const newProject = await withErrorHandling(
      () => projectsApi.create({
        name: projectName,
        initial_prompt: fullPrompt || null,
        status: 'draft'
      }),
      (err) => error(err),
      setLoading,
      'Create Project'
    )

    if (newProject) {
      addProject(newProject)
      success(`Project "${projectName}" created!`)
      setPrompt('')

      // Navigate to the new project page with the prompt
      const encodedPrompt = encodeURIComponent(fullPrompt)
      router.push(`/project/${newProject.id}?prompt=${encodedPrompt}`)
    }
  }

  // Create project from template
  const handleTemplateClick = async (template: typeof quickStartTemplates[0]) => {
    const newProject = await withErrorHandling(
      () => projectsApi.create({
        name: template.label,
        initial_prompt: template.prompt,
        status: 'draft'
      }),
      (err) => error(err),
      setLoading,
      'Create Project'
    )

    if (newProject) {
      addProject(newProject)
      success(`Project "${template.label}" created!`)

      // Navigate to the new project page with the template prompt
      const encodedPrompt = encodeURIComponent(template.prompt)
      router.push(`/project/${newProject.id}?prompt=${encodedPrompt}`)
    }
  }

  const greeting = () => {
    const now = new Date()
    const hour = now.getHours()

    // More precise time-based greetings based on user's local timezone
    if (hour >= 5 && hour < 12) return 'Good morning'
    if (hour >= 12 && hour < 17) return 'Good afternoon'
    return 'Good evening' // 17:00 - 04:59 (including late night/early morning)
  }

  return (
    <div className="h-screen flex bg-gray-100 dark:bg-[#030303]">
      {/* Sidebar */}
      <AppSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        user={user}
        onNewApp={handleCreateProject}
        newAppDisabled={loading}
      >
        {/* Project List */}
        {loading ? (
          <div className="flex justify-center">
            <LoadingSpinner size="sm" />
          </div>
        ) : projects.length === 0 ? (
          <div className="text-sm text-gray-500 dark:text-gray-400">No previous apps</div>
        ) : (
          <div className="space-y-3">
            {projects.map((project) => (
              <Link key={project.id} href={`/project/${project.id}`} className="block mb-3">
                <div className="text-sm text-white font-medium cursor-pointer px-4 py-3 rounded-lg bg-[#2A2A2A] hover:bg-[#3A3A3A] transition-colors">
                  {project.name}
                </div>
              </Link>
            ))}
          </div>
        )}
      </AppSidebar>

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#1D1D1D] rounded-3xl ml-2 my-4 mr-4 shadow-sm">
        {/* Top Bar */}
        <div className="h-16 bg-transparent border-b border-gray-200 dark:border-[#2A2A2A] flex items-center justify-between pl-3 pr-6">
          <div className="flex items-center gap-1">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(true)}
                className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-[#2A2A2A]"
              >
                <PanelRight className="h-4 w-4 text-gray-600 dark:text-gray-300" />
              </Button>
            )}
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 flex items-center justify-center">
                <Image src="/vibd-logo-white.png" alt="VIBD" width={20} height={20} />
              </div>
              <span className="text-sm text-gray-600 dark:text-gray-300">VIBD</span>
            </div>
          </div>

          {/* Settings Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSettingsOpen(true)}
            className="h-9 w-9 p-0 hover:bg-gray-100 dark:hover:bg-[#2A2A2A] rounded-lg"
          >
            <Settings className="h-4 w-4 text-gray-600 dark:text-gray-300" />
          </Button>
        </div>

        {/* Main Dashboard Content */}
        <div className="flex-1 flex items-center justify-center p-8 bg-transparent">
          <div className="max-w-2xl w-full">

            {/* Greeting and Title */}
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                {greeting()}
              </h1>
              <p className="text-xl text-gray-500 dark:text-gray-400">
                What do you want to create?
              </p>
            </div>

            {/* Chat Input */}
            <div className="mb-8">
              <div className="rounded-2xl bg-gray-100 dark:bg-[#181818] shadow-lg dark:shadow-xl focus-within:bg-white dark:focus-within:bg-[#2A2A2A] focus-within:ring-2 focus-within:ring-black dark:focus-within:ring-[#F5D563] transition-all">
                {/* Input Field */}
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ask VIBD..."
                  className="w-full min-h-16 max-h-32 px-6 py-4 bg-transparent border-0 outline-none text-lg text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 resize-none"
                  rows={1}
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                    e.currentTarget.style.height = 'auto';
                    e.currentTarget.style.height = Math.min(e.currentTarget.scrollHeight, 128) + 'px';
                  }}
                />

                {/* Icon Row */}
                <div className="flex items-center justify-between px-4 pb-4">
                  {/* Left Icons */}
                  <div className="flex items-center gap-3">
                    <button
                      className="w-10 h-10 rounded-full hover:bg-gray-600 dark:hover:bg-gray-700 flex items-center justify-center transition-colors"
                      style={{ backgroundColor: '#1D1D1D' }}
                    >
                      <Paperclip className="h-5 w-5 text-white" />
                    </button>
                    <button
                      onClick={handleGitHubConnect}
                      className="w-10 h-10 rounded-full hover:bg-gray-600 dark:hover:bg-gray-700 flex items-center justify-center transition-colors"
                      style={{ backgroundColor: githubConnected ? '#10b981' : '#1D1D1D' }}
                      title={githubConnected ? 'GitHub connected' : 'Connect GitHub'}
                    >
                      <Github className="h-5 w-5 text-white" />
                    </button>
                  </div>

                  {/* Right Send Button */}
                  <Button
                    onClick={handleCreateProject}
                    size="sm"
                    className="h-10 w-10 p-0 rounded-full bg-[#FFDF7D] hover:bg-[#FFD700] text-black shadow-md hover:shadow-lg transition-all"
                    disabled={!prompt.trim() || loading}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Quick Start Templates */}
            <div className="flex flex-wrap justify-center gap-3">
              {quickStartTemplates.map((template, index) => (
                <Button
                  key={index}
                  variant="outline"
                  onClick={() => handleTemplateClick(template)}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2 rounded-full border-gray-200 dark:border-[#2A2A2A] bg-white dark:bg-[#181818] hover:bg-gray-50 dark:hover:bg-[#2A2A2A] text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-all"
                >
                  <template.icon className={`h-4 w-4 ${template.color}`} />
                  <span className="text-sm">{template.label}</span>
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-[#2A2A2A] bg-transparent px-6 py-4">
          <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
            <div>© 2025 VIBD Labs, Inc. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <button className="hover:text-gray-700 dark:hover:text-gray-200 transition-colors">Careers</button>
              <button className="hover:text-gray-700 dark:hover:text-gray-200 transition-colors">Terms of Service</button>
              <button className="hover:text-gray-700 dark:hover:text-gray-200 transition-colors">Privacy Policy</button>
              <div className="w-6 h-6 bg-blue-500 rounded flex items-center justify-center">
                <span className="text-white text-xs font-bold">?</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} />
        ))}
      </div>

      {/* Settings Modal */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white dark:bg-gray-950 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>}>
      <DashboardContent />
    </Suspense>
  )
}