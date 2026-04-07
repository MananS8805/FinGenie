import { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput, Modal, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { api } from '../services/api'
import { auth } from '../services/auth'

const categoryColors: Record<string, string> = {
  Food: '#F59E0B', Transport: '#3B82F6', Shopping: '#EC4899',
  Entertainment: '#8B5CF6', Health: '#10B981', Utilities: '#6366F1',
  Education: '#14B8A6', Finance: '#F97316', Rent: '#EF4444', Other: '#6B7280',
}

const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Utilities', 'Education', 'Finance', 'Rent', 'Other']

export default function BudgetsScreen() {
  const [userId, setUserId] = useState<string>('')
  const [budgets, setBudgets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState('')
  const [saving, setSaving] = useState(false)
  

  useEffect(() => {
    let mounted = true

    const bootstrap = async () => {
      try {
        const user = await auth.getUser()
        if (!mounted) return

        if (user?.id) {
          setUserId(user.id)
          await fetchBudgets(user.id)
        } else {
          setLoading(false)
        }
      } catch (e) {
        console.error(e)
        if (mounted) setLoading(false)
      }
    }

    bootstrap()
    return () => {
      mounted = false
    }
  }, [])

  const fetchBudgets = async (uid?: string) => {
    const id = uid || userId
    if (!id) {
      setLoading(false)
      return
    }
    try {
      const res = await api.getBudgetStatus(id)
      setBudgets(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async () => {
    const parsedLimit = Number.parseFloat(limit)
    if (!userId) {
      Alert.alert('Session unavailable', 'Please log in again and retry.')
      return
    }
    if (!category) {
      Alert.alert('Select category', 'Choose a category before saving budget.')
      return
    }
    if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      Alert.alert('Invalid limit', 'Enter a valid monthly limit greater than 0.')
      return
    }
    setSaving(true)
    try {
      await api.createBudget(userId,{ category, monthly_limit: parsedLimit })
      setShowModal(false)
      setCategory('')
      setLimit('')
      await fetchBudgets(userId)
    } catch (e) {
      console.error(e)
      Alert.alert('Could not save budget', 'Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const getStatusColor = (status: string) => {
    if (status === 'exceeded') return '#EF4444'
    if (status === 'warning') return '#F59E0B'
    return '#10B981'
  }

  const getProgressPct = (spent: number, limit: number) => {
  return Math.min((spent / limit) * 100, 100)
}

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0F1E' }}>
      <View style={styles.header}>
        <Text style={styles.title}>Budgets</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#7C3AED" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16 }}>
          {budgets.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 40, marginBottom: 8 }}>🎯</Text>
              <Text style={styles.emptyText}>No budgets set yet</Text>
              <Text style={styles.emptySubtext}>Set monthly limits to track your spending</Text>
            </View>
          ) : (
            budgets.map((b: any) => (
              <View key={b.category} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={[styles.dot, { backgroundColor: categoryColors[b.category] || '#6B7280' }]} />
                    <Text style={styles.cardCategory}>{b.category}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(b.status)}20` }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(b.status) }]}>
                      {b.status === 'exceeded' ? '⚠️ Exceeded' : b.status === 'warning' ? '⚡ Warning' : '✓ On Track'}
                    </Text>
                  </View>
                </View>

                <View style={styles.progressBg}>
                  <View style={[styles.progressFill, {
  width: `${getProgressPct(b.spent, b.monthly_limit)}%` as any,
  backgroundColor: getStatusColor(b.status)
}]} />
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.spentText}>₹{b.spent.toLocaleString('en-IN')} spent</Text>
                  <Text style={styles.limitText}>of ₹{b.monthly_limit.toLocaleString('en-IN')}</Text>
                </View>

                <Text style={styles.remainingText}>
                  {b.remaining > 0
                    ? `₹${b.remaining.toLocaleString('en-IN')} remaining`
                    : `₹${Math.abs(b.remaining).toLocaleString('en-IN')} over budget`}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Set Budget</Text>

            <Text style={styles.label}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCategory(cat === category ? '' : cat)}
                    style={[styles.catPill, category === cat && styles.catPillActive]}
                  >
                    <Text style={[styles.catPillText, category === cat && { color: '#fff' }]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={styles.label}>Monthly Limit *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 5000"
              placeholderTextColor="#6B7280"
              keyboardType="numeric"
              value={limit}
              onChangeText={setLimit}
            />

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
                <Text style={styles.saveText}>{saving ? 'Saving...' : 'Set Budget'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 20, paddingBottom: 12
  },
  title: { fontSize: 28, fontWeight: '700', color: '#F9FAFB' },
  addBtn: {
    backgroundColor: '#7C3AED', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  empty: { alignItems: 'center', padding: 60 },
  emptyText: { color: '#F9FAFB', fontSize: 16, fontWeight: '600', marginBottom: 8 },
  emptySubtext: { color: '#6B7280', fontSize: 13, textAlign: 'center' },
  card: {
    backgroundColor: '#111827', borderRadius: 16,
    padding: 16, marginBottom: 12
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  cardCategory: { fontSize: 16, fontWeight: '700', color: '#F9FAFB' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  progressBg: {
    height: 8, backgroundColor: '#1F2937',
    borderRadius: 4, overflow: 'hidden', marginBottom: 10
  },
  progressFill: { height: '100%', borderRadius: 4 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  spentText: { fontSize: 13, color: '#F9FAFB', fontWeight: '600' },
  limitText: { fontSize: 13, color: '#6B7280' },
  remainingText: { fontSize: 12, color: '#9CA3AF', marginTop: 4 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end'
  },
  modalSheet: {
    backgroundColor: '#111827', borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, paddingBottom: 40
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#F9FAFB', marginBottom: 20 },
  label: { fontSize: 13, color: '#9CA3AF', marginBottom: 6, fontWeight: '500' },
  input: {
    backgroundColor: '#1F2937', borderRadius: 12, padding: 14,
    color: '#F9FAFB', fontSize: 15, marginBottom: 16,
    borderWidth: 1, borderColor: '#374151'
  },
  catPill: {
    backgroundColor: '#1F2937', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: '#374151'
  },
  catPillActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  catPillText: { color: '#9CA3AF', fontSize: 13, fontWeight: '500' },
  cancelBtn: {
    flex: 1, backgroundColor: '#1F2937', borderRadius: 12,
    padding: 16, alignItems: 'center'
  },
  cancelText: { color: '#9CA3AF', fontWeight: '600' },
  saveBtn: {
    flex: 2, backgroundColor: '#7C3AED', borderRadius: 12,
    padding: 16, alignItems: 'center'
  },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 15 },
})