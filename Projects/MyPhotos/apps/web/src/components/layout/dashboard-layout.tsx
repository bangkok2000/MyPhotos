'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  Image, 
  FolderOpen, 
  Search, 
  Settings, 
  LogOut,
  Menu,
  X,
  Home,
  Upload,
  Users,
  MapPin,
  Share2,
  BarChart3,
  Shield
} from 'lucide-react'
import { Button } from '@myphotos/ui'
import { useSession, signOut } from 'next-auth/react'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()
  const { data: session, status } = useSession()

  // Redirect to login if not authenticated (temporarily disabled for development)
  // if (status === 'loading') {
  //   return (
  //     <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
  //       <div className="text-center">
  //         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
  //         <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
  //       </div>
  //     </div>
  //   )
  // }

  // if (status === 'unauthenticated') {
  //   window.location.href = '/auth/login'
  //   return null
  // }

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Import', href: '/dashboard/import', icon: Upload },
    { name: 'Library', href: '/dashboard/library', icon: Image },
    { name: 'Albums', href: '/dashboard/albums', icon: FolderOpen },
    { name: 'People', href: '/dashboard/people', icon: Users },
    { name: 'Places', href: '/dashboard/places', icon: MapPin },
    { name: 'Search', href: '/dashboard/search', icon: Search },
    { name: 'Share', href: '/dashboard/share', icon: Share2 },
    { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
    { name: 'Admin', href: '/dashboard/admin', icon: Shield },
  ]

  const handleSignOut = () => {
    signOut({ callbackUrl: '/' })
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 flex w-72 flex-col glass border-r border-border/50">
          <div className="flex h-20 items-center justify-between px-6">
            <h1 className="text-2xl font-bold text-gradient pulse-glow">✨ MyPhotos</h1>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(false)}
              className="glass rounded-2xl hover:bg-gradient-primary/10"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          <nav className="flex-1 space-y-3 px-4 py-6">
            {navigation.map((item, index) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`group flex items-center px-4 py-3 text-sm font-semibold rounded-2xl transition-all duration-300 hover-lift ${
                    isActive
                      ? 'bg-gradient-primary text-white shadow-lg neon-border'
                      : 'text-muted-foreground hover:text-foreground glass hover:bg-gradient-primary/10'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className={`mr-4 h-5 w-5 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                  {item.name}
                  {isActive && <div className="ml-auto w-2 h-2 bg-white rounded-full animate-pulse"></div>}
                </Link>
              )
            })}
          </nav>
          <div className="border-t border-border/50 p-6">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start glass rounded-2xl hover:bg-gradient-primary/10 text-muted-foreground hover:text-foreground transition-all duration-300 p-4"
              onClick={handleSignOut}
            >
              <LogOut className="mr-4 h-5 w-5" />
              Sign Out 👋
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col">
        <div className="flex flex-col flex-grow glass border-r border-border/50 relative">
          <div className="absolute top-0 left-0 w-full h-40 bg-gradient-primary opacity-5 blur-3xl"></div>
          
          <div className="flex h-20 items-center px-6 relative z-10">
            <Link href="/dashboard" className="flex items-center group">
              <div className="p-2 bg-gradient-primary rounded-2xl mr-3 group-hover:scale-110 transition-transform duration-300">
                <Image className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gradient pulse-glow">MyPhotos</h1>
            </Link>
          </div>
          
          <nav className="flex-1 space-y-3 px-4 py-6 relative z-10">
            {navigation.map((item, index) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`group flex items-center px-4 py-3 text-sm font-semibold rounded-2xl transition-all duration-300 hover-lift relative ${
                    isActive
                      ? 'bg-gradient-primary text-white shadow-lg'
                      : 'text-muted-foreground hover:text-foreground glass hover:bg-gradient-primary/10'
                  }`}
                >
                  <item.icon className={`mr-4 h-5 w-5 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                  {item.name}
                  {isActive && (
                    <>
                      <div className="ml-auto w-2 h-2 bg-white rounded-full animate-pulse"></div>
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
                    </>
                  )}
                </Link>
              )
            })}
          </nav>
          
          <div className="border-t border-border/50 p-6 relative z-10">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start glass rounded-2xl hover:bg-gradient-primary/10 text-muted-foreground hover:text-foreground transition-all duration-300 p-4 group"
              onClick={handleSignOut}
            >
              <LogOut className="mr-4 h-5 w-5 group-hover:scale-110 transition-transform duration-300" />
              Sign Out 👋
            </Button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-72">
        {/* Mobile header */}
        <div className="sticky top-0 z-40 flex h-20 shrink-0 items-center gap-x-4 border-b border-border/50 glass backdrop-blur-xl px-6 lg:hidden">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            className="glass rounded-2xl hover:bg-gradient-primary/10 transition-all duration-300"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-x-4 lg:gap-x-6">
            <Link href="/dashboard" className="flex items-center group">
              <div className="p-1.5 bg-gradient-primary rounded-xl mr-3 group-hover:scale-110 transition-transform duration-300">
                <Image className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gradient">MyPhotos</span>
            </Link>
          </div>
        </div>

        {/* Page content */}
        <main className="py-6 px-4 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
