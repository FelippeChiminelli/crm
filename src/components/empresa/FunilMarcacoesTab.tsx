import { useCallback, useEffect, useState } from 'react'
import { SparklesIcon } from '@heroicons/react/24/outline'
import type { Pipeline, Stage } from '../../types'
import { useToastContext } from '../../contexts/ToastContext'
import { getPipelines } from '../../services/pipelineService'
import { adicionarMarcacoes, listarMarcacoes, removerMarcacao, type MarcacaoEtapa } from '../../services/funilMarcacoesService'
import { ds } from '../../utils/designSystem'
import { FUNIL_MARCACOES, sugerirMarcacao, type FunilMarcacao } from '../../utils/funilMarcacoes'

type PipelineComEtapas = Pipeline & { stages?: Stage[] }

const chave = (stageId: string, marcacao: FunilMarcacao) => `${stageId}:${marcacao}`

export function FunilMarcacoesTab() {
  const { showSuccess, showError } = useToastContext()
  const [pipelines, setPipelines] = useState<PipelineComEtapas[]>([])
  const [marcacoes, setMarcacoes] = useState<MarcacaoEtapa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro(false)
    try {
      const [resultado, atuais] = await Promise.all([getPipelines(true), listarMarcacoes()])
      if (resultado.error) throw resultado.error
      setPipelines((resultado.data || []) as PipelineComEtapas[])
      setMarcacoes(atuais)
    } catch (err) {
      console.error('Erro ao carregar marcações do funil:', err)
      setErro(true)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => { carregar() }, [carregar])

  const marcadas = new Set(marcacoes.map(m => chave(m.stage_id, m.marcacao)))
  const etapasMarcadas = new Set(marcacoes.map(m => m.stage_id))
  // Só sugere para etapa sem marcação, para não insistir no que o gestor já decidiu
  const sugestoes: MarcacaoEtapa[] = pipelines
    .flatMap(pipeline => pipeline.stages || [])
    .filter(etapa => !etapasMarcadas.has(etapa.id))
    .flatMap(etapa => {
      const marcacao = sugerirMarcacao(etapa.name)
      return marcacao ? [{ stage_id: etapa.id, marcacao }] : []
    })
  const sugeridas = new Set(sugestoes.map(s => chave(s.stage_id, s.marcacao)))

  const salvar = async (acao: () => Promise<void>, sucesso?: string) => {
    setSalvando(true)
    try {
      await acao()
      setMarcacoes(await listarMarcacoes())
      if (sucesso) showSuccess(sucesso)
    } catch (err) {
      console.error('Erro ao salvar marcação do funil:', err)
      showError('Erro ao salvar marcação', 'Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  const alternar = (item: MarcacaoEtapa) =>
    salvar(() => marcadas.has(chave(item.stage_id, item.marcacao)) ? removerMarcacao(item) : adicionarMarcacoes([item]))

  if (carregando) return <p className="py-8 text-center text-sm text-gray-500">Carregando etapas...</p>

  if (erro) {
    return (
      <div className="py-8 text-center">
        <p className="mb-3 text-sm text-red-600">Não foi possível carregar as marcações.</p>
        <button type="button" onClick={carregar} className={ds.button('secondary')}>Tentar novamente</button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Marcações do funil</h3>
          <p className="mt-1 text-sm text-gray-600">
            Opcional. Leads, conversas, simulações do F&I, tarefas de visita e vendas já são contados automaticamente.
            Marque uma etapa só se quiser que a entrada do lead nela também conte. As etapas e os cards não mudam.
          </p>
        </div>
        {sugestoes.length > 0 && (
          <button
            type="button"
            disabled={salvando}
            onClick={() => salvar(() => adicionarMarcacoes(sugestoes), 'Sugestões aceitas')}
            className={`${ds.button('primary')} flex-shrink-0`}
          >
            <SparklesIcon className="h-5 w-5" />
            Aceitar {sugestoes.length === 1 ? 'a sugestão' : `as ${sugestoes.length} sugestões`}
          </button>
        )}
      </div>

      {pipelines.length === 0 && <p className="text-sm text-gray-500">Nenhuma pipeline ativa encontrada.</p>}

      {pipelines.map(pipeline => (
        <section key={pipeline.id} className="overflow-hidden rounded-lg border border-gray-200">
          <h4 className="border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-800">{pipeline.name}</h4>
          <ul className="divide-y divide-gray-100">
            {[...(pipeline.stages || [])].sort((a, b) => a.position - b.position).map(etapa => (
              <li key={etapa.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex items-center gap-2 text-sm text-gray-900">
                  <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: etapa.color }} />
                  {etapa.name}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {FUNIL_MARCACOES.map(({ id, nome }) => {
                    const marcada = marcadas.has(chave(etapa.id, id))
                    const sugerida = sugeridas.has(chave(etapa.id, id))
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={marcada}
                        disabled={salvando}
                        onClick={() => alternar({ stage_id: etapa.id, marcacao: id })}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-60 ${
                          marcada
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : sugerida
                              ? 'border-dashed border-teal-500 bg-teal-50 text-teal-700'
                              : 'border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {nome}{sugerida && ' (sugestão)'}
                      </button>
                    )
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
