import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

const NOTIFICATION_URL = 'http://localhost:3001'

export interface Notification {
  id: string
  type: 'expense.new' | 'budget.exceeded'
  message: string
  data: any
  timestamp: Date
}

export function useNotifications(userId: string) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const s = io(NOTIFICATION_URL, { transports: ['websocket', 'polling'] })

    s.on('connect', () => {
      setConnected(true)
      s.emit('join', userId)
    })

    s.on('disconnect', () => setConnected(false))

    s.on('expense.new', (data: any) => {
      setNotifications(prev => [{
        id: Date.now().toString(),
        type: 'expense.new' as const,
        message: `New expense: ₹${data.amount} at ${data.merchant || data.category}`,
        data,
        timestamp: new Date()
      }, ...prev].slice(0, 20))
    })

    s.on('budget.exceeded', (data: any) => {
      setNotifications(prev => [{
        id: Date.now().toString(),
        type: 'budget.exceeded' as const,
        message: data.message,
        data,
        timestamp: new Date()
      }, ...prev].slice(0, 20))
    })

    setSocket(s)
    return () => { s.disconnect() }
  }, [userId])

  const clearNotifications = () => setNotifications([])

  return { notifications, connected, clearNotifications }
}