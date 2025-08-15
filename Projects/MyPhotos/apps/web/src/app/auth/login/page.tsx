'use client'

import { useState } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@myphotos/ui'
import Link from 'next/link'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const result = await signIn('credentials', {
        username,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid username or password')
      } else {
        const session = await getSession()
        if (session) {
          router.push('/dashboard')
        }
      }
    } catch (error) {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      {/* Epic background */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-muted"></div>
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-gradient-primary opacity-20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-gradient-secondary opacity-20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-accent opacity-10 rounded-full blur-3xl animate-pulse delay-500"></div>

      <div className="max-w-md w-full space-y-8 relative z-10">
        <div className="text-center space-y-4 stagger-animation">
          <div className="space-y-2">
            <h1 className="text-5xl md:text-6xl font-bold text-gradient pulse-glow">
              ✨ MyPhotos
            </h1>
            <div className="h-1 w-24 mx-auto bg-gradient-primary rounded-full"></div>
          </div>
          <p className="text-xl text-muted-foreground">
            Welcome back, creator! 📸
          </p>
        </div>

        <div className="glass neon-border p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-primary opacity-5 rounded-full blur-2xl"></div>
          
          <form className="space-y-6 relative z-10" onSubmit={handleSubmit}>
            {error && (
              <div className="glass border-red-500/50 bg-red-500/10 text-red-400 px-6 py-4 rounded-2xl text-sm font-medium flex items-center space-x-3">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="username" className="block text-sm font-semibold text-foreground uppercase tracking-wider">
                ✨ Username
              </label>
              <div className="relative">
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-6 py-4 glass rounded-2xl placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-foreground font-medium transition-all duration-300 hover:shadow-lg"
                  placeholder="Enter your creative username ✨"
                />
                <div className="absolute inset-0 rounded-2xl bg-gradient-primary opacity-0 hover:opacity-5 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-semibold text-foreground uppercase tracking-wider">
                🔒 Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-6 py-4 glass rounded-2xl placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-foreground font-medium transition-all duration-300 hover:shadow-lg"
                  placeholder="Your secret key 🗝️"
                />
                <div className="absolute inset-0 rounded-2xl bg-gradient-primary opacity-0 hover:opacity-5 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full btn-primary text-lg font-bold py-4 relative overflow-hidden group"
              disabled={isLoading}
            >
              <span className="relative z-10">
                {isLoading ? '🚀 Launching...' : '✨ Let\'s Go!'}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
            </button>
          </form>

          <div className="mt-8 text-center space-y-3">
            <div className="w-12 h-px bg-gradient-primary mx-auto"></div>
            <p className="text-sm text-muted-foreground font-medium">
              🎮 Demo credentials: <span className="text-gradient font-bold">admin</span> / <span className="text-gradient font-bold">admin123</span>
            </p>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-1 h-1 bg-gradient-primary rounded-full animate-pulse"></div>
              <span className="text-xs text-muted-foreground">Ready to create magic?</span>
              <div className="w-1 h-1 bg-gradient-primary rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <Link 
            href="/" 
            className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 text-sm"
          >
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}
