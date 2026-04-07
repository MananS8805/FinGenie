import { Session, User } from '@supabase/supabase-js'

import { supabase } from './supabase'

type AppUser = {
  id: string
  email: string
  name: string
  phone: string
}

function mapUser(user: User | null | undefined): AppUser | null {
  if (!user) return null

  return {
    id: user.id,
    email: user.email ?? '',
    name: (user.user_metadata?.name as string | undefined) ?? user.user_metadata?.full_name ?? '',
    phone: (user.user_metadata?.phone as string | undefined) ?? user.phone ?? '',
  }
}

function toAuthResponse(session: Session | null) {
  const user = mapUser(session?.user ?? null)

  return {
    accessToken: session?.access_token ?? '',
    refreshToken: session?.refresh_token ?? '',
    user,
  }
}

function normalizeError(error: unknown): Error {
  if (error instanceof Error) return error
  return new Error(String(error))
}

export const auth = {
  register: async (name: string, email: string, password: string, phone: string) => {
    const res = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, phone },
      },
    })

    if (res.error) {
      throw normalizeError(res.error)
    }

    return toAuthResponse(res.data.session ?? null)
  },

  login: async (email: string, password: string) => {
    const res = await supabase.auth.signInWithPassword({ email, password })

    if (res.error) {
      throw normalizeError(res.error)
    }

    return toAuthResponse(res.data.session ?? null)
  },

  logout: async () => {
    await supabase.auth.signOut()
  },

  getToken: async () => {
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token ?? null
  },

  getUser: async () => {
    const { data } = await supabase.auth.getUser()
    return mapUser(data.user ?? null)
  },

  isLoggedIn: async () => {
    const { data } = await supabase.auth.getSession()
    return !!data.session
  }
}