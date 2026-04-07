import type { ReactNode } from 'react'
import BottomNav from './BottomNav'

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 80,
        overflowY: 'auto',
        overflowX: 'hidden'
      }}>
        {children}
      </div>
      <BottomNav />
    </div>
  )
}