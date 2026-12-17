import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import type { FiSimulacao } from '../types'
import {
  ORIENTACAO_ERRO,
  analisePendente,
  celularEmUso,
  credencialExpirada,
  internetDaLoja,
  loginRecusado,
  mencionaCaptcha,
  partesDoErro
} from '../utils/situacao'

/** Grupo do erro no título, o que o vendedor deve fazer em destaque e o aviso literal do banco embaixo.
 *  Análise pendente do Omni mostra só a frase do banco. */
export function CaixaErro({ simulacao }: { simulacao: FiSimulacao }) {
  const expirada = credencialExpirada(simulacao.erro)
  const tipo = loginRecusado(simulacao.erro) || expirada ? 'credencial' : (simulacao.erro_tipo ?? 'inesperado')
  const tituloFixo = expirada
    ? 'As credenciais do Safra expiraram. Atualize a senha em F&I › Credenciais dos bancos e simule de novo.'
    : internetDaLoja(simulacao.erro)
      ? simulacao.erro
      : null
  const { titulo, orientacao, somenteTitulo } = tituloFixo
    ? { titulo: tituloFixo, orientacao: undefined, somenteTitulo: true }
    : ORIENTACAO_ERRO[tipo]
  const partes = partesDoErro(simulacao.erro)
  const soBanco = analisePendente(simulacao.erro) || celularEmUso(simulacao.erro)
  const fraseBanco = partes.avisoBanco || (soBanco ? partes.orientacao : null)

  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm"
      title={
        !soBanco && somenteTitulo && !loginRecusado(simulacao.erro) && !expirada && !mencionaCaptcha(simulacao.erro)
          ? simulacao.erro ?? undefined
          : undefined
      }
    >
      <div className="flex items-start gap-2">
        <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0" />
        <div className="space-y-1">
          {!soBanco && <p className="text-red-800">{titulo}</p>}
          {!soBanco && !somenteTitulo && partes.orientacao && !mencionaCaptcha(partes.orientacao) && (
            <p className="font-semibold text-red-700">{partes.orientacao}</p>
          )}
          {fraseBanco && (
            <p className="text-sm text-red-700">
              <span className="font-medium">Mensagem do banco:</span> {fraseBanco}
            </p>
          )}
          {!soBanco && orientacao && <p className="text-red-700/80 text-xs">{orientacao}</p>}
        </div>
      </div>
    </div>
  )
}
