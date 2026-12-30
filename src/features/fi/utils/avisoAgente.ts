import type { EstadoAgente } from './agente'

export function agenteDesconectado(estado: EstadoAgente): boolean {
  return estado !== 'conectado'
}

export const TEXTO_MODAL_AGENTE_DESCONECTADO = {
  titulo: 'Computador desconectado',
  mensagem:
    'O computador da loja não está conectado ao Aucta Agente. Pan e BBC precisam dele para simular. Ainda assim deseja continuar?'
}
