import { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { auth } from '../services/auth'

import { api } from '../services/api'

export default function ProfileScreen({ onLogout }: { onLogout?: () => void }) {
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState({ expenses: '0', budgets: '0' })

  useEffect(() => {
    auth.getUser().then(async u => {
      setUser(u)
      if (u?.id) {
        try {
          const [summaryRes, budgetsRes] = await Promise.all([
            api.getSummary(u.id),
            api.getBudgetStatus(u.id)
          ])
          setStats({
            expenses: summaryRes.data.count?.toString() || '0',
            budgets: budgetsRes.data.length?.toString() || '0'
          })
        } catch(e) {
          console.error("Failed to fetch stats for profile:", e)
        }
      }
    })
  }, [])

  const handleLogout = async () => {
    await auth.logout()
    onLogout?.()
  }

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'FG'
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0F1E' }}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* Avatar Card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.name || '—'}</Text>
            <Text style={styles.email}>{user?.email || '—'}</Text>
          </View>
          <TouchableOpacity style={styles.editBtn}>
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>


        {/* Stats Row */}
        <View style={styles.statsRow}>
          {[
            { label: 'Expenses', value: stats.expenses, icon: '💳' },
            { label: 'Budgets', value: stats.budgets, icon: '🎯' },
            { label: 'Funds', value: '0', icon: '📈' },
          ].map(stat => (
            <View key={stat.label} style={styles.statCard}>
              <Text style={{ fontSize: 24 }}>{stat.icon}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Account Section */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.menuCard}>
          {[
            { icon: '👤', label: 'Personal Information' },
            { icon: '🔒', label: 'Security & Privacy' },
            { icon: '💳', label: 'Payment Methods' },
            { icon: '🔔', label: 'Notifications' },
          ].map((item, i) => (
            <TouchableOpacity key={item.label} style={[styles.menuItem, i > 0 && styles.menuBorder]}>
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Preferences Section */}
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.menuCard}>
          {[
            { icon: '🌙', label: 'Dark Mode' },
            { icon: '🇮🇳', label: 'Currency: INR' },
            { icon: '📊', label: 'Budget Alerts' },
          ].map((item, i) => (
            <TouchableOpacity key={item.label} style={[styles.menuItem, i > 0 && styles.menuBorder]}>
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* App Info */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.menuCard}>
          {[
            { icon: '📄', label: 'Terms of Service' },
            { icon: '🔐', label: 'Privacy Policy' },
            { icon: 'ℹ️', label: 'App Version 1.0.0' },
          ].map((item, i) => (
            <TouchableOpacity key={item.label} style={[styles.menuItem, i > 0 && styles.menuBorder]}>
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
         <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>🚪 Log Out</Text>
        </TouchableOpacity>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  header: { padding: 20, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', color: '#F9FAFB' },
  avatarCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: '#111827', borderRadius: 16,
    margin: 16, padding: 16
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(124,58,237,0.3)',
    justifyContent: 'center', alignItems: 'center'
  },
  avatarText: { color: '#A78BFA', fontWeight: '700', fontSize: 18 },
  name: { fontSize: 16, fontWeight: '700', color: '#F9FAFB' },
  email: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  editBtn: {
    backgroundColor: '#1F2937', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6
  },
  editText: { color: '#7C3AED', fontWeight: '600', fontSize: 13 },
  statsRow: {
    flexDirection: 'row', gap: 12,
    paddingHorizontal: 16, marginBottom: 8
  },
  statCard: {
    flex: 1, backgroundColor: '#111827', borderRadius: 16,
    padding: 16, alignItems: 'center', gap: 4
  },
  statValue: { fontSize: 20, fontWeight: '700', color: '#F9FAFB' },
  statLabel: { fontSize: 11, color: '#6B7280' },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: '#6B7280',
    paddingHorizontal: 16, marginTop: 16, marginBottom: 8,
    textTransform: 'uppercase', letterSpacing: 1
  },
  menuCard: {
    backgroundColor: '#111827', borderRadius: 16,
    marginHorizontal: 16, overflow: 'hidden'
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16
  },
  menuBorder: { borderTopWidth: 1, borderTopColor: '#1F2937' },
  menuIcon: { fontSize: 18, width: 28 },
  menuLabel: { flex: 1, fontSize: 15, color: '#F9FAFB', fontWeight: '500' },
  menuArrow: { fontSize: 20, color: '#4B5563' },
  logoutBtn: {
    margin: 16, backgroundColor: '#1F2937', borderRadius: 16,
    padding: 16, alignItems: 'center', marginTop: 8
  },
  logoutText: { color: '#EF4444', fontWeight: '700', fontSize: 15 },
})