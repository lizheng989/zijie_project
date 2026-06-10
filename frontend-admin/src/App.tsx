import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import { Layout, Menu } from 'antd'
import { UnorderedListOutlined, PlusCircleOutlined, ShoppingCartOutlined } from '@ant-design/icons'
import ProductList from './pages/ProductList'
import ProductCreate from './pages/ProductCreate'
import ProductEdit from './pages/ProductEdit'
import OrderList from './pages/OrderList'

const { Sider, Content } = Layout

const menuItems = [
  { key: '/', icon: <UnorderedListOutlined />, label: <Link to="/">商品管理</Link> },
  { key: '/create', icon: <PlusCircleOutlined />, label: <Link to="/create">发布商品</Link> },
  { key: '/orders', icon: <ShoppingCartOutlined />, label: <Link to="/orders">订单管理</Link> }
]

function SideMenu() {
  const location = useLocation()
  const selectedKey = location.pathname.startsWith('/edit') ? '/' : location.pathname
  return (
    <Sider width={200} style={{ background: '#001529' }}>
      <div style={{ color: '#fff', padding: '20px 16px', fontSize: 16, fontWeight: 'bold' }}>
        竞拍管理后台
      </div>
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[selectedKey]}
        items={menuItems}
      />
    </Sider>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Layout style={{ minHeight: '100vh' }}>
        <SideMenu />
        <Content style={{ padding: 24, background: '#f5f5f5' }}>
          <Routes>
            <Route path="/" element={<ProductList />} />
            <Route path="/create" element={<ProductCreate />} />
            <Route path="/edit/:id" element={<ProductEdit />} />
            <Route path="/orders" element={<OrderList />} />
          </Routes>
        </Content>
      </Layout>
    </BrowserRouter>
  )
}

export default App
