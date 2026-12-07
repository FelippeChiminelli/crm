// Lotes com o modal "Simulando bancos" aberto: quem está vendo o resultado não precisa do aviso de conclusão.
const abertos = new Map<string, number>()

export function marcarLoteAberto(loteId: string): () => void {
  abertos.set(loteId, (abertos.get(loteId) ?? 0) + 1)
  return () => {
    const restantes = (abertos.get(loteId) ?? 1) - 1
    if (restantes > 0) abertos.set(loteId, restantes)
    else abertos.delete(loteId)
  }
}

export function loteEstaAberto(loteId: string): boolean {
  return abertos.has(loteId)
}
