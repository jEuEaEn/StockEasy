import { axiosClient } from './axiosClient'
import type { LoginCredentials, RegistrationInput, User } from '../types'

export interface AuthResponse {
  access_token: string
  token_type: string
  expires_in: number
  user: User
}

export async function login(
  credentials: LoginCredentials,
): Promise<AuthResponse> {
  const response = await axiosClient.post<AuthResponse>('/auth/login', credentials)
  return response.data
}

export async function register(
  input: RegistrationInput,
): Promise<AuthResponse> {
  const response = await axiosClient.post<AuthResponse>('/auth/register', input)
  return response.data
}
