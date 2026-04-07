import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { auth } from '../services/auth'

export default function RegisterScreen({ onRegister, onGoLogin }: { onRegister: () => void, onGoLogin: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegister = async () => {
    if (!name || !email || !phone || !password || !confirm) {
      setError('Please fill in all fields')
      return
    }
    if (!/^\+91[0-9]{10}$/.test(phone)) {
      setError('Enter valid phone number with country code e.g. +919876543210')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await auth.register(name, email, password, phone)
      if (!result.accessToken) {
        await auth.login(email, password)
      }
      onRegister()
    } catch (e: any) {
      setError(e instanceof Error ? e.message : 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0F1E' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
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
              <Text style={styles.title}>Create account</Text>
              <Text style={styles.subtitle}>Start managing your finances</Text>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="John Doe"
                placeholderTextColor="#6B7280"
                value={name}
                onChangeText={setName}
              />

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

              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="+919876543210"
                placeholderTextColor="#6B7280"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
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

              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#6B7280"
                secureTextEntry
                value={confirm}
                onChangeText={setConfirm}
              />

              <TouchableOpacity style={styles.registerBtn} onPress={handleRegister} disabled={loading}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.registerBtnText}>Create Account</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={styles.loginLink} onPress={onGoLogin}>
                <Text style={styles.loginLinkText}>
                  Already have an account? <Text style={{ color: '#7C3AED' }}>Sign in</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  logoSection: { alignItems: 'center', marginBottom: 32 },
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
  registerBtn: {
    backgroundColor: '#7C3AED', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 8
  },
  registerBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  loginLink: { alignItems: 'center', marginTop: 16 },
  loginLinkText: { color: '#6B7280', fontSize: 14 },
})