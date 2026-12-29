import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../contexts/AuthContext'
import { ETAPAS_FUNIL, comparecimento, formatarTaxa, montarEtapas, type EtapaFunil, type FunilComercial } from '../../utils/funilComercial'
import type { EtapaMeta, OrigemTaxa, PassagemId, TaxasManuais } from '../../utils/funilMeta'

const ORIGEM_TAXA: Record<OrigemTaxa, { rotulo: string; explicacao: string; cor: string }> = {
  padrao: { rotulo: 'padrão', explicacao: 'Taxa padrão: a loja ainda não tem registro suficiente nesta passagem', cor: 'text-gray-500' },
  historico: { rotulo: 'histórico', explicacao: 'Calculada pelos últimos 3 meses fechados da loja', cor: 'text-green-700' },
  gestor: { rotulo: 'ajustada', explicacao: 'Taxa definida pelo gestor para este mês', cor: 'text-blue-700' }
}
const numero = (n: number) => n.toLocaleString('pt-BR')

interface FunilEtapasProps {
  /** Ausente em mês futuro */
  realizado: FunilComercial | null
  /** Ausente sem meta definida */
  plano: EtapaMeta[] | null
  taxas: TaxasManuais
  /** Presente só no modo de ajuste */
  aoMudarTaxas: ((taxas: TaxasManuais) => void) | null
}

/** As cinco etapas, cada uma com o realizado, a meta e quanto falta. */
export function FunilEtapas({ realizado, plano, taxas, aoMudarTaxas }: FunilEtapasProps) {
  const etapas = realizado && montarEtapas(realizado)
  return (
    <div className="flex flex-col md:flex-row md:items-stretch">
      {ETAPAS_FUNIL.map(({ id, nome }, i) => {
        const feita = etapas?.find(e => e.id === id)
        const meta = plano?.find(e => e.id === id)
        return (
          <Fragment key={id}>
            {i > 0 && <Passagem nome={nome} feita={feita} meta={meta} taxas={taxas} aoMudarTaxas={aoMudarTaxas} />}
            <Etapa nome={nome} feita={feita} meta={meta} volumes={id === 'visitas' ? realizado?.volumes : undefined} />
          </Fragment>
        )
      })}
    </div>
  )
}

interface PassagemProps extends Pick<FunilEtapasProps, 'taxas' | 'aoMudarTaxas'> {
  nome: string
  feita?: EtapaFunil
  meta?: EtapaMeta
}

function Passagem({ nome, feita, meta, taxas, aoMudarTaxas }: PassagemProps) {
  const origem = meta?.origemTaxa && ORIGEM_TAXA[meta.origemTaxa]
  return (
    <div className="flex items-center justify-center gap-1.5 py-1 text-center md:w-16 md:flex-shrink-0 md:flex-col md:gap-0 md:py-0 lg:w-20">
      {feita && (
        <span className="text-sm font-semibold text-primary-700" title={`Conversão do mês para ${nome.toLowerCase()}`}>
          {formatarTaxa(feita.taxa)}
        </span>
      )}
      <ChevronDownIcon className="h-4 w-4 text-gray-400 md:hidden" />
      <ChevronRightIcon className="hidden h-4 w-4 text-gray-400 md:block" />
      {meta && (aoMudarTaxas ? (
        <CampoTaxa
          rotulo={`Conversão para ${nome.toLowerCase()}, em %`}
          valor={taxas[meta.id as PassagemId]}
          automatica={meta.taxa}
          aoMudar={valor => {
            const novas = { ...taxas }
            if (valor === undefined) delete novas[meta.id as PassagemId]
            else novas[meta.id as PassagemId] = valor
            aoMudarTaxas(novas)
          }}
        />
      ) : (
        <span className="text-xs text-gray-600">meta {formatarTaxa(meta.taxa)}</span>
      ))}
      {origem && (
        <span className={`text-[11px] leading-tight ${origem.cor}`} title={origem.explicacao}>{origem.rotulo}</span>
      )}
    </div>
  )
}

interface CampoTaxaProps {
  rotulo: string
  valor: number | undefined
  automatica: number | null
  aoMudar: (valor: number | undefined) => void
}

