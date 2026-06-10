import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

const USERS = [
  { id: 2, name: '张三' },
  { id: 3, name: '李四' },
  { id: 5, name: '王五' },
  { id: 6, name: '赵六' }
]

interface User { id: number; name: string }

const UserContext = createContext<{
  user: User
  switchUser: (id: number) => void
}>({ user: USERS[0], switchUser: () => {} })

export function useUser() {
  return useContext(UserContext)
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(() => {
    const saved = localStorage.getItem('auction_user_id')
    const found = USERS.find(u => u.id === Number(saved))
    return found || USERS[0]
  })

  const switchUser = (id: number) => {
    const found = USERS.find(u => u.id === id)
    if (found) {
      setUser(found)
      localStorage.setItem('auction_user_id', String(id))
    }
  }

  return (
    <UserContext.Provider value={{ user, switchUser }}>
      <div style={{
        maxWidth: 420, margin: '0 auto', background: '#fff',
        padding: '4px 12px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', fontSize: 12, color: '#999',
        borderBottom: '1px solid #eee'
      }}>
        <span>当前用户：{user.name}</span>
        <select
          value={user.id}
          onChange={e => switchUser(Number(e.target.value))}
          style={{ fontSize: 12, padding: '2px 4px', borderRadius: 4, border: '1px solid #ddd' }}
        >
          {USERS.map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>
      {children}
    </UserContext.Provider>
  )
}
