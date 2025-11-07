import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
          include: {
            role: {
              select: {
                id: true,
                name: true,
                permissions: true
              }
            },
            store: {
              select: {
                id: true,
                code: true,
                name: true,
                type: true
              }
            }
          }
        })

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

        if (user.status !== 'ACTIVE') {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role ? {
            id: user.role.id,
            name: user.role.name,
            permissions: Array.isArray(user.role.permissions) ? user.role.permissions as string[] : []
          } : undefined,
          store: user.store ? {
            id: user.store.id,
            code: user.store.code,
            name: user.store.name,
            type: user.store.type
          } : undefined,
          permissions: Array.isArray(user.role?.permissions) ? user.role.permissions as string[] : []
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
        token.store = user.store
        token.permissions = user.permissions
      }
      return token
    },
    async session({ session, token }) {
      if (token && token.sub) {
        session.user.id = token.sub
        session.user.role = token.role
        session.user.store = token.store
        session.user.permissions = token.permissions
      }
      return session
    }
  },
  pages: {
    signIn: "/login",
    error: "/auth/error"
  }
}