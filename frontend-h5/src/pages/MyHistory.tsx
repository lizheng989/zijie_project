import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useUser } from '../UserContext'

function MyHistory() {
  const { user } = useUser()
  const [records, setRecords] = useState<any[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    axios.get(`http://localhost:3001/api/history/${user.id}`)
      .then(res => setRecords(res.data))
      .catch(() => {})
  }, [])

  return (
    <div style={{ maxWidth: 420, margin: '0 auto', minHeight: '100vh', background: '#f5f5f5', padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16, gap: 12 }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 20, cursor: 'pointer', color: '#333' }}>←</span>
        <h2 style={{ margin: 0, fontSize: 18 }}>我的竞拍记录</h2>
      </div>

      {records.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#999', marginTop: 80 }}>
          暂无竞拍记录
        </div>
      ) : (
        records.map((r, idx) => (
          <div key={r.id} style={{
            background: '#fff', borderRadius: 12, padding: 14, marginBottom: 10,
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)', display: 'flex', gap: 12
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 22,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 16, fontWeight: 'bold', flexShrink: 0
            }}>
              ¥
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 2 }}>
                {r.product_name || '商品#' + r.product_id}
              </div>
              <div style={{ fontSize: 13, color: '#999', marginBottom: 4 }}>
                {new Date(r.created_at).toLocaleString()}
              </div>
              <div style={{ fontSize: 18, fontWeight: 'bold', color: '#ff4d4f' }}>
                ¥{Number(r.amount).toFixed(0)}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 4,
                color: '#fff', background: '#999'
              }}>
                出价 #{records.length - idx}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  )
}

export default MyHistory
