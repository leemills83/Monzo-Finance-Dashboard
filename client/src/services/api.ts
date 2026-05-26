import axios from 'axios'
import type { Transaction, User } from '../types'

const api = axios.create({
  baseURL: '/',
  withCredentials: true,
})

export async function fetchMe(): Promise<User | null> {
  try {
    const { data } = await api.get<User>('/auth/me')
    return data
  } catch {
    return null
  }
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const { data } = await api.get<Transaction[]>('/api/transactions')
  return data
}

export function getLoginUrl(): string {
  return '/auth/google'
}

export async function logout(): Promise<void> {
  await api.get('/auth/logout')
}
