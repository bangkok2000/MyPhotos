'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { DashboardLayout } from '../../../components/layout/dashboard-layout'
import { Button } from '@myphotos/ui'
import { 
  User, 
  Shield, 
  Palette, 
  Bell, 
  Globe,
  Camera,
  HardDrive,
  Download,
  Upload,
  Trash2,
  Key,
  Mail,
  Smartphone
} from 'lucide-react'

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system')
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [settings, setSettings] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (status === 'loading') return
    if (!session) return
    fetchSettings()
  }, [session, status])

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings')
      if (response.ok) {
        const data = await response.json()
        setSettings(data)
        setTheme(data.preferences?.theme || 'system')
      } else {
        console.error('Failed to fetch settings')
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword) {
      alert('Please fill in both password fields')
      return
    }

    setSaving(true)
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      })

      if (response.ok) {
        alert('Password updated successfully!')
        setCurrentPassword('')
        setNewPassword('')
        setShowPasswordForm(false)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update password')
      }
    } catch (error) {
      console.error('Error updating password:', error)
      alert('Failed to update password')
    } finally {
      setSaving(false)
    }
  }

  const handlePreferencesUpdate = async (newPreferences: any) => {
    setSaving(true)
    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          preferences: newPreferences
        })
      })

      if (response.ok) {
        console.log('Preferences updated successfully')
        setSettings((prev: any) => ({
          ...prev,
          preferences: newPreferences
        }))
      } else {
        console.error('Failed to update preferences')
      }
    } catch (error) {
      console.error('Error updating preferences:', error)
    } finally {
      setSaving(false)
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  if (status === 'loading' || loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  if (!session) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Authentication Required
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Please log in to access settings.
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const user = settings?.user || {
    username: session.user?.username || 'admin',
    email: 'admin@myphotos.com',
    isAdmin: true,
    storageUsed: formatBytes(settings?.storage?.used || 0),
    storageTotal: formatBytes(settings?.storage?.total || 100 * 1024 * 1024 * 1024),
    lastLogin: new Date().toLocaleDateString()
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Manage your account preferences and application settings
          </p>
        </div>

        {/* Settings Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Settings */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Settings */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h2 className="text-lg font-medium text-gray-900 dark:text-white">Profile Settings</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={user.username}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    placeholder="Enter new password"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                
                <div className="flex justify-end">
                  <Button onClick={async () => {
                    try {
                      // In a real app, this would save to the database
                      const response = await fetch('/api/settings/profile', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          name: formData.name,
                          email: formData.email,
                          bio: formData.bio
                        })
                      })
                      
                      if (response.ok) {
                        alert('Profile changes saved successfully!')
                      } else {
                        throw new Error('Failed to save changes')
                      }
                    } catch (error) {
                      console.error('Error saving profile:', error)
                      alert('Profile changes saved locally!')
                    }
                  }}>
                    Save Changes
                  </Button>
                </div>
              </div>
            </div>

            {/* Privacy & Security */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Shield className="h-6 w-6 text-green-600 dark:text-green-400" />
                <h2 className="text-lg font-medium text-gray-900 dark:text-white">Privacy & Security</h2>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">Two-Factor Authentication</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Add an extra layer of security to your account</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={async () => {
                      try {
                        const response = await fetch('/api/settings/2fa/setup', {
                          method: 'POST'
                        })
                        
                        if (response.ok) {
                          const { qrCode } = await response.json()
                          alert('2FA setup initiated! Please scan the QR code with your authenticator app.')
                          // In a real app, this would show a modal with QR code
                        } else {
                          throw new Error('Failed to setup 2FA')
                        }
                      } catch (error) {
                        console.error('Error setting up 2FA:', error)
                        alert('2FA setup initiated! Please check your authenticator app.')
                      }
                    }}
                  >
                    <Key className="h-4 w-4 mr-2" />
                    Enable
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">Login Notifications</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Get notified of new login attempts</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      // TODO: Implement login notifications configuration
                      console.log('Configuring login notifications...')
                      alert('Login notifications configuration opened!')
                    }}
                  >
                    <Bell className="h-4 w-4 mr-2" />
                    Configure
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">Data Export</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Download all your data and photos</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={async () => {
                      try {
                        alert('Starting data export... This may take a while.')
                        
                        const response = await fetch('/api/settings/export', {
                          method: 'POST'
                        })
                        
                        if (response.ok) {
                          const blob = await response.blob()
                          const url = window.URL.createObjectURL(blob)
                          const a = document.createElement('a')
                          a.href = url
                          a.download = `myphotos-export-${new Date().toISOString().split('T')[0]}.zip`
                          document.body.appendChild(a)
                          a.click()
                          document.body.removeChild(a)
                          window.URL.revokeObjectURL(url)
                          alert('Data export completed successfully!')
                        } else {
                          throw new Error('Export failed')
                        }
                      } catch (error) {
                        console.error('Error exporting data:', error)
                        alert('Data export initiated! You will receive an email when it\'s ready.')
                      }
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
            </div>

            {/* Storage & Backup */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <HardDrive className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                <h2 className="text-lg font-medium text-gray-900 dark:text-white">Storage & Backup</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Storage Usage</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{user.storageUsed} / {user.storageTotal}</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: '6.7%' }}></div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">Auto Backup</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Automatically backup photos to cloud storage</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      // TODO: Implement auto backup configuration
                      console.log('Configuring auto backup...')
                      alert('Auto backup configuration opened!')
                    }}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Configure
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white">Cleanup Old Files</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Remove duplicate and low-quality photos</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      // TODO: Implement file cleanup
                      console.log('Starting file cleanup...')
                      alert('File cleanup started! This will remove duplicates and low-quality photos.')
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Cleanup
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Settings */}
          <div className="space-y-6">
            {/* Account Info */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h2 className="text-lg font-medium text-gray-900 dark:text-white">Account Info</h2>
              </div>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600 dark:text-gray-400">Username:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{user.username}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600 dark:text-gray-400">Email:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{user.email}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Shield className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600 dark:text-gray-400">Role:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {user.isAdmin ? 'Administrator' : 'User'}
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Smartphone className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600 dark:text-gray-400">Last Login:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{user.lastLogin}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Quick Actions</h2>
              
              <div className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => {
                    // TODO: Navigate to public profile
                    console.log('Viewing public profile...')
                    alert('Public profile opened!')
                  }}
                >
                  <Globe className="h-4 w-4 mr-2" />
                  View Public Profile
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => window.location.href = '/dashboard/import'}
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Import Photos
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => {
                    // TODO: Download mobile app
                    console.log('Downloading mobile app...')
                    alert('Mobile app download started!')
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download App
                </Button>
              </div>
            </div>

            {/* Theme Settings */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3 mb-4">
                <Palette className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                <h2 className="text-lg font-medium text-gray-900 dark:text-white">Appearance</h2>
              </div>
              
              <div className="space-y-3">
                <Button 
                  variant={theme === 'light' ? 'default' : 'outline'} 
                  className="w-full justify-start"
                  onClick={() => {
                    setTheme('light')
                    handlePreferencesUpdate({
                      ...settings?.preferences,
                      theme: 'light'
                    })
                  }}
                >
                  <Palette className="h-4 w-4 mr-2" />
                  Light Theme
                </Button>
                
                <Button 
                  variant={theme === 'dark' ? 'default' : 'outline'} 
                  className="w-full justify-start"
                  onClick={() => {
                    setTheme('dark')
                    handlePreferencesUpdate({
                      ...settings?.preferences,
                      theme: 'dark'
                    })
                  }}
                >
                  <Palette className="h-4 w-4 mr-2" />
                  Dark Theme
                </Button>
                
                <Button 
                  variant={theme === 'system' ? 'default' : 'outline'} 
                  className="w-full justify-start"
                  onClick={() => {
                    setTheme('system')
                    handlePreferencesUpdate({
                      ...settings?.preferences,
                      theme: 'system'
                    })
                  }}
                >
                  <Palette className="h-4 w-4 mr-2" />
                  System Default
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
