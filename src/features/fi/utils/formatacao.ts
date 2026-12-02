import { formatCurrency } from '../../../utils/validation'

export function moeda(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined || valor === '') return '—'
  const numero = Number(valor)
  return Number.isFinite(numero) ? formatCurrency(numero) : '—'
}

export function percentual(valor: string | null | undefined): string {
  if (!valor) return '—'
  return `${Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
}

/** Duração em mm:ss, como no contador "Tempo total de execução". */
export function cronometro(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutos = String(Math.floor(total / 60)).padStart(2, '0')
  const segundos = String(total % 60).padStart(2, '0')
  return `${minutos}:${segundos}`
}

export function mascararPlaca(texto: string): string {
  return texto.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7)
}

/** ISO AAAA-MM-DD como o campo de data grava, exibido em DD/MM/AAAA. */
export function formatarNascimento(iso: string | null | undefined): string {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.split('-')
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso
}

export function mascararCpf(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}