function CampoTaxa({ rotulo, valor, automatica, aoMudar }: CampoTaxaProps) {
  const [texto, setTexto] = useState(valor === undefined ? '' : String(Math.round(valor * 1000) / 10).replace('.', ','))
  return (
    <input
      aria-label={rotulo}
      inputMode="decimal"
      autoComplete="off"
      placeholder={formatarTaxa(automatica)}
      className="w-16 rounded border border-gray-300 px-1 py-2 text-center md:w-14 md:py-1 text-xs text-gray-900 focus:border-primary-500 focus:ring-primary-500"
      value={texto}
      onChange={e => {
        const novo = e.target.value.replace(/[^\d,.]/g, '').slice(0, 5)
        setTexto(novo)
        const taxa = Number(novo.replace(',', '.')) / 100
        aoMudar(taxa >= 0.001 && taxa <= 1 ? taxa : undefined)
      }}
    />
  )
}

interface EtapaProps {
  nome: string
  feita?: EtapaFunil
  meta?: EtapaMeta
  /** Só em visitas, para mostrar as agendadas */
  volumes?: FunilComercial['volumes']
}

function Etapa({ nome, feita, meta, volumes }: EtapaProps) {
  const { isAdmin } = useAuthContext()
  const presenca = volumes ? comparecimento(volumes) : null
  const necessario = meta && `${meta.origem === 'estimativa' ? '≈ ' : ''}${numero(meta.necessario)}`
  return (
    <div className="min-w-0 flex-1 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 md:px-1 md:py-3 lg:px-3 md:text-center">
      {/* No celular, nome e número ficam na mesma linha para o funil caber na tela */}
      <div className="flex items-baseline justify-between gap-2 md:block">
        <p className="text-sm font-medium text-gray-600 md:text-xs">{nome}</p>
        {!feita ? (
          <p className="text-xl font-bold text-gray-900 md:mt-0.5 md:text-2xl">
            {necessario && <span className="mr-1 text-xs font-normal text-gray-600 md:block md:mr-0">Meta</span>}
            {necessario ?? '—'}
          </p>
        ) : feita.situacao === 'ok' ? (
          <p className="text-xl font-bold text-gray-900 md:mt-0.5 md:text-2xl">{numero(feita.total)}</p>
        ) : (
          <p className="text-sm text-gray-500 md:mt-1">
            {feita.situacao === 'calculando' ? 'Calculando histórico' : 'Não configurada'}
          </p>
        )}
      </div>

      {feita?.situacao === 'nao_configurada' && isAdmin && (
        <Link to="/admin?tab=funilMarcacoes" className="text-xs font-medium text-primary-600 hover:underline">
          Configurar etapas
        </Link>
      )}

      {feita && meta && <Progresso feita={feita} meta={meta} necessario={necessario!} />}

      {volumes && volumes.visitas_agendadas > 0 && (
        <p className="mt-0.5 text-xs text-gray-500">
          {numero(volumes.visitas_agendadas)} {volumes.visitas_agendadas === 1 ? 'agendada' : 'agendadas'}
          {presenca !== null && ` (${formatarTaxa(presenca)} vieram)`}
        </p>
      )}
    </div>
  )
}

function Progresso({ feita, meta, necessario }: { feita: EtapaFunil; meta: EtapaMeta; necessario: string }) {
  const falta = meta.necessario - feita.total
  const medida = feita.situacao === 'ok'
  return (
    <>
      {medida && (
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200 md:mt-2">
          <div
            className={`h-full rounded-full ${falta <= 0 ? 'bg-green-500' : 'bg-primary-500'}`}
            style={{ width: `${meta.necessario > 0 ? Math.min(100, (feita.total / meta.necessario) * 100) : 0}%` }}
          />
        </div>
      )}
      <div className="mt-1.5 flex justify-between gap-2 md:flex-col md:items-center md:gap-0 lg:flex-row lg:items-stretch lg:justify-around">
        <Destaque rotulo="Meta" valor={necessario} cor="text-gray-900" />
        {medida && (
          <Destaque
            rotulo={falta < 0 ? 'Passou' : falta === 1 ? 'Falta' : 'Faltam'}
            valor={numero(Math.abs(falta))}
            cor={falta <= 0 ? 'text-green-700' : 'text-primary-700'}
          />
        )}
      </div>
    </>
  )
}

/** Rótulo ao lado do número em telas estreitas e em cima dele no computador. */
function Destaque({ rotulo, valor, cor }: { rotulo: string; valor: string; cor: string }) {
  return (
    <p className="flex items-baseline gap-1 lg:flex-col lg:items-center lg:gap-0">
      <span className="text-xs text-gray-600">{rotulo}</span>
      <span className={`text-base font-bold md:text-sm lg:text-lg lg:leading-6 ${cor}`}>{valor}</span>
    </p>
  )
}
