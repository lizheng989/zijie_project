import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getOrders, payOrder } from '../api'
import { useUser } from '../UserContext'

function MyOrders() {
  const { user } = useUser()
  const [orders, setOrders] = useState<any[]>([])
  const navigate = useNavigate()
  const [payMsg, setPayMsg] = useState('')

  useEffect(() => {
    getOrders().then(res => setOrders(res.data)).catch(() => {})
  }, [])

  const handlePay = async (orderId: number) => {
    try {
      await payOrder(orderId)
      setPayMsg('✅ 支付成功！')
      setTimeout(() => setPayMsg(''), 2000)
      getOrders().then(res => setOrders(res.data)).catch(() => {})
    } catch {}
  }

  return (
    <div style={{ maxWidth: 420, margin: '0 auto', minHeight: '100vh', background: '#f5f5f5', padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16, gap: 12 }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 20, cursor: 'pointer', color: '#333' }}>←</span>
        <h2 style={{ margin: 0, fontSize: 18 }}>我的订单</h2>
      </div>

      {payMsg && (
        <div style={{
          textAlign: 'center', padding: '10px 14px', marginBottom: 12,
          borderRadius: 8, background: 'rgba(82,196,26,0.1)',
          color: '#52c41a', fontSize: 16, fontWeight: 'bold'
        }}>
          {payMsg}
        </div>
      )}

      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#999', marginTop: 80 }}>
          暂无订单
        </div>
      ) : (
        orders.map(o => (
          <div key={o.id} style={{
            background: '#fff', borderRadius: 12, padding: 14, marginBottom: 12,
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)'
          }}>
            <div style={{ fontSize: 15, fontWeight: 'bold', marginBottom: 8 }}>{o.product_name || '商品'}</div>
            <div style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>得主：{o.winner_name}</div>
            <div style={{ fontSize: 20, fontWeight: 'bold', color: '#ff4d4f', marginBottom: 8 }}>
              ¥{Number(o.final_price).toFixed(0)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{
                fontSize: 12, padding: '3px 10px', borderRadius: 4,
                color: '#fff', background: o.status === 'paid' ? '#52c41a' : '#faad14'
              }}>
                {o.status === 'paid' ? '已支付' : '待支付'}
              </span>
              {o.status === 'unpaid' && o.user_id === user.id && (
                <button onClick={() => handlePay(o.id)} style={{
                  padding: '6px 20px', border: 'none', borderRadius: 16,
                  background: '#1677ff', color: '#fff', fontSize: 14, cursor: 'pointer'
                }}>
                  模拟支付
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

export default MyOrders
