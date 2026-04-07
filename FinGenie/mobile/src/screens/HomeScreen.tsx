import { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { api } from '../services/api'
import { Dimensions } from 'react-native'
import { LineChart } from 'react-native-chart-kit'
import { useNotifications } from '../hooks/useNotifications'
import { auth } from '../services/auth'

const screenWidth = Dimensions.get('window').width


const categoryColors: Record<string, string> = {
  Food: '#F59E0B',
  Transport: '#3B82F6',
  Shopping: '#EC4899',
  Entertainment: '#8B5CF6',
  Health: '#10B981',
  Utilities: '#6366F1',
  Education: '#14B8A6',
  Finance: '#F97316',
  Rent: '#EF4444',
  Other: '#6B7280',
}

const categoryEmoji: Record<string, string> = {
  Food: '🍔',
  Transport: '🚗',
  Shopping: '🛍️',
  Entertainment: '🎬',
  Health: '💊',
  Utilities: '⚡',
  Education: '📚',
  Finance: '💰',
  Rent: '🏠',
  Other: '💳',
}

export default function HomeScreen() {
  const [summary, setSummary] = useState<any>(null)
  const [expenses, setExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [chartData, setChartData] = useState<any>(null)
  const [userId, setUserId] = useState<string>('')
  const { notifications, connected, clearNotifications} = useNotifications(userId)
  const [showNotifications, setShowNotifications] = useState(false)
  

  useEffect(() => {
    let mounted = true

    const bootstrap = async () => {
      try {
        const user = await auth.getUser()
        if (!mounted) return

        if (user?.id) {
          setUserId(user.id)
          await fetchData(user.id)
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

useEffect(() => {
  if (notifications.length > 0 && userId) {
    fetchData()
  }
}, [notifications.length])

  const fetchData = async (uid?: string) => {
    const id = uid || userId
    if (!id) {
      setLoading(false)
      return
    }
  try {
    const [summaryRes, expensesRes] = await Promise.all([
      api.getSummary(id),
      api.getExpenses(id)
    ])
    setSummary(summaryRes.data)
    const exps = expensesRes.data
    setExpenses(exps.slice(0, 5))

    // Build last 7 days chart data
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      return d.toISOString().split('T')[0]
    })

    const dailyTotals = last7.map(date => {
      const total = exps
        .filter((e: any) => e.date.startsWith(date))
        .reduce((sum: number, e: any) => sum + e.amount, 0)
      return total
    })

    setChartData({
      labels: last7.map(d => {
        const date = new Date(d)
        return `${date.getDate()}/${date.getMonth() + 1}`
      }),
      datasets: [{ data: dailyTotals.map(v => v || 0) }]
    })
  } catch (e) {
    console.error(e)
  } finally {
    setLoading(false)
  }
}

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0F1E' }}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>

        {/* Header */}
<View style={styles.header}>
  <View style={styles.avatar}>
    <Text style={styles.avatarText}>FG</Text>
  </View>
  <View style={styles.searchBar}>
    <Text style={styles.searchText}>🔍  Search</Text>
  </View>
  <TouchableOpacity style={{ position: 'relative' }} onPress={() => setShowNotifications(!showNotifications)}>
  <View style={styles.iconBtn}>
    <Text style={{ fontSize: 18 }}>🔔</Text>
  </View>
  {notifications.length > 0 && (
    <View style={{
      position: 'absolute', top: -4, right: -4,
      backgroundColor: '#EF4444', borderRadius: 10,
      width: 18, height: 18, justifyContent: 'center', alignItems: 'center'
    }}>
      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>
        {notifications.length > 9 ? '9+' : notifications.length}
      </Text>
    </View>
  )}
</TouchableOpacity>
</View>

{/* Notifications Panel */}
{showNotifications && (
  <View style={{
    backgroundColor: '#111827', marginHorizontal: 16,
    borderRadius: 16, padding: 16, marginBottom: 8
  }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
      <Text style={{ color: '#F9FAFB', fontWeight: '700', fontSize: 16 }}>Notifications</Text>
      <TouchableOpacity onPress={() => { clearNotifications(); setShowNotifications(false) }}>
        <Text style={{ color: '#7C3AED', fontWeight: '600' }}>Clear all</Text>
      </TouchableOpacity>
    </View>
    {notifications.length === 0 ? (
      <Text style={{ color: '#6B7280', textAlign: 'center', padding: 16 }}>No notifications</Text>
    ) : (
      notifications.map(n => (
        <View key={n.id} style={{
          backgroundColor: '#1F2937', borderRadius: 12,
          padding: 12, marginBottom: 8
        }}>
          <Text style={{ fontSize: 16 }}>{n.type === 'expense.new' ? '💳' : '⚠️'}</Text>
          <Text style={{ color: '#F9FAFB', fontSize: 13, fontWeight: '500', marginTop: 4 }}>{n.message}</Text>
          <Text style={{ color: '#6B7280', fontSize: 11, marginTop: 4 }}>
            {n.timestamp.toLocaleTimeString('en-IN')}
          </Text>
        </View>
      ))
    )}
  </View>
)}

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.orb1} />
          <View style={styles.orb2} />
          <Text style={styles.heroLabel}>Total Spent · This Month</Text>
          <Text style={styles.heroAmount}>
            ₹{loading ? '...' : (summary?.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>
          <Text style={styles.heroCount}>
            {loading ? '' : `${summary?.count || 0} transactions`}
          </Text>

          {/* Action Buttons */}
          <View style={styles.actions}>
            {[
              { label: 'Add', icon: '➕' },
              { label: 'Scan', icon: '📷' },
              { label: 'Budgets', icon: '🎯' },
              { label: 'Invest', icon: '📈' },
            ].map(btn => (
              <TouchableOpacity key={btn.label} style={styles.actionBtn}>
                <View style={styles.actionIcon}>
                  <Text style={{ fontSize: 20 }}>{btn.icon}</Text>
                </View>
                <Text style={styles.actionLabel}>{btn.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Bottom Sheet */}
        <View style={styles.sheet}>

          {/* Category Pills */}
          {summary?.by_category && Object.keys(summary.by_category).length > 0 && (
            <View style={{ marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Spending by Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 8, paddingRight: 20 }}>
                  {Object.entries(summary.by_category).map(([cat, amt]: any) => (
                    <View key={cat} style={[styles.pill, { borderColor: `${categoryColors[cat] || '#6B7280'}40` }]}>
                      <View style={[styles.pillDot, { backgroundColor: categoryColors[cat] || '#6B7280' }]} />
                      <Text style={styles.pillText}>{cat}</Text>
                      <Text style={styles.pillAmount}>₹{amt.toLocaleString('en-IN')}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Spending Chart */}
{chartData && (
  <View style={{ marginBottom: 24 }}>
    <Text style={styles.sectionTitle}>Last 7 Days</Text>
    <LineChart
      data={chartData}
      width={screenWidth - 48}
      height={160}
      chartConfig={{
        backgroundColor: '#fff',
        backgroundGradientFrom: '#fff',
        backgroundGradientTo: '#fff',
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(124, 58, 237, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
        propsForDots: {
          r: '4',
          strokeWidth: '2',
          stroke: '#7C3AED'
        }
      }}
      bezier
      style={{ borderRadius: 12, marginLeft: -16 }}
    />
  </View>
)}
          {/* Recent Transactions */}
          <Text style={styles.sectionTitle}>Recent Transactions</Text>

          {loading ? (
            <ActivityIndicator color="#7C3AED" style={{ marginTop: 20 }} />
          ) : expenses.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 40, marginBottom: 8 }}>🧩</Text>
              <Text style={styles.emptyText}>No transactions yet</Text>
            </View>
          ) : (
            expenses.map(exp => (
              <View key={exp.id} style={styles.txCard}>
                <View style={[styles.txIcon, { backgroundColor: `${categoryColors[exp.category] || '#6B7280'}20` }]}>
                  <Text style={{ fontSize: 20 }}>{categoryEmoji[exp.category] || '💳'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txMerchant}>{exp.merchant || exp.category}</Text>
                  <Text style={styles.txDate}>
                    {new Date(exp.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </Text>
                </View>
                <Text style={styles.txAmount}>-₹{exp.amount.toLocaleString('en-IN')}</Text>
              </View>
            ))
          )}

        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16, gap: 10
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(124,58,237,0.3)',
    justifyContent: 'center', alignItems: 'center'
  },
  avatarText: { color: '#A78BFA', fontWeight: '700', fontSize: 14 },
  searchBar: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20, padding: 10, paddingHorizontal: 16
  },
  searchText: { color: '#6B7280', fontSize: 14 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center', alignItems: 'center'
  },
  hero: {
    padding: 24, paddingTop: 32, paddingBottom: 60,
    backgroundColor: '#5B21B6',
    overflow: 'hidden', position: 'relative'
  },
  orb1: {
    position: 'absolute', top: -40, right: -40,
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(139,92,246,0.3)'
  },
  orb2: {
    position: 'absolute', bottom: -20, left: -20,
    width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(91,33,182,0.4)'
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.7)', fontSize: 14,
    textAlign: 'center', marginBottom: 8
  },
  heroAmount: {
    color: '#fff', fontSize: 44, fontWeight: '700',
    textAlign: 'center', letterSpacing: -1
  },
  heroCount: {
    color: 'rgba(255,255,255,0.5)', fontSize: 13,
    textAlign: 'center', marginTop: 4
  },
  actions: {
    flexDirection: 'row', justifyContent: 'space-around',
    marginTop: 32
  },
  actionBtn: { alignItems: 'center', gap: 8 },
  actionIcon: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center'
  },
  actionLabel: { color: '#fff', fontSize: 12, fontWeight: '500' },
  sheet: {
    backgroundColor: '#F9FAFB',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    marginTop: -24, padding: 24, minHeight: 400
  },
  sectionTitle: {
    fontSize: 16, fontWeight: '700',
    color: '#111827', marginBottom: 12
  },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 12,
    padding: 8, paddingHorizontal: 12, borderWidth: 1,
  },
  pillDot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { fontSize: 12, color: '#374151', fontWeight: '500' },
  pillAmount: { fontSize: 12, color: '#6B7280' },
  empty: { alignItems: 'center', padding: 32 },
  emptyText: { color: '#9CA3AF', fontSize: 14 },
  txCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: 16,
    padding: 12, marginBottom: 8,

  },
  txIcon: {
    width: 44, height: 44, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center'
  },
  txMerchant: { fontSize: 14, fontWeight: '600', color: '#111827' },
  txDate: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700', color: '#EF4444' },
})

