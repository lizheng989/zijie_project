import { useEffect, useState } from 'react'
import { Form, Input, InputNumber, Button, Card, message, Spin } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import { getProductDetail, updateProduct } from '../api'

function ProductEdit() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    getProductDetail(Number(id))
      .then(res => {
        form.setFieldsValue(res.data)
        setFetching(false)
      })
      .catch(() => {
        message.error('商品不存在')
        navigate('/')
      })
  }, [id])

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      await updateProduct(Number(id), values)
      message.success('修改成功！')
      navigate('/')
    } catch (err: any) {
      message.error(err.response?.data?.error || '修改失败')
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
  }

  return (
    <Card title="编辑竞拍规则" style={{ maxWidth: 600 }}>
      <Form layout="vertical" form={form} onFinish={onFinish}>
        <Form.Item label="商品名称" name="name"
                   rules={[{ required: true, message: '请输入商品名称' }]}>
          <Input />
        </Form.Item>
        <Form.Item label="商品图片URL" name="image_url">
          <Input placeholder="图片链接（可选）" />
        </Form.Item>
        <Form.Item label="商品介绍" name="description">
          <Input.TextArea rows={3} placeholder="描述商品的特色与价值" />
        </Form.Item>
        <Form.Item label="起拍价（元）" name="start_price">
          <InputNumber min={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="加价幅度（元）" name="increment"
                   rules={[{ required: true, message: '请输入加价幅度' }]}>
          <InputNumber min={1} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="竞拍时长（秒）" name="duration">
          <InputNumber min={10} max={3600} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="封顶价（元）" name="ceiling_price">
          <InputNumber min={1} style={{ width: '100%' }} placeholder="留空表示不设封顶价" />
        </Form.Item>
        <Form.Item label="延时规则" style={{ marginBottom: 0 }}>
          <div style={{ color: '#666', fontSize: 13, marginBottom: 12 }}>
            最后20秒有人出价，自动延长15秒
          </div>
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            保存修改
          </Button>
        </Form.Item>
      </Form>
    </Card>
  )
}

export default ProductEdit
