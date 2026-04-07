import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { api } from '../services/api'

const riskColors: Record<string, string> = {
  Low: '#10B981',
  Moderate: '#F59E0B',
  High: '#EF4444',
}

const RISK_OPTIONS = ['Low', 'Moderate', 'High']
const HORIZON_OPTIONS = ['1-3 years', '3-5 years', '5-10 years', '10+ years']
const AMOUNT_OPTIONS = ['1000', '5000', '10000', '25000', '50000']

export default function InvestScreen() {
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [risk, setRisk] = useState('Moderate')
  const [horizon, setHorizon] = useState('3-5 years')
  const [amount, setAmount] = useState('10000')

  const fetchRecommendations = async () => {
    setLoading(true)
    try {
      // Get the authenticated user ID
      const user = await import('../services/auth').then(m => m.auth.getUser())
      if (!user?.id) {
        console.error("No authenticated user found")
        return;
      }
      
      const res = await api.getRecommendations({
        user_id: user.id,
        age: 28,
        annual_income: '10-20 LPA',
        monthly_sip: parseFloat(amount),
        risk_tolerance: risk,
        investment_horizon: horizon,
        investment_goals: ['wealth_creation'],
        experience: 'beginner'
      })
      setRecommendations(res.data.recommendations || [])
      setSearched(true)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0F1E' }}>
      <ScrollView showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Text style={styles.title}>Invest</Text>
          <Text style={styles.subtitle}>Personalised MF recommendations</Text>
        </View>

        {/* Filter Card */}
        <View style={styles.filterCard}>
          <Text style={styles.filterTitle}>Risk Tolerance</Text>
          <View style={styles.pillRow}>
            {RISK_OPTIONS.map(r => (
              <TouchableOpacity
                key={r}
                onPress={() => setRisk(r)}
                style={[styles.pill, risk === r && { backgroundColor: riskColors[r], borderColor: riskColors[r] }]}
              >
                <Text style={[styles.pillText, risk === r && { color: '#fff' }]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterTitle}>Investment Horizon</Text>
          <View style={styles.pillRow}>
            {HORIZON_OPTIONS.map(h => (
              <TouchableOpacity
                key={h}
                onPress={() => setHorizon(h)}
                style={[styles.pill, horizon === h && styles.pillActive]}
              >
                <Text style={[styles.pillText, horizon === h && { color: '#fff' }]}>{h}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterTitle}>Monthly SIP Amount (₹)</Text>
          <View style={styles.pillRow}>
            {AMOUNT_OPTIONS.map(a => (
              <TouchableOpacity
                key={a}
                onPress={() => setAmount(a)}
                style={[styles.pill, amount === a && styles.pillActive]}
              >
                <Text style={[styles.pillText, amount === a && { color: '#fff' }]}>₹{parseInt(a).toLocaleString('en-IN')}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.searchBtn} onPress={fetchRecommendations} disabled={loading}>
            <Text style={styles.searchBtnText}>{loading ? 'Finding funds...' : '🔍 Get Recommendations'}</Text>
          </TouchableOpacity>
        </View>

        {/* Results */}
        {loading && <ActivityIndicator color="#7C3AED" style={{ marginTop: 20 }} />}

        {searched && !loading && recommendations.length === 0 && (
          <View style={styles.empty}>
            <Text style={{ fontSize: 40, marginBottom: 8 }}>📭</Text>
            <Text style={styles.emptyText}>No recommendations found</Text>
          </View>
        )}

        {recommendations.length > 0 && (
          <View style={{ padding: 16 }}>
            <Text style={styles.resultsTitle}>Top Funds for You</Text>
            {recommendations.slice(0, 8).map((fund: any, i: number) => (
              <View key={i} style={styles.fundCard}>
                <View style={styles.fundHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fundName} numberOfLines={2}>{fund.scheme_name}</Text>
                    <Text style={styles.fundHouse}>{fund.fund_house}</Text>
                  </View>
                  <View style={[styles.riskBadge, { backgroundColor: `${riskColors[fund.risk_grade] || '#6B7280'}20` }]}>
                    <Text style={[styles.riskText, { color: riskColors[fund.risk_grade] || '#6B7280' }]}>{fund.risk_grade}</Text>
                  </View>
                </View>

                <View style={styles.fundStats}>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{fund.cagr_3y ? `${fund.cagr_3y.toFixed(1)}%` : 'N/A'}</Text>
                    <Text style={styles.statLabel}>3Y Returns</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{fund.cagr_5y ? `${fund.cagr_5y.toFixed(1)}%` : 'N/A'}</Text>
                    <Text style={styles.statLabel}>5Y Returns</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{fund.estimated_ter ? `${fund.estimated_ter.toFixed(2)}%` : 'N/A'}</Text>
                    <Text style={styles.statLabel}>Expense Ratio</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>₹{fund.min_sip ? fund.min_sip.toLocaleString('en-IN') : 'N/A'}</Text>
                    <Text style={styles.statLabel}>Min SIP</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  header: { padding: 20, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', color: '#F9FAFB' },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  filterCard: {
    backgroundColor: '#111827', borderRadius: 16,
    margin: 16, padding: 16
  },
  filterTitle: { fontSize: 13, color: '#9CA3AF', fontWeight: '600', marginBottom: 10, marginTop: 8 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  pill: {
    backgroundColor: '#1F2937', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: '#374151'
  },
  pillActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  pillText: { color: '#9CA3AF', fontSize: 13, fontWeight: '500' },
  searchBtn: {
    backgroundColor: '#7C3AED', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 16
  },
  searchBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  empty: { alignItems: 'center', padding: 40 },
  emptyText: { color: '#6B7280', fontSize: 14 },
  resultsTitle: { fontSize: 18, fontWeight: '700', color: '#F9FAFB', marginBottom: 12 },
  fundCard: {
    backgroundColor: '#111827', borderRadius: 16,
    padding: 16, marginBottom: 12
  },
  fundHeader: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  fundName: { fontSize: 14, fontWeight: '700', color: '#F9FAFB', lineHeight: 20 },
  fundHouse: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  riskBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  riskText: { fontSize: 11, fontWeight: '700' },
  fundStats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'center' },
  statValue: { fontSize: 14, fontWeight: '700', color: '#10B981' },
  statLabel: { fontSize: 11, color: '#6B7280', marginTop: 2 },
})