import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getProducts, Product } from '../api'

function Home() {
  const [products, setProducts] = useState<Product[]>([])
  const navigate = useNavigate()

  const fetchProducts = () => {
    getProducts()
      .then(res => setProducts(res.data))
      .catch(() => {})
  }

  useEffect(() => {
    fetchProducts()
    const timer = setInterval(fetchProducts, 3000)
    return () => clearInterval(timer)
  }, [])

  const statusLabel: Record<string, string> = {
    pending: '未开始',
    ongoing: '进行中',
    ended: '已结束',
    cancelled: '已取消'
  }
  const statusColor: Record<string, string> = {
    pending: '#999',
    ongoing: '#52c41a',
    ended: '#ff4d4f',
    cancelled: '#faad14'
  }

  return (
    <div style={{ maxWidth: 420, margin: '0 auto', padding: 12 }}>
      <h2 style={{ textAlign: 'center', margin: '12px 0 16px', fontSize: 20 }}>
        🔥 竞拍大厅
      </h2>

      {products.length === 0 && (
        <div style={{ textAlign: 'center', color: '#999', marginTop: 80 }}>
          暂无竞拍商品
        </div>
      )}

      {products.map(item => (
        <div
          key={item.id}
          onClick={() => navigate(`/room/${item.id}`)}
          style={{
            background: '#fff', borderRadius: 12, padding: 14,
            marginBottom: 12, display: 'flex', gap: 12,
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)', cursor: 'pointer'
          }}
        >
          {item.image_url ? (
            <img src={item.image_url} alt={item.name}
                 style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
          ) : (
            <div style={{
              width: 80, height: 80, borderRadius: 8,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 28
            }}>
              {item.name.charAt(0)}
            </div>
          )}

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>
              {item.name}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#ff4d4f', fontSize: 22, fontWeight: 'bold' }}>
                ¥{Number(item.current_price).toFixed(0)}
              </span>
              <span style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 4,
                color: '#fff', background: statusColor[item.status] || '#999'
              }}>
                {statusLabel[item.status] || item.status}
              </span>
            </div>
          </div>
        </div>
      ))}

      <div style={{ textAlign: 'center', color: '#bbb', fontSize: 12, marginTop: 24, paddingBottom: 20 }}>
        —— 实时竞拍大师 ——
      </div>
    </div>
  )
}

export default Home
