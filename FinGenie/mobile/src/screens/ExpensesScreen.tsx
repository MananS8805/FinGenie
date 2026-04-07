import { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput, Modal, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { api } from '../services/api'
import { useNotifications } from '../hooks/useNotifications'
import { auth } from '../services/auth'

const categoryColors: Record<string, string> = {
  Food: '#F59E0B', Transport: '#3B82F6', Shopping: '#EC4899',
  Entertainment: '#8B5CF6', Health: '#10B981', Utilities: '#6366F1',
  Education: '#14B8A6', Finance: '#F97316', Rent: '#EF4444', Other: '#6B7280',
}

const categoryEmoji: Record<string, string> = {
  Food: '🍔', Transport: '🚗', Shopping: '🛍️', Entertainment: '🎬',
  Health: '💊', Utilities: '⚡', Education: '📚', Finance: '💰',
  Rent: '🏠', Other: '💳',
}

const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Utilities', 'Education', 'Finance', 'Rent', 'Other']

export default function ExpensesScreen() {
  const [userId, setUserId] = useState<string>('')
  const [expenses, setExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [amount, setAmount] = useState('')
  const [merchant, setMerchant] = useState('')
  const [category, setCategory] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let mounted = true

    const bootstrap = async () => {
      try {
        const user = await auth.getUser()
        if (!mounted) return

        if (user?.id) {
          setUserId(user.id)
          await fetchExpenses(user.id)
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

  const { notifications } = useNotifications(userId)

useEffect(() => {
  if (notifications.length > 0) {
    fetchExpenses()
  }
}, [notifications.length])
  const fetchExpenses = async (uid?: string) => {
    const id = uid || userId
    if (!id) {
      setLoading(false)
      return
    }
    try {
      const res = await api.getExpenses(id)
      setExpenses(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async () => {
    const parsedAmount = Number.parseFloat(amount)
    if (!userId) {
      Alert.alert('Session unavailable', 'Please log in again and retry.')
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid amount', 'Enter a valid amount greater than 0.')
      return
    }
    setSaving(true)
    try {
      await api.createExpense(userId,{
        amount: parsedAmount,
        merchant,
        category: category || undefined,
        notes,
      })
      setShowModal(false)
      setAmount('')
      setMerchant('')
      setCategory('')
      setNotes('')
      await fetchExpenses(userId)
    } catch (e) {
      console.error(e)
      Alert.alert('Could not save expense', 'Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0F1E' }}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Expenses</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#7C3AED" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16 }}>
          {expenses.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 40, marginBottom: 8 }}>🧩</Text>
              <Text style={styles.emptyText}>No expenses yet</Text>
            </View>
          ) : (
            expenses.map(exp => (
              <View key={exp.id} style={styles.txCard}>
                <View style={[styles.txIcon, { backgroundColor: `${categoryColors[exp.category] || '#6B7280'}20` }]}>
                  <Text style={{ fontSize: 22 }}>{categoryEmoji[exp.category] || '💳'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txMerchant}>{exp.merchant || exp.category}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    <View style={[styles.catBadge, { backgroundColor: `${categoryColors[exp.category] || '#6B7280'}20` }]}>
                      <Text style={[styles.catText, { color: categoryColors[exp.category] || '#6B7280' }]}>{exp.category}</Text>
                    </View>
                    <Text style={styles.txDate}>
                      {new Date(exp.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </Text>
                  </View>
                </View>
                <Text style={styles.txAmount}>-₹{exp.amount.toLocaleString('en-IN')}</Text>
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* Add Expense Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Add Expense</Text>

            <Text style={styles.label}>Amount *</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor="#6B7280"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={styles.label}>Merchant</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Swiggy, Amazon"
              placeholderTextColor="#6B7280"
              value={merchant}
              onChangeText={setMerchant}
            />

            <Text style={styles.label}>Category (optional — auto-detected)</Text>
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

            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={styles.input}
              placeholder="Optional note"
              placeholderTextColor="#6B7280"
              value={notes}
              onChangeText={setNotes}
            />

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
                <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Expense'}</Text>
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
  emptyText: { color: '#6B7280', fontSize: 14 },
  txCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#111827', borderRadius: 16,
    padding: 14, marginBottom: 10,
  },
  txIcon: {
    width: 46, height: 46, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center'
  },
  txMerchant: { fontSize: 14, fontWeight: '600', color: '#F9FAFB' },
  txDate: { fontSize: 12, color: '#6B7280' },
  txAmount: { fontSize: 15, fontWeight: '700', color: '#EF4444' },
  catBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  catText: { fontSize: 11, fontWeight: '600' },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end'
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