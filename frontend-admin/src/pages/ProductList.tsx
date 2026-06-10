import { useEffect, useState } from 'react'
import { Table, Tag, Button, Modal, message, Space } from 'antd'
import { useNavigate } from 'react-router-dom'
import { getProducts, startAuction, cancelAuction, deleteProduct, Product } from '../api'

const STATUS_MAP: Record<string, { color: string; label: string }> = {
  pending:   { color: 'default', label: '未开始' },
  ongoing:   { color: 'green',   label: '进行中' },
  ended:     { color: 'red',     label: '已结束' },
  cancelled: { color: 'orange',  label: '已取消' }
}

function ProductList() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const res = await getProducts()
      setProducts(res.data)
    } catch {
      message.error('加载商品列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchProducts() }, [])

  const handleStart = async (id: number) => {
    try {
      await startAuction(id)
      message.success('竞拍已开始！')
      fetchProducts()
    } catch (err: any) {
      message.error(err.response?.data?.error || '开始竞拍失败')
    }
  }

  const handleCancel = (id: number) => {
    Modal.confirm({
      title: '确认取消竞拍',
      content: '取消后竞拍将中止，无法恢复。确定要取消吗？',
      okText: '确定取消',
      cancelText: '再想想',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await cancelAuction(id)
          message.success('竞拍已取消')
          fetchProducts()
        } catch (err: any) {
          message.error(err.response?.data?.error || '取消失败')
        }
      }
    })
  }

  const handleDelete = (id: number) => {
    Modal.confirm({
      title: '确认删除',
      content: '只能删除未开始的商品。确定要删除吗？',
      okText: '删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteProduct(id)
          message.success('已删除')
          fetchProducts()
        } catch (err: any) {
          message.error(err.response?.data?.error || '删除失败')
        }
      }
    })
  }

  const columns = [
    { title: 'ID',     dataIndex: 'id',           width: 60 },
    { title: '商品名称', dataIndex: 'name',       width: 200 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => {
        const cfg = STATUS_MAP[s] || { color: 'default', label: s }
        return <Tag color={cfg.color}>{cfg.label}</Tag>
      }
    },
    {
      title: '当前价格',
      dataIndex: 'current_price',
      width: 120,
      render: (v: number) => <span style={{ color: '#ff4d4f', fontWeight: 'bold' }}>¥{v}</span>
    },
    {
      title: '起拍价',
      dataIndex: 'start_price',
      width: 100,
      render: (v: number) => `¥${v}`
    },
    {
      title: '加价幅度',
      dataIndex: 'increment',
      width: 100,
      render: (v: number) => `¥${v}`
    },
    {
      title: '操作',
      width: 240,
      render: (_: any, record: Product) => (
        <Space>
          {record.status === 'pending' && (
            <>
              <Button type="primary" size="small" onClick={() => handleStart(record.id)}>
                开始竞拍
              </Button>
              <Button size="small" onClick={() => navigate(`/edit/${record.id}`)}>
                编辑
              </Button>
              <Button danger size="small" onClick={() => handleDelete(record.id)}>
                删除
              </Button>
            </>
          )}
          {record.status === 'ongoing' && (
            <Button danger size="small" onClick={() => handleCancel(record.id)}>
              取消竞拍
            </Button>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>商品管理</h2>
        <Button type="primary" size="large" onClick={() => navigate('/create')}>
          发布新商品
        </Button>
      </div>
      <Table
        columns={columns}
        dataSource={products}
        rowKey="id"
        loading={loading}
        pagination={false}
      />
    </div>
  )
}

export default ProductList
