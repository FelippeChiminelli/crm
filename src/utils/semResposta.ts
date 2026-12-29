export interface ConversaRecente {
  id: string
  instance_id: string | null
  lead_id: string | null
  fone: string | null
  /** Direção da última mensagem; `outbound` é o cliente */
  ultima: string | null
}

export interface SemResposta {
  total: number
  /** Números de WhatsApp com alguém esperando */
  instancias: number
  /** Número com mais gente esperando */
  principal: string | null
}

/** Conta como a lista do chat: um cliente por número de WhatsApp, mesmo com mais de uma conversa. */
export function resumirSemResposta(conversas: ConversaRecente[]): SemResposta {
  const porInstancia = new Map<string, Set<string>>()
  for (const c of conversas) {
    if (c.ultima !== 'outbound' || !c.instance_id) continue
    const contatos = porInstancia.get(c.instance_id) ?? new Set<string>()
    contatos.add(c.lead_id ?? (c.fone?.replace(/\D/g, '') || c.id))
    porInstancia.set(c.instance_id, contatos)
  }
  const ordenadas = [...porInstancia].sort((a, b) => b[1].size - a[1].size)
  return {
    total: ordenadas.reduce((soma, [, contatos]) => soma + contatos.size, 0),
    instancias: ordenadas.length,
    principal: ordenadas[0]?.[0] ?? null
  }
}
