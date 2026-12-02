// Aucta Agente: programa instalado no computador da loja que abre o túnel SSH usado pelos robôs.

export interface FiDispositivo {
  id: string
  nome: string
  sistema: 'windows' | 'macos'
  versao_agente: string | null
  ultimo_sinal_em: string | null
  created_at: string
}

export type EstadoAgente = 'conectado' | 'desligado' | 'nao_instalado'

// O agente manda sinal a cada minuto; três minutos sem sinal = computador desligado ou agente fechado.
const LIMITE_SEM_SINAL_MS = 3 * 60 * 1000

export function estadoDoAgente(dispositivo: FiDispositivo | null | undefined, agora = Date.now()): EstadoAgente {
  if (!dispositivo) return 'nao_instalado'
  if (!dispositivo.ultimo_sinal_em) return 'desligado'
  return agora - new Date(dispositivo.ultimo_sinal_em).getTime() < LIMITE_SEM_SINAL_MS ? 'conectado' : 'desligado'
}

const BASE_DOWNLOAD = (import.meta.env.VITE_FI_AGENTE_DOWNLOAD_URL as string | undefined) ?? '/agente'

export const URL_SETUP_WINDOWS = `${BASE_DOWNLOAD.replace(/\/$/, '')}/AuctaAgente-Setup.exe`

/** Endereço da api_fi gravado no pacote; vazio usa o embutido no agente (produção). */
export const API_FI_URL = (import.meta.env.VITE_FI_API_URL as string | undefined) ?? ''

export const PASSOS_INSTALACAO = [
  'Clique em "Baixar Aucta Agente" e extraia o zip: ele gera a pasta "AuctaAgente".',
  'Abra o "AuctaAgente-Setup" de dentro da pasta. Se aparecer "O Windows protegeu o computador", clique em "Mais informações" e "Executar assim mesmo".',
  'Pronto: o agente se instala, conecta este computador a você e passa a abrir sozinho junto com o Windows. O status acima fica verde.',
  'Cada download gera um pacote novo e o anterior deixa de valer. Não compartilhe o arquivo: ele conecta o computador à sua conta.'
]
