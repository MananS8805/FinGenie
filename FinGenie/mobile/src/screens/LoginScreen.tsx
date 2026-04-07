import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { auth } from '../services/auth'

const LoginScreen = ({ onLogin, onGoRegister }: { onLogin: () => void, onGoRegister: () => void }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields')
      return
    }
    setLoading(true)
    setError('')
    try {
      await auth.login(email, password)
      onLogin()
    } catch (e: any) {
      setError(e instanceof Error ? e.message : 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0F1E' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.container}>

          {/* Logo */}
          <View style={styles.logoSection}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>FG</Text>
            </View>
            <Text style={styles.appName}>FinGenie</Text>
            <Text style={styles.tagline}>Your personal finance genie 🧞</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to your account</Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#6B7280"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#6B7280"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.loginBtnText}>Sign In</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.registerLink} onPress={onGoRegister}>
              <Text style={styles.registerLinkText}>
                Don't have an account? <Text style={{ color: '#7C3AED' }}>Sign up</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  logoSection: { alignItems: 'center', marginBottom: 40 },
  logo: {
    width: 72, height: 72, borderRadius: 24,
    backgroundColor: 'rgba(124,58,237,0.3)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 12
  },
  logoText: { color: '#A78BFA', fontWeight: '700', fontSize: 24 },
  appName: { color: '#F9FAFB', fontSize: 28, fontWeight: '700' },
  tagline: { color: '#6B7280', fontSize: 14, marginTop: 4 },
  form: { backgroundColor: '#111827', borderRadius: 24, padding: 24 },
  title: { color: '#F9FAFB', fontSize: 22, fontWeight: '700', marginBottom: 4 },
  subtitle: { color: '#6B7280', fontSize: 14, marginBottom: 24 },
  errorBox: {
    backgroundColor: '#FEE2E2', borderRadius: 8,
    padding: 12, marginBottom: 16
  },
  errorText: { color: '#EF4444', fontSize: 13 },
  label: { color: '#9CA3AF', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: '#1F2937', borderRadius: 12, padding: 14,
    color: '#F9FAFB', fontSize: 15, marginBottom: 16,
    borderWidth: 1, borderColor: '#374151'
  },
  loginBtn: {
    backgroundColor: '#7C3AED', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 8
  },
  loginBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  registerLink: { alignItems: 'center', marginTop: 16 },
  registerLinkText: { color: '#6B7280', fontSize: 14 },
})

export default LoginScreen;