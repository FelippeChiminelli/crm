import type { LoteSimulacao } from '../hooks/useSimulacoes'

export interface FiltroSimulacao {
  nome: string
  placa: string
  telefone: string
}

export const LIMITE_ULTIMAS = 10

const digitos = (texto: string) => texto.replace(/\D/g, '')
const placaLimpa = (texto: string) => texto.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()

/** O lote entra se o nome, a placa e o telefone preenchidos baterem com a simulação. */
export function loteCombina(lote: LoteSimulacao, filtro: FiltroSimulacao): boolean {
  const simulacao = lote.simulacoes[0]
  const negociacao = simulacao?.entrada.negociacao
  const nome = (simulacao?.leads?.name ?? '').toLowerCase()
  const placa = placaLimpa(negociacao?.placa ?? '')
  const telefones = [negociacao?.telefone ?? '', simulacao?.leads?.phone ?? ''].map(digitos)

  const nomeBusca = filtro.nome.trim().toLowerCase()
  const placaBusca = placaLimpa(filtro.placa)
  const telefoneBusca = digitos(filtro.telefone)

  if (nomeBusca && !nome.includes(nomeBusca)) return false
  if (placaBusca && !placa.includes(placaBusca)) return false
  if (telefoneBusca && !telefones.some((telefone) => telefone.includes(telefoneBusca))) return false
  return true
}

export function filtroAtivo(filtro: FiltroSimulacao): boolean {
  return Boolean(filtro.nome.trim() || filtro.placa.trim() || filtro.telefone.trim())
}
