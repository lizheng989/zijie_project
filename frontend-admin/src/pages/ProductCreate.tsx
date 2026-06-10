import { useState } from 'react'
import { Form, Input, InputNumber, Button, Card, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { createProduct } from '../api'

function ProductCreate() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const onFinish = async (values: any) => {
    setLoading(true)
    try {
      await createProduct(values)
      message.success('商品发布成功！')
      navigate('/')
    } catch (err: any) {
      message.error(err.response?.data?.error || '发布失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card title="发布竞拍商品" style={{ maxWidth: 600 }}>
      <Form layout="vertical" onFinish={onFinish}
            initialValues={{ start_price: 0, duration: 300 }}>
        <Form.Item label="商品名称" name="name"
                   rules={[{ required: true, message: '请输入商品名称' }]}>
          <Input placeholder="例如：天然翡翠手镯" />
        </Form.Item>

        <Form.Item label="商品图片URL" name="image_url">
          <Input placeholder="图片链接（可选）" />
        </Form.Item>

        <Form.Item label="商品介绍" name="description">
          <Input.TextArea rows={3} placeholder="描述商品的特色与价值" />
        </Form.Item>

        <Form.Item label="起拍价（元）" name="start_price">
          <InputNumber min={0} style={{ width: '100%' }} placeholder="默认0元起拍" />
        </Form.Item>

        <Form.Item label="加价幅度（元）" name="increment"
                   rules={[{ required: true, message: '请输入加价幅度' }]}>
          <InputNumber min={1} style={{ width: '100%' }} placeholder="每次出价最少加多少元" />
        </Form.Item>

        <Form.Item label="竞拍时长（秒）" name="duration">
          <InputNumber min={10} max={3600} style={{ width: '100%' }} placeholder="默认300秒（5分钟）" />
        </Form.Item>

        <Form.Item label="封顶价（元）" name="ceiling_price">
          <InputNumber min={1} style={{ width: '100%' }} placeholder="留空表示不设封顶价" />
        </Form.Item>

        <Form.Item label="延时规则" style={{ marginBottom: 0 }}>
          <div style={{ color: '#666', fontSize: 13 }}>
            竞拍最后20秒内有人出价，倒计时自动延长15秒
          </div>
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            发布竞拍
          </Button>
        </Form.Item>
      </Form>
    </Card>
  )
}

export default ProductCreate
