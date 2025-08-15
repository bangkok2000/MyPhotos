import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { db } from './database'
import bcrypt from 'bcryptjs'

// Extend the built-in session types
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      username: string
      isAdmin: boolean
      role: 'admin' | 'user' | 'moderator'
      preferences: any
    }
  }
  
  interface User {
    id: string
    username: string
    isAdmin: boolean
    role: 'admin' | 'user' | 'moderator'
    preferences: any
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    username: string
    isAdmin: boolean
    role: 'admin' | 'user' | 'moderator'
    preferences: any
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null
        }

        try {
          const user = await db.findUserByUsername(credentials.username)

          if (!user || !user.passwordHash) {
            return null
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          )

          if (!isPasswordValid) {
            return null
          }

          return {
            id: user.id,
            username: user.username,
            isAdmin: Boolean(user.isAdmin),
            role: (user as any).role || (user.isAdmin ? 'admin' : 'user'),
            preferences: user.preferences
          }
        } catch (error) {
          console.error('Auth error:', error)
          return null
        }
      }
    })
  ],
  session: {
    strategy: 'jwt'
  },
  pages: {
    signIn: '/auth/login',
    error: '/auth/error'
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.username = user.username
        token.isAdmin = user.isAdmin
        token.role = user.role
        token.preferences = user.preferences
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id
        session.user.username = token.username
        session.user.isAdmin = token.isAdmin
        session.user.role = token.role
        session.user.preferences = token.preferences
      }
      return session
    }
  },
  secret: process.env.NEXTAUTH_SECRET || 'your-secret-key-here'
}
