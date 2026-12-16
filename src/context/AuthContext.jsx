
import {
    createContext,
    useContext,
    useEffect,
    useState,
  } from 'react'
  
  import { supabase } from '../lib/supabase'
  
  const AuthContext = createContext(null)
  
  export function AuthProvider({ children }) {
    const [session, setSession] = useState(null)
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [authError, setAuthError] = useState('')
  
    useEffect(() => {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(
        (_event, nextSession) => {
          setSession(nextSession)
        }
      )
  
      return () => subscription.unsubscribe()
    }, [])
  
    useEffect(() => {
      let active = true
  
      async function verifyAdmin() {
        setLoading(true)
        setProfile(null)
        setAuthError('')
  
        if (!session?.user) {
          setLoading(false)
          return
        }
  
        try {
          const { data, error } = await supabase
            .from('admin_profiles')
            .select('id, full_name, role')
            .eq('id', session.user.id)
            .maybeSingle()
  
          if (!active) return
  
          if (error) throw error
  
          if (!data) {
            setAuthError(
              'This account does not have administrator access.'
            )
  
            await supabase.auth.signOut()
            return
          }
  
          setProfile(data)
        } catch {
          if (active) {
            setAuthError(
              'Unable to verify administrator access.'
            )
          }
        } finally {
          if (active) setLoading(false)
        }
      }
  
      verifyAdmin()
  
      return () => {
        active = false
      }
    }, [session])
  
    async function signIn(email, password) {
      const { error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
  
      if (error) throw error
    }
  
    async function signOut() {
      const { error } = await supabase.auth.signOut()
  
      if (error) throw error
    }
  
    const isAdmin = Boolean(
      session?.user &&
      profile?.id === session.user.id &&
      ['admin', 'super_admin'].includes(profile.role)
    )
  
    return (
      <AuthContext.Provider
        value={{
          session,
          user: session?.user ?? null,
          profile,
          loading,
          isAdmin,
          authError,
          signIn,
          signOut,
        }}
      >
        {children}
      </AuthContext.Provider>
    )
  }
  
  export function useAuth() {
    const context = useContext(AuthContext)
  
    if (!context) {
      throw new Error(
        'useAuth must be used inside AuthProvider'
      )
    }
  
    return context
  }
  