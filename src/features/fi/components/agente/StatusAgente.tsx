import { Link } from 'react-router-dom'
import { ComputerDesktopIcon } from '@heroicons/react/24/outline'
import type { EstadoAgente, FiDispositivo } from '../../utils/agente'

interface StatusAgenteProps {
  estado: EstadoAgente
  dispositivo: FiDispositivo | null
  // Versão resumida (Início): uma linha e link para a tela de conexão.
  compacto?: boolean
}

const VISUAL: Record<EstadoAgente, { titulo: string; ponto: string; fundo: string }> = {
  conectado: { titulo: 'Computador conectado', ponto: 'bg-green-500', fundo: 'border-green-200 bg-green-50' },
  desligado: { titulo: 'Agente instalado, mas sem resposta', ponto: 'bg-amber-500', fundo: 'border-amber-200 bg-amber-50' },
  nao_instalado: { titulo: 'Nenhum computador conectado', ponto: 'bg-red-500', fundo: 'border-red-200 bg-red-50' }
}

function descricao(estado: EstadoAgente, dispositivo: FiDispositivo | null): string {
  if (estado === 'nao_instalado') return 'Baixe e instale o Aucta Agente no computador da loja para simular pelos bancos.'
  const nome = dispositivo?.nome ?? 'computador'
  if (estado === 'desligado') return `O Aucta Agente está instalado em "${nome}", mas não responde. Ligue o computador: o agente abre sozinho. Se continuar assim, baixe e rode o pacote de novo.`
  const sinal = dispositivo?.ultimo_sinal_em
    ? new Date(dispositivo.ultimo_sinal_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : null
  return `"${nome}" (${dispositivo?.sistema === 'windows' ? 'Windows' : 'macOS'}) está pronto para simular${sinal ? `. Último sinal às ${sinal}` : ''}.`
}

export function StatusAgente({ estado, dispositivo, compacto }: StatusAgenteProps) {
  const visual = VISUAL[estado]

  return (
    <div className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${visual.fundo}`}>
      <span className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white">
        <ComputerDesktopIcon className="h-5 w-5 text-gray-600" />
        <span className={`absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full ring-2 ring-white ${visual.ponto}`} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-900">{visual.titulo}</p>
        <p className="text-xs text-gray-600">{descricao(estado, dispositivo)}</p>
        {!compacto && dispositivo?.versao_agente && (
          <p className="text-[11px] text-gray-400">Versão do agente: {dispositivo.versao_agente}</p>
        )}
      </div>
      {compacto && (
        <Link to="/fi/conexao" className="flex-shrink-0 text-xs font-semibold text-primary-600 hover:underline">
          {estado === 'nao_instalado' ? 'Baixar instalador' : 'Ver conexão'}
        </Link>
      )}
    </div>
  )
}
