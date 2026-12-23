import type { FiSimulacao } from '../types'

/** Nome de quem pediu a simulação; o evento ao vivo não traz o perfil. */
export function nomeQuemSimulou(simulacao: FiSimulacao): string {
  const nome = simulacao.profiles?.full_name?.trim()
  return nome || '—'
}

/** Texto da linha do lote: responsável e, na lista geral, também o lead. */
export function rotuloResponsavelLead(simulacao: FiSimulacao, mostrarLead: boolean): string {
  const responsavel = `responsável: ${nomeQuemSimulou(simulacao)}`
  if (!mostrarLead) return responsavel
  return `${responsavel} - lead: ${simulacao.leads?.name?.trim() || 'Lead'}`
}

/** O realtime manda só a linha da tabela; o nome do lead e de quem simulou vêm da lista. */
export function mesclarSimulacaoAoVivo(anterior: FiSimulacao | undefined, evento: FiSimulacao): FiSimulacao {
  return {
    ...evento,
    leads: anterior?.leads ?? evento.leads,
    profiles: anterior?.profiles ?? evento.profiles
  }
}
