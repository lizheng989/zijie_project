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
  created_at: string
  updated_at: string
}

export function createProduct(data: {
  name: string
  image_url?: string
  description?: string
  start_price?: number
  increment: number
  ceiling_price?: number | null
  duration?: number
}) {
  return api.post('/products', data)
}

export function getProducts() {
  return api.get<Product[]>('/products')
}

export function getProductDetail(id: number) {
  return api.get<Product>(`/products/${id}`)
}

export function startAuction(id: number) {
  return api.put(`/products/${id}/start`)
}

export function cancelAuction(id: number) {
  return api.put(`/products/${id}/cancel`)
}

export function updateProduct(id: number, data: any) {
  return api.put(`/products/${id}`, data)
}

export function getOrders() {
  return api.get('/orders')
}

export function deleteProduct(id: number) {
  return api.delete(`/products/${id}`)
}
