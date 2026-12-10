/** Resposta da RPC fi_analise. Vendedor recebe só as próprias simulações (RLS); admin, a empresa toda. */

export interface PeriodoAnalise {
  inicio: string
  fim: string
}

export interface TotaisAnalise {
  simulacoes: number
  aprovadas: number
  reprovadas: number
  erros: number
  andamento: number
  financiado_medio: number | null
  parcela_media: number | null
  taxa_media: number | null
}

export interface ClientesAnalise {
  total: number
  aprovados: number
  /** Soma, por cliente, do maior valor financiado aprovado: o mesmo cliente em 5 bancos conta uma vez. */
  volume_aprovado: number
}

export interface DiaAnalise {
  dia: string
  total: number
  aprovadas: number
}

export interface ContagemResultado {
  simulacoes: number
  aprovadas: number
  reprovadas: number
  erros: number
}

export interface BancoAnalise extends ContagemResultado {
  banco: string
  nome: string
}

export interface VendedorAnalise extends ContagemResultado {
  profile_id: string
  nome: string
  admin: boolean
  clientes: number
}

export interface AnaliseFi {
  totais: TotaisAnalise
  clientes: ClientesAnalise
  por_dia: DiaAnalise[]
  por_banco: BancoAnalise[]
  por_vendedor: VendedorAnalise[]
}
