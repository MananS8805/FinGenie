import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import axios from 'axios'

const EXPENSE_URL = 'http://localhost:8002'
const USER_ID = 'user_001'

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

export default function Home() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState<any>(null)
  const [expenses, setExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, expensesRes] = await Promise.all([
          axios.get(`${EXPENSE_URL}/expenses/summary?user_id=${USER_ID}`),
          axios.get(`${EXPENSE_URL}/expenses/?user_id=${USER_ID}&limit=5`)
        ])
        setSummary(summaryRes.data)
        setExpenses(expensesRes.data)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  return (
    <Layout>
      <div style={{ minHeight: '100%', background: '#0A0F1E' }}>

        {/* Header */}
        <div style={{ padding: '16px 20px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{
            width: 40, height: 40, borderRadius: '50%',
            background: 'rgba(124,58,237,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 700, color: '#A78BFA'
          }}>FG</div>
          <div style={{
            flex: 1, margin: '0 12px',
            background: 'rgba(255,255,255,0.08)',
            borderRadius: 20, padding: '8px 16px',
            display: 'flex', alignItems: 'center', gap: 8
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <span style={{ color: '#6B7280', fontSize: 14 }}>Search</span>
          </div>
          <div style={{
            width: 40, height: 40, borderRadius: '50%',
            background: 'rgba(255,255,255,0.08)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
              <path d="M18 20V10M12 20V4M6 20v-6" />
            </svg>
          </div>
        </div>

        {/* Hero Section */}
        <div style={{
          margin: '20px 0 0',
          padding: '40px 20px 60px',
          background: 'linear-gradient(160deg, #4C1D95 0%, #5B21B6 30%, #6D28D9 60%, #7C3AED 100%)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Background orbs */}
          <div style={{
            position: 'absolute', top: -40, right: -40,
            width: 200, height: 200, borderRadius: '50%',
            background: 'rgba(139,92,246,0.3)', filter: 'blur(60px)'
          }} />
          <div style={{
            position: 'absolute', bottom: -20, left: -20,
            width: 150, height: 150, borderRadius: '50%',
            background: 'rgba(91,33,182,0.4)', filter: 'blur(40px)'
          }} />

          <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 8 }}>
            Total Spent · This Month
          </p>
          <p className="mono" style={{
            textAlign: 'center', fontSize: 48, fontWeight: 700,
            color: '#fff', letterSpacing: -2, position: 'relative'
          }}>
            ₹{loading ? '...' : (summary?.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 32, position: 'relative' }}>
            {[
              { label: 'Add', icon: '+', action: () => navigate('/expenses') },
              { label: 'Scan', icon: '⊡', action: () => navigate('/expenses') },
              { label: 'Budgets', icon: '◎', action: () => navigate('/budgets') },
              { label: 'Invest', icon: '↗', action: () => navigate('/invest') },
            ].map(btn => (
              <button key={btn.label} onClick={btn.action} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                background: 'none', border: 'none', cursor: 'pointer'
              }}>
                <div style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: 'rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(10px)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, color: '#fff'
                }}>{btn.icon}</div>
                <span style={{ color: '#fff', fontSize: 12, fontWeight: 500 }}>{btn.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* White bottom sheet */}
        <div style={{
          background: '#F9FAFB',
          borderRadius: '24px 24px 0 0',
          marginTop: -24,
          padding: '24px 20px',
          minHeight: 300,
        }}>
          {/* Category breakdown */}
          {summary?.by_category && Object.keys(summary.by_category).length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 12 }}>Spending by Category</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {Object.entries(summary.by_category).map(([cat, amt]: any) => (
                  <div key={cat} style={{
                    background: '#fff', borderRadius: 12, padding: '8px 12px',
                    border: `1px solid ${categoryColors[cat] || '#E5E7EB'}20`,
                    display: 'flex', alignItems: 'center', gap: 6
                  }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: categoryColors[cat] || '#6B7280' }} />
                    <span style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>{cat}</span>
                    <span className="mono" style={{ fontSize: 12, color: '#6B7280' }}>₹{amt.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Transactions */}
          <p style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 12 }}>Recent Transactions</p>

          {loading ? (
            <p style={{ color: '#9CA3AF', textAlign: 'center', padding: 20 }}>Loading...</p>
          ) : expenses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <p style={{ fontSize: 32, marginBottom: 8 }}>🧩</p>
              <p style={{ color: '#9CA3AF', fontSize: 14 }}>No transactions yet</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {expenses.map((exp: any) => (
                <div key={exp.id} style={{
                  background: '#fff', borderRadius: 16, padding: '12px 16px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 12,
                      background: `${categoryColors[exp.category] || '#6B7280'}20`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 18
                    }}>
                      {exp.category === 'Food' ? '🍔' :
                       exp.category === 'Transport' ? '🚗' :
                       exp.category === 'Shopping' ? '🛍️' :
                       exp.category === 'Entertainment' ? '🎬' :
                       exp.category === 'Health' ? '💊' :
                       exp.category === 'Utilities' ? '⚡' : '💳'}
                    </div>
                    <div>
                      <p style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>
                        {exp.merchant || exp.category}
                      </p>
                      <p style={{ fontSize: 12, color: '#9CA3AF' }}>
                        {new Date(exp.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                  </div>
                  <span className="mono" style={{ fontSize: 15, fontWeight: 600, color: '#EF4444' }}>
                    -₹{exp.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}