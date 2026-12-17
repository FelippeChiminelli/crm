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

/** Celular com DDD, no formato (47) 99999-8888. O 55 do lead sai; DDD 55 continua. */
export function mascararTelefone(texto: string): string {
  let digitos = texto.replace(/\D/g, '')
  if (digitos.startsWith('55') && digitos.length > 11) digitos = digitos.slice(2)
  digitos = digitos.slice(0, 11)
  if (digitos.length <= 2) return digitos ? `(${digitos}` : ''
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  if (digitos.length <= 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}

export function mascararCpf(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}
