import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { io, Socket } from 'socket.io-client'
import { getProductDetail, placeBid, getLeaderboard, Product } from '../api'
import { useUser } from '../UserContext'

interface BoardItem {
  amount: number
  nickname: string
  user_id: number
}

function Room() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const productId = Number(id)
  const { user } = useUser()

  const [product, setProduct] = useState<Product | null>(null)
  const [currentPrice, setCurrentPrice] = useState(0)
  const [displayMs, setDisplayMs] = useState(0)
  const [socket, setSocket] = useState<Socket | null>(null)
  const [btnDisabled, setBtnDisabled] = useState(false)
  const [bidMsg, setBidMsg] = useState('')
  const [msgType, setMsgType] = useState<'success' | 'error' | 'info'>('success')
  const [leaderboard, setLeaderboard] = useState<BoardItem[]>([])
  const [myRank, setMyRank] = useState(0)
  const [ended, setEnded] = useState(false)
  const [endInfo, setEndInfo] = useState<{ winner: string; price: number; won: boolean } | null>(null)
  const prevRankRef = useRef(0)
  const [flashDelay, setFlashDelay] = useState(false)
  const [flashBeaten, setFlashBeaten] = useState(false)
  const [flashLead, setFlashLead] = useState(false)
  const [onlineCount, setOnlineCount] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const endTimeRef = useRef(0)
  const endedRef = useRef(false)
  const endedCalledRef = useRef(false)

  const formatTime = useCallback((ms: number) => {
    if (ms <= 0) return '已结束'
    const totalSec = Math.floor(ms / 1000)
    const m = Math.floor(totalSec / 60)
    const sec = totalSec % 60
    return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0')
  }, [])

  const formatTimeMs = useCallback((ms: number) => {
    if (ms <= 0) return '00:00.000'
    const totalSec = Math.floor(ms / 1000)
    const m = Math.floor(totalSec / 60)
    const sec = totalSec % 60
    const milli = ms % 1000
    return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') + '.' + String(milli).padStart(3, '0')
  }, [])

  const fetchLeaderboard = useCallback(() => {
    getLeaderboard(productId).then(res => {
      setLeaderboard(res.data || [])
      const idx = (res.data || []).findIndex((b: BoardItem) => b.user_id === user.id)
      const newRank = idx === -1 ? 0 : idx + 1
      if (prevRankRef.current > 0 && newRank > prevRankRef.current) {
        setFlashBeaten(true)
        setTimeout(() => setFlashBeaten(false), 2500)
      }
      if (prevRankRef.current > 1 && newRank === 1) {
        setFlashLead(true)
        setTimeout(() => setFlashLead(false), 2000)
      }
      prevRankRef.current = newRank
      setMyRank(newRank)
    }).catch(() => {})
  }, [productId])

  useEffect(() => {
    getProductDetail(productId)
      .then(res => {
        const p = res.data
        setProduct(p)
        setCurrentPrice(Number(p.current_price))
        if (p.end_time) {
          const t = new Date(p.end_time).getTime()
          endTimeRef.current = t
          setDisplayMs(Math.max(0, t - Date.now()))
        }
        if (p.status === 'ended' || p.status === 'cancelled') {
          endedRef.current = true
          setEnded(true)
          endTimeRef.current = 0
          setDisplayMs(0)
        }
      })
      .catch(() => navigate('/'))
    fetchLeaderboard()
  }, [productId])

  useEffect(() => {
    let frameId = 0
    const tick = () => {
      const et = endTimeRef.current
      if (et <= 0 || endedRef.current) {
        setDisplayMs(0)
        return
      }
      const ms = Math.max(0, et - Date.now())
      setDisplayMs(ms)
      if (ms <= 0) {
        endedRef.current = true
        setDisplayMs(0)
        setEnded(true)
        if (!endedCalledRef.current) {
          endedCalledRef.current = true
          fetch(`http://localhost:3001/api/products/${productId}/end`, { method: 'PUT' })
        }
        return
      }
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [productId])

  useEffect(() => {
    const s = io('http://localhost:3001', {
      reconnectionAttempts: 20,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.3,
      timeout: 10000,
      transports: ['websocket', 'polling']
    })
    setSocket(s)
    s.emit('joinRoom', productId)

    s.on('newBid', (data: any) => {
      if (data.ended) {
        endedRef.current = true
        setEnded(true)
        endTimeRef.current = 0
        setDisplayMs(0)
        if (data.type === 'ceilingDeal') {
          setBidMsg('封顶价成交！')
          setMsgType('success')
          setTimeout(() => setBidMsg(''), 3000)
        } else if (data.type === 'cancelled') {
          setBidMsg('竞拍已被商家取消')
          setMsgType('error')
        }
      } else {
        setCurrentPrice(Number(data.currentPrice))
        if (data.delayed && data.newEndTime) {
          const t = new Date(data.newEndTime).getTime()
          endTimeRef.current = t
          setDisplayMs(Math.max(0, t - Date.now()))
          setFlashDelay(true)
          setTimeout(() => setFlashDelay(false), 2000)
        }
      }
      fetchLeaderboard()
    })

    s.on('userCount', (data: any) => {
      setOnlineCount(data.count || 0)
    })

    s.on('reconnect', () => {
      s.emit('joinRoom', productId)
      getProductDetail(productId).then(res => {
        const p = res.data
        setCurrentPrice(Number(p.current_price))
        if (p.end_time) {
          const t = new Date(p.end_time).getTime()
          endTimeRef.current = t
          setDisplayMs(Math.max(0, t - Date.now()))
        }
      }).catch(() => {})
      fetchLeaderboard()
    })

    return () => {
      s.emit('leaveRoom', productId)
      s.disconnect()
    }
  }, [productId])

  useEffect(() => {
    const timer = setInterval(fetchLeaderboard, 5000)
    return () => clearInterval(timer)
  }, [productId])

  useEffect(() => {
    if (!ended || !product || endInfo) return
    const timer = setTimeout(() => {
      getProductDetail(productId).then(res => {
        const p = res.data
        if (p.winner_id) {
          getLeaderboard(productId).then(lb => {
            const w = lb.data?.[0]
            setEndInfo({
              winner: w?.nickname || '得主#' + p.winner_id,
              price: Number(p.current_price),
              won: p.winner_id === user.id
            })
          }).catch(() => {
            setEndInfo({ winner: '得主#' + p.winner_id, price: Number(p.current_price), won: p.winner_id === user.id })
          })
        } else {
          setEndInfo({ winner: '无人出价', price: 0, won: false })
        }
      }).catch(() => {})
    }, 500)
    return () => clearTimeout(timer)
  }, [ended])

  const handleBid = async () => {
    if (!product || product.status !== 'ongoing' || endedRef.current) return

    const amount = currentPrice + Number(product.increment)
    setBtnDisabled(true)

    try {
      const res = await placeBid(productId, user.id, amount)
      if (audioRef.current) { audioRef.current.currentTime = 0; audioRef.current.play().catch(() => {}) }
      if (res.data.ended) {
        endedRef.current = true
        setEnded(true)
        endTimeRef.current = 0
        setDisplayMs(0)
        setBidMsg('🎉 封顶价成交！')
        setMsgType('success')
        setTimeout(() => setBidMsg(''), 3000)
      } else {
        setCurrentPrice(Number(res.data.currentPrice))
        if (res.data.delayed && res.data.newEndTime) {
          const t = new Date(res.data.newEndTime).getTime()
          endTimeRef.current = t
          setDisplayMs(Math.max(0, t - Date.now()))
          setFlashDelay(true)
          setTimeout(() => setFlashDelay(false), 2000)
        }
        setBidMsg('出价成功！')
        setMsgType('success')
        setTimeout(() => setBidMsg(''), 1500)
      }
      fetchLeaderboard()
    } catch (err: any) {
      setBidMsg(err.response?.data?.error || '出价失败')
      setMsgType('error')
      setTimeout(() => setBidMsg(''), 2500)
    } finally {
      setTimeout(() => setBtnDisabled(false), 2000)
    }
  }

  if (!product) {
    return <div style={{ textAlign: 'center', padding: 80, color: '#999' }}>加载中...</div>
  }

  const remainingMs = displayMs
  const remainingSec = Math.ceil(remainingMs / 1000)
  const isActive = product.status === 'ongoing' && remainingMs > 0 && !ended
  const btnText = ended || remainingMs <= 0 ? '竞拍已结束'
    : product.status !== 'ongoing' ? '等待开始'
    : `⚡ 出价 ¥${(currentPrice + Number(product.increment)).toFixed(0)}`
  const timerDanger = remainingSec <= 10 && remainingSec > 0 && remainingMs > 0

  return (
    <div style={{ maxWidth: 420, margin: '0 auto', background: '#0f0f1a', minHeight: '100vh', color: '#fff', paddingBottom: 30 }}>

      <div style={{
        background: '#1a1a2e', height: 200, overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        {product.image_url ? (
          <img src={product.image_url} alt={product.name}
               style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{ fontSize: 14, color: '#555' }}>
            📺 直播画面（可替换图片/视频）
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', padding: '12px 0', background: '#12122a' }}>
        <div style={{ fontSize: 13, color: '#888', marginBottom: 2 }}>
          当前价格
          {onlineCount > 0 && <span style={{ marginLeft: 12, color: '#52c41a' }}>👥 {onlineCount} 人在线</span>}
        </div>
        <div style={{
          fontSize: 48, fontWeight: 'bold', color: '#ff4d4f',
          fontFamily: 'monospace', lineHeight: 1.1, transition: 'transform 0.15s'
        }}>
          ¥{currentPrice.toFixed(0)}
        </div>
      </div>

      <div style={{ textAlign: 'center', padding: '6px 0', background: '#0a0a18', position: 'relative' }}>
        <div style={{
          fontSize: timerDanger ? 38 : 28, fontWeight: 'bold',
          color: timerDanger ? '#ff4d4f' : '#fff',
          fontFamily: 'monospace',
          animation: timerDanger ? 'pulse 0.5s ease-in-out infinite alternate' : 'none'
        }}>
          {formatTime(remainingMs)}
        </div>
        {isActive && (
          <div style={{ fontSize: 12, color: '#666', fontFamily: 'monospace', marginTop: 2 }}>
            {formatTimeMs(remainingMs)}
          </div>
        )}
        {flashDelay && (
          <div style={{
            position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
            color: '#52c41a', fontSize: 18, fontWeight: 'bold',
            animation: 'fadeOut 2s ease-out forwards', pointerEvents: 'none'
          }}>
            +15秒
          </div>
        )}
      </div>

      {flashBeaten && (
        <div style={{
          margin: '0 12px', padding: '8px 14px', borderRadius: 8,
          background: 'rgba(255,77,79,0.15)', color: '#ff4d4f',
          fontSize: 14, textAlign: 'center', fontWeight: 'bold',
          animation: 'fadeOut 2.5s ease-out forwards'
        }}>
          ⚡ 你被超越了！当前排名第 {myRank}
        </div>
      )}

      {flashLead && (
        <div style={{
          margin: '0 12px', padding: '8px 14px', borderRadius: 8,
          background: 'rgba(82,196,26,0.15)', color: '#52c41a',
          fontSize: 14, textAlign: 'center', fontWeight: 'bold',
          animation: 'fadeOut 2s ease-out forwards'
        }}>
          🎉 领先！你是第1名
        </div>
      )}

      {bidMsg && !flashBeaten && !flashLead && (
        <div style={{
          margin: '8px 12px 0', padding: '8px 14px', borderRadius: 8,
          background: msgType === 'success' ? 'rgba(82,196,26,0.15)' : msgType === 'error' ? 'rgba(255,77,79,0.15)' : 'rgba(24,144,255,0.15)',
          color: msgType === 'success' ? '#52c41a' : msgType === 'error' ? '#ff4d4f' : '#1890ff',
          fontSize: 14, textAlign: 'center'
        }}>
          {bidMsg}
        </div>
      )}

      <div style={{ margin: '12px', padding: 14, background: '#1a1a2e', borderRadius: 12 }}>
        <div style={{ fontSize: 17, fontWeight: 'bold', marginBottom: 4 }}>{product.name}</div>
        <div style={{ fontSize: 13, color: '#888' }}>{product.description || '暂无介绍'}</div>
        <div style={{ marginTop: 8, fontSize: 12, color: '#555' }}>
          起拍价 ¥{Number(product.start_price).toFixed(0)} · 加价幅度 ¥{Number(product.increment).toFixed(0)}
          {product.ceiling_price ? ` · 封顶价 ¥${Number(product.ceiling_price).toFixed(0)}` : ''}
        </div>
      </div>

      <div style={{ margin: '0 12px 12px', padding: 14, background: '#1a1a2e', borderRadius: 12 }}>
        <div style={{ fontSize: 14, color: '#888', marginBottom: 8 }}>🏆 排行榜</div>
        {leaderboard.length === 0 ? (
          <div style={{ color: '#555', fontSize: 13, textAlign: 'center', padding: '8px 0' }}>
            暂无出价
          </div>
        ) : (
          leaderboard.map((item, idx) => (
            <div key={idx} style={{
              display: 'flex', alignItems: 'center', padding: '6px 0',
              borderBottom: idx < leaderboard.length - 1 ? '1px solid #222' : 'none',
              background: item.user_id === user.id ? 'rgba(24,144,255,0.08)' : 'transparent',
              borderRadius: 4, marginBottom: 2
            }}>
              <span style={{ width: 28, fontSize: 14, fontWeight: 'bold', color: idx === 0 ? '#faad14' : idx === 1 ? '#aaa' : idx === 2 ? '#cd7f32' : '#666' }}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
              </span>
              <span style={{ flex: 1, fontSize: 14 }}>{item.nickname}</span>
              <span style={{ fontSize: 14, fontWeight: 'bold', color: '#ff4d4f' }}>¥{Number(item.amount).toFixed(0)}</span>
            </div>
          ))
        )}
      </div>

      {endInfo && (
        <div style={{
          margin: '0 12px 12px', padding: 16, borderRadius: 12,
          background: endInfo.won ? 'rgba(82,196,26,0.12)' : 'rgba(255,77,79,0.1)',
          textAlign: 'center', border: `1px solid ${endInfo.won ? '#52c41a' : '#ff4d4f'}`
        }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>
            {endInfo.won ? '🎉 恭喜你拍到了！' : '😔 竞拍结束'}
          </div>
          <div style={{ fontSize: 14, color: '#aaa' }}>
            得主：{endInfo.winner} · 成交价：<span style={{ color: '#ff4d4f', fontWeight: 'bold' }}>¥{Number(endInfo.price).toFixed(0)}</span>
          </div>
        </div>
      )}

      <div style={{ padding: '12px 12px 0' }}>
        <button
          disabled={!isActive || btnDisabled}
          onClick={handleBid}
          style={{
            width: '100%', height: 52, fontSize: 18, fontWeight: 'bold',
            border: 'none', borderRadius: 26,
            background: isActive && !btnDisabled
              ? 'linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)'
              : '#333',
            color: isActive && !btnDisabled ? '#fff' : '#666',
            cursor: isActive && !btnDisabled ? 'pointer' : 'not-allowed'
          }}
        >
          {btnText}
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 12, padding: '0 12px' }}>
        <span onClick={() => navigate('/')}
              style={{ color: '#888', fontSize: 14, cursor: 'pointer' }}>
          返回大厅
        </span>
        <span onClick={() => navigate('/history')}
              style={{ color: '#888', fontSize: 14, cursor: 'pointer' }}>
          竞拍记录
        </span>
        <span onClick={() => navigate('/orders')}
              style={{ color: '#888', fontSize: 14, cursor: 'pointer' }}>
          我的订单
        </span>
      </div>

      <audio ref={audioRef} preload="auto">
        <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACAf39/f4B/f3+AgH9/f3+AgIB/f3+AgICAgICAgH9/f4CAgICAgICAgH9/f3+AgICAgICAgIB/f3+AgICAgICAgIB/f39/gICAgICAgIB/f3+AgICAgICAgH9/f4CAgICAgICAgH9/f3+AgICAgICAgH9/f4CAgIA=" />
      </audio>

      <style>{`
        @keyframes pulse { from { opacity: 0.6; transform: scale(1); } to { opacity: 1; transform: scale(1.05); } }
        @keyframes fadeOut { 0% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }
      `}</style>
    </div>
  )
}

export default Room
