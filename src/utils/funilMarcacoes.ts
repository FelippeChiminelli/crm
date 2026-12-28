export type FunilMarcacao = 'simulacao' | 'visita_agendada' | 'visita_realizada'

export const FUNIL_MARCACOES: { id: FunilMarcacao; nome: string }[] = [
  { id: 'simulacao', nome: 'Simulação' },
  { id: 'visita_agendada', nome: 'Visita agendada' },
  { id: 'visita_realizada', nome: 'Visita realizada' }
]

const NAO_ACONTECEU = /\b(nao|sem|aguardando|cancelad[ao]s?|recusad[ao]s?|reprovad[ao]s?|faltou)\b/

function normalizar(nome: string): string {
  return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/** Sugere a marcação do funil pelo nome da etapa. Só sugestão: quem decide é o gestor. */
export function sugerirMarcacao(nomeEtapa: string): FunilMarcacao | null {
  const nome = normalizar(nomeEtapa)
  if (NAO_ACONTECEU.test(nome)) return null
  if (/simula/.test(nome)) return 'simulacao'
  // "vista agendada" é erro de digitação comum; "à vista" sozinho não é visita
  if (/\b(visitas?|vista)\b.*\bagendad/.test(nome) || /^agenda(mentos?|d[ao]s?)\b/.test(nome)) return 'visita_agendada'
  if (/\bvisitas?\b|\btest[ -]?drive\b/.test(nome)) return 'visita_realizada'
  return null
}
