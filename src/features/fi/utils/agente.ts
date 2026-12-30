// Aucta Agente: programa instalado no computador da loja que abre o túnel SSH usado pelos robôs.

export type SistemaAgente = 'windows' | 'macos'

export interface FiDispositivo {
  id: string
  nome: string
  sistema: SistemaAgente
  versao_agente: string | null
  ultimo_sinal_em: string | null
  created_at: string
}

export type EstadoAgente = 'conectado' | 'desligado' | 'nao_instalado'

export { agenteDesconectado, TEXTO_MODAL_AGENTE_DESCONECTADO } from './avisoAgente'

// O agente manda sinal a cada minuto; três minutos sem sinal = computador desligado ou agente fechado.
const LIMITE_SEM_SINAL_MS = 3 * 60 * 1000

export function estadoDoAgente(dispositivo: FiDispositivo | null | undefined, agora = Date.now()): EstadoAgente {
  if (!dispositivo) return 'nao_instalado'
  if (!dispositivo.ultimo_sinal_em) return 'desligado'
  return agora - new Date(dispositivo.ultimo_sinal_em).getTime() < LIMITE_SEM_SINAL_MS ? 'conectado' : 'desligado'
}

const BASE_DOWNLOAD = ((import.meta.env.VITE_FI_AGENTE_DOWNLOAD_URL as string | undefined) ?? '/agente').replace(/\/$/, '')

/** Endereço da api_fi gravado no pacote; vazio usa o embutido no agente (produção). */
export const API_FI_URL = (import.meta.env.VITE_FI_API_URL as string | undefined) ?? ''

export interface PlataformaAgente {
  nome: string
  requisitos: string
  arquivo: string
  // Bytes iniciais esperados; sem eles o servidor devolveu outra coisa (ex.: index.html).
  assinaturas: number[][]
  // No macOS o zip precisa marcar o Setup como executável, senão ele não abre depois de extraído.
  executavel: boolean
}

export const PLATAFORMAS_AGENTE: Record<SistemaAgente, PlataformaAgente> = {
  windows: {
    nome: 'Windows',
    requisitos: 'Windows 10 ou 11 (64 bits).',
    arquivo: 'AuctaAgente-Setup.exe',
    assinaturas: [[0x4d, 0x5a]],
    executavel: false
  },
  macos: {
    nome: 'macOS',
    requisitos: 'Mac com Apple Silicon (M1 ou mais novo) ou Intel.',
    arquivo: 'AuctaAgente-Setup',
    assinaturas: [
      [0xca, 0xfe, 0xba, 0xbe],
      [0xcf, 0xfa, 0xed, 0xfe]
    ],
    executavel: true
  }
}

export const urlDoSetup = (sistema: SistemaAgente) => `${BASE_DOWNLOAD}/${PLATAFORMAS_AGENTE[sistema].arquivo}`

export function sistemaDoNavegador(): SistemaAgente {
  return typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent) ? 'macos' : 'windows'
}

const AVISO_PACOTE =
  'Cada download gera um pacote novo e o anterior deixa de valer. Não compartilhe o arquivo: ele conecta o computador à sua conta.'

export const PASSOS_INSTALACAO: Record<SistemaAgente, string[]> = {
  windows: [
    'Escolha Windows, clique em "Baixar Aucta Agente" e extraia o zip: ele gera a pasta "AuctaAgente".',
    'Abra o "AuctaAgente-Setup" de dentro da pasta. Se aparecer "O Windows protegeu o computador", clique em "Mais informações" e "Executar assim mesmo".',
    'Pronto: o agente se instala, conecta este computador a você e passa a abrir sozinho junto com o Windows. O status acima fica verde.',
    AVISO_PACOTE
  ],
  macos: [
    'Escolha macOS, clique em "Baixar Aucta Agente" e abra o zip: ele gera a pasta "AuctaAgente".',
    'Abra o "AuctaAgente-Setup" de dentro da pasta. Se o Mac avisar que não pode verificar o desenvolvedor, vá em Ajustes do Sistema > Privacidade e Segurança, clique em "Abrir Mesmo Assim" e abra o Setup de novo.',
    'Pronto: o agente se instala, conecta este computador a você e passa a abrir sozinho junto com o Mac. O status acima fica verde. Pode fechar a janela do Terminal que se abriu.',
    AVISO_PACOTE
  ]
}
