import type { ComponentType, ReactNode, SVGProps } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarIcon, ChatBubbleLeftRightIcon, ChevronRightIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../contexts/AuthContext'
import { buscarSemResposta } from '../../services/semRespostaService'
import type { Task } from '../../types'
import { ds } from '../../utils/designSystem'
import { situacaoDoPrazo } from '../../utils/prazo'

interface HojeCardProps {
  tarefas: Task[]
  carregando: boolean
  erro: boolean
}

/** O que precisa de ação agora; cada item abre a lista já filtrada. */
export function HojeCard({ tarefas, carregando, erro }: HojeCardProps) {
  const { user, profile, isAdmin, hasPermission } = useAuthContext()
  const empresaId = profile?.empresa_id
  const { data: semResposta, isError } = useQuery({
    queryKey: ['sem-resposta', user?.id, empresaId],
    queryFn: () => buscarSemResposta(empresaId!, user!.id, isAdmin),
    enabled: Boolean(user?.id && empresaId),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false
  })

  const prazos = tarefas.map(t => situacaoDoPrazo(t))
  const quantas = (situacao: 'atrasada' | 'vence_hoje') =>
    carregando ? undefined : prazos.filter(p => p === situacao).length
  const veTarefas = isAdmin || hasPermission('canCreateTask')

  const linkChat = new URLSearchParams({ filtro: 'nao-lidas' })
  if (semResposta?.principal) linkChat.set('instancia', semResposta.principal)

  return (
    <section className={ds.card()} aria-labelledby="hoje-titulo">
      <div className="p-3 sm:p-4">
        <h2 id="hoje-titulo" className="mb-3 text-sm font-semibold text-gray-900 sm:text-base">O que fazer hoje</h2>
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          <Item
            icone={ExclamationTriangleIcon}
            cor="bg-red-50 text-red-600"
            rotulo="Tarefas atrasadas"
            valor={quantas('atrasada')}
            erro={erro}
            para={veTarefas ? '/tasks?status=atrasada' : null}
          />
          <Item
            icone={CalendarIcon}
            cor="bg-orange-50 text-orange-600"
            rotulo="Tarefas que vencem hoje"
            valor={quantas('vence_hoje')}
            erro={erro}
            para={veTarefas ? '/tasks?status=vence_hoje' : null}
          />
          <Item
            icone={ChatBubbleLeftRightIcon}
            cor="bg-blue-50 text-blue-600"
            rotulo="Clientes sem resposta"
            detalhe={semResposta && semResposta.instancias > 1
              ? `Últimas 24 h, em ${semResposta.instancias} números`
              : 'Últimas 24 h'}
            valor={semResposta?.total}
            erro={isError}
            para={`/chat?${linkChat}`}
          />
        </div>
      </div>
    </section>
  )
}

interface ItemProps {
  icone: ComponentType<SVGProps<SVGSVGElement>>
  cor: string
  rotulo: string
  detalhe?: ReactNode
  /** Ausente enquanto carrega */
  valor: number | undefined
  erro: boolean
  /** null quando o usuário não tem acesso à página */
  para: string | null
}

function Item({ icone: Icone, cor, rotulo, detalhe, valor, erro, para }: ItemProps) {
  const conteudo = (
    <>
      <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${valor === 0 ? 'bg-gray-100 text-gray-400' : cor}`}>
        <Icone className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        {erro ? (
          <span className="block text-sm text-gray-500">Não foi possível carregar</span>
        ) : valor === undefined ? (
          <span className="my-1 block h-5 w-10 animate-pulse rounded bg-gray-200" role="status" aria-label="Carregando" />
        ) : (
          <span className="block text-xl font-bold leading-7 text-gray-900">{valor.toLocaleString('pt-BR')}</span>
        )}
        <span className="block text-xs text-gray-600">{rotulo}</span>
        {detalhe && <span className="block text-xs text-gray-500">{detalhe}</span>}
      </span>
      {para && <ChevronRightIcon className="h-4 w-4 flex-shrink-0 text-gray-400" />}
    </>
  )
  const classe = 'flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5'
  return para ? (
    <Link to={para} className={`${classe} transition-colors hover:border-gray-300 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500`}>
      {conteudo}
    </Link>
  ) : (
    <div className={classe}>{conteudo}</div>
  )
}
