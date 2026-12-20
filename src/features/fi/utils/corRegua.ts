export type CorRegua = 'cinza' | 'verde' | 'laranja' | 'azul'

const SAFRA = '422'
const CARBANK = '393'
const FRASE_COR = /A entrada apresentada no card está na régua (cinza|verde|laranja|azul)\./i
const CORES_DO_BANCO: Record<string, CorRegua[]> = {
  [SAFRA]: ['cinza', 'verde', 'azul'],
  [CARBANK]: ['cinza', 'laranja', 'azul']
}
const SELO: Record<CorRegua, { rotulo: string; classe: string }> = {
  cinza: { rotulo: 'Régua cinza', classe: 'bg-gray-200 text-gray-700' },
  verde: { rotulo: 'Régua verde', classe: 'bg-green-100 text-green-700' },
  laranja: { rotulo: 'Régua laranja', classe: 'bg-orange-100 text-orange-800' },
  azul: { rotulo: 'Régua azul', classe: 'bg-sky-100 text-sky-800' }
}

/** Cor da régua da entrada mostrada no card. Safra usa verde; Carbank usa laranja. */
export function corDaRegua(banco: string, mensagem: string | null | undefined): CorRegua | null {
  if (!mensagem || !CORES_DO_BANCO[banco]) return null
  const daFrase = FRASE_COR.exec(mensagem)?.[1]?.toLowerCase() as CorRegua | undefined
  if (daFrase && CORES_DO_BANCO[banco].includes(daFrase)) return daFrase
  return corAntiga(banco, mensagem)
}

export function mensagemSemCorDaRegua(mensagem: string | null | undefined): string | null {
  if (!mensagem) return mensagem ?? null
  const limpa = mensagem.replace(FRASE_COR, ' ').replace(/\s+/g, ' ').trim()
  return limpa || null
}

export function seloDaRegua(cor: CorRegua): { rotulo: string; classe: string } {
  return SELO[cor]
}

function corAntiga(banco: string, mensagem: string): CorRegua | null {
  const texto = mensagem.toLocaleLowerCase('pt-BR')
  if (banco === SAFRA) {
    if (texto.includes('menor chance')) return 'cinza'
    if (texto.includes('boa chance')) return 'verde'
    return null
  }
  if (texto.includes('pré-aprovado') || texto.includes('pre-aprovado')) return 'azul'
  if (texto.includes('baixa probabilidade')) return 'cinza'
  if (texto.includes('sujeito à análise') || texto.includes('faixa laranja')) return 'laranja'
  return null
}
