import type { FiCredencial } from '../types'

/** Sem credencial, ou com a senha recusada, o banco simularia com erro: fica visível, mas não dá para marcar. */
export function podeSimular(credencial: FiCredencial | undefined): boolean {
  return !!credencial && credencial.status !== 'invalida'
}
