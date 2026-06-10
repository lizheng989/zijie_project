import { useEffect, useState } from 'react'
import { Table, Tag, message } from 'antd'
import { getOrders } from '../api'

function OrderList() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const res = await getOrders()
      setOrders(res.data)
    } catch {
      message.error('加载订单列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchOrders() }, [])

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '商品名称', dataIndex: 'product_name', width: 200 },
    { title: '得主', dataIndex: 'winner_name', width: 120 },
    {
      title: '成交价',
      dataIndex: 'final_price',
      width: 120,
      render: (v: number) => <span style={{ color: '#ff4d4f', fontWeight: 'bold' }}>¥{v}</span>
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => (
        <Tag color={s === 'paid' ? 'green' : 'orange'}>
          {s === 'paid' ? '已支付' : '待支付'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      width: 180,
      render: (v: string) => v ? new Date(v).toLocaleString() : '-'
    }
  ]

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>订单管理</h2>
      <Table
        columns={columns}
        dataSource={orders}
        rowKey="id"
        loading={loading}
        pagination={false}
      />
    </div>
  )
}

export default OrderList
