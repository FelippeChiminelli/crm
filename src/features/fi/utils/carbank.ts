import type { Negociacao } from '../types'

export const CODIGO_CARBANK = '393'

export interface DadosCarbank {
  email: string
  quilometragem: string
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function validarCarbank(dados: DadosCarbank, telefone: string): string | null {
  if (!EMAIL.test(dados.email.trim())) return 'O Carbank pede o e-mail do cliente.'
  if (!Number(dados.quilometragem)) return 'O Carbank pede a quilometragem do veículo.'
  if (telefone.replace(/^55(?=\d{11}$)/, '').length !== 11) return 'O Carbank pede o celular do cliente com DDD. Cadastre o telefone no lead.'
  return null
}

export function negociacaoCarbank(dados: DadosCarbank, nome: string): Pick<Negociacao, 'nome' | 'email' | 'quilometragem'> {
  return { nome, email: dados.email.trim(), quilometragem: dados.quilometragem }
}
