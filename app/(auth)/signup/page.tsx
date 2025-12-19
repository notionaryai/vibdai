'use client'

import { useState, useEffect, Suspense } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createSupabaseBrowser } from '@/app/lib/supabase'
import Link from 'next/link'
import Image from 'next/image'
import { Loader2, AlertCircle, Sparkles } from 'lucide-react'
import { useSearchParams } from 'next/navigation'

const signupSchema = z
  .object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Password confirmation is required'),
    fullName: z.string().min(2, 'Full name must be at least 2 characters')
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword']
  })

type SignupForm = z.infer<typeof signupSchema>

function SignupContent() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [savedPrompt, setSavedPrompt] = useState<string | null>(null)
  const searchParams = useSearchParams()

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema)
  })

  // Get prompt from URL or sessionStorage
  useEffect(() => {
    const promptFromUrl = searchParams.get('prompt')
    const promptFromStorage = sessionStorage.getItem('vibd_initial_prompt')

    if (promptFromUrl) {
      setSavedPrompt(promptFromUrl)
      sessionStorage.setItem('vibd_initial_prompt', promptFromUrl)
    } else if (promptFromStorage) {
      setSavedPrompt(promptFromStorage)
    }
  }, [searchParams])

  const onSubmit = async (data: SignupForm) => {
    setLoading(true)
    setMessage('')

    try {
      const supabase = createSupabaseBrowser()
      const { error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.fullName
          }
        }
      })

      if (error) {
        setMessage(error.message)
      } else {
        setMessage('Account created! Redirecting to dashboard...')
        // Redirect to dashboard after successful signup
        setTimeout(() => {
          window.location.href = '/dashboard'
        }, 1500)
      }
    } catch {
      setMessage('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#030303]">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="h-10 w-10 flex items-center justify-center">
              <Image src="/vibd-logo-white.png" alt="VIBD" width={32} height={32} />
            </div>
            <span className="text-2xl font-bold text-white">VIBD</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Create your account</h1>
          <p className="text-gray-400">Start building apps with AI in minutes</p>
        </div>

        {/* Show saved prompt if exists */}
        {savedPrompt && (
          <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-400 mb-1">Your idea is ready!</p>
                <p className="text-sm text-gray-300 italic">"{savedPrompt}"</p>
                <p className="text-xs text-gray-500 mt-2">Sign up to start building this app →</p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="bg-[#1D1D1D] rounded-2xl p-8 border border-[#2A2A2A]">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
              <input
                type="text"
                {...register('fullName')}
                className="w-full px-4 py-3 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFDF7D] focus:border-transparent transition-all"
                placeholder="John Doe"
              />
              {errors.fullName && (
                <p className="text-red-400 text-sm mt-2 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
              <input
                type="email"
                {...register('email')}
                className="w-full px-4 py-3 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFDF7D] focus:border-transparent transition-all"
                placeholder="your@email.com"
              />
              {errors.email && (
                <p className="text-red-400 text-sm mt-2 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
              <input
                type="password"
                {...register('password')}
                className="w-full px-4 py-3 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFDF7D] focus:border-transparent transition-all"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="text-red-400 text-sm mt-2 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Confirm Password
              </label>
              <input
                type="password"
                {...register('confirmPassword')}
                className="w-full px-4 py-3 bg-[#2A2A2A] border border-[#3A3A3A] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFDF7D] focus:border-transparent transition-all"
                placeholder="••••••••"
              />
              {errors.confirmPassword && (
                <p className="text-red-400 text-sm mt-2 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full px-6 py-4 bg-[#FFDF7D] hover:bg-[#FFD700] text-black font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

            {/* Message */}
            {message && (
              <div
                className={`p-4 rounded-lg flex items-start gap-2 ${
                  message.includes('created')
                    ? 'bg-green-500/10 border border-green-500/20'
                    : 'bg-red-500/10 border border-red-500/20'
                }`}
              >
                <AlertCircle
                  className={`w-5 h-5 flex-shrink-0 ${
                    message.includes('created') ? 'text-green-400' : 'text-red-400'
                  }`}
                />
                <p
                  className={`text-sm ${
                    message.includes('created') ? 'text-green-400' : 'text-red-400'
                  }`}
                >
                  {message}
                </p>
              </div>
            )}
          </form>
        </div>

        {/* Links */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-400">
            Already have an account?{' '}
            <Link href="/login" className="text-[#FFDF7D] hover:text-[#FFD700] font-medium">
              Sign in
            </Link>
          </p>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-xs text-gray-600">© 2025 VIBD Labs, Inc. All rights reserved.</p>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#030303]">
        <Loader2 className="w-8 h-8 animate-spin text-[#FFDF7D]" />
      </div>
    }>
      <SignupContent />
    </Suspense>
  )
}
