import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:3001/api',
  timeout: 5000
})

export interface Product {
  id: number
  name: string
  image_url: string
  description: string
  start_price: number
  increment: number
  ceiling_price: number | null
  duration: number
  status: string
  current_price: number
  winner_id: number | null
  start_time: string | null
  end_time: string | null
}

export function getProducts() {
  return api.get<Product[]>('/products')
}

export function getProductDetail(id: number) {
  return api.get<Product>(`/products/${id}`)
}

export function placeBid(productId: number, userId: number, amount: number) {
  return api.post(`/products/${productId}/bid`, {
    user_id: userId,
    amount: amount
  })
}

export function getLeaderboard(productId: number) {
  return api.get(`/products/${productId}/leaderboard`)
}

export function getOrders() {
  return api.get('/orders')
}

export function payOrder(orderId: number) {
  return api.put(`/orders/${orderId}/pay`)
}
