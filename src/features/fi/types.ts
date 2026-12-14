// Valores monetários e percentuais chegam do robô como string decimal (ex.: "2412.00").
export type Decimal = string

export interface FiBanco {
  codigo: string
  nome: string
}

export type StatusCredencial = 'pendente' | 'valida' | 'invalida'

export interface FiCredencial {
  id: string
  banco: string
  usuario: string
  campos_extras: Record<string, string>
  status: StatusCredencial
  validada_em: string | null
  updated_at: string
}

export type StatusSimulacao =
  | 'pendente'
  | 'processando'
  | 'aguardando_codigo'
  | 'aguardando_versao'
  | 'concluida'
  | 'erro'
  | 'cancelada'

export type TipoErro = 'credencial' | 'cadastro' | 'fora_do_horario' | 'portal' | 'dados' | 'inesperado' | 'computador'

export interface OpcaoParcela {
  prazo: number
  valor: Decimal
  situacao: 'aprovado' | 'avaliar' | 'desconhecida'
}

export interface ResultadoSimulacao {
  status: 'aprovado' | 'reprovado'
  mensagem: string | null
  veiculo: string | null
  valor_veiculo: Decimal | null
  entrada: Decimal | null
  entrada_minima: Decimal | null
  entrada_maxima: Decimal | null
  valor_liberado: Decimal | null
  valor_financiado: Decimal | null
  prazo_selecionado: number | null
  parcelas: OpcaoParcela[]
  taxa_mensal: Decimal | null
  taxa_anual: Decimal | null
  cet_mensal: Decimal | null
  cet_anual: Decimal | null
  seguros: { nome: string; parcela_mensal: Decimal; total: Decimal }[]
  tarifas: { nome: string; valor: Decimal }[]
  primeiro_vencimento: string | null
  tabela_comercial: string | null
  retorno: string | null
}

export interface Negociacao {
  cpf: string
  placa: string
  valor_veiculo: string
  data_nascimento?: string | null
  entrada?: string | null
  uf_licenciamento?: string | null
  telefone?: string | null
  versao?: string | null
  observacoes?: string | null
  // Só com o Carbank na simulação.
  nome?: string | null
  email?: string | null
  quilometragem?: string | null
}

export interface FiSimulacao {
  id: string
  lote_id: string | null
  lead_id: string
  // Vem da consulta inicial; os eventos em tempo real não trazem o lead.
  leads?: { name: string } | null
  banco: string
  status: StatusSimulacao
  entrada: { negociacao: Negociacao }
  // Em 'aguardando_versao' o robô devolve só as versões do veículo para o vendedor escolher;
  // em 'aguardando_codigo', o aviso do pedido do código de acesso (ex.: código anterior recusado).
  resultado: ResultadoSimulacao | { opcoes_versao: string[] } | { aviso_codigo: string | null } | null
  erro: string | null
  erro_tipo: TipoErro | null
  // Caminho do print da tela de erro no Storage; null quando a simulação não falhou.
  captura: string | null
  iniciado_em: string | null
  concluido_em: string | null
  created_at: string
}
