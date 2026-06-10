import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { UserProvider } from './UserContext'
import Home from './pages/Home'
import Room from './pages/Room'
import MyOrders from './pages/MyOrders'
import MyHistory from './pages/MyHistory'

function App() {
  return (
    <UserProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/room/:id" element={<Room />} />
          <Route path="/orders" element={<MyOrders />} />
          <Route path="/history" element={<MyHistory />} />
        </Routes>
      </BrowserRouter>
    </UserProvider>
  )
}

export default App
