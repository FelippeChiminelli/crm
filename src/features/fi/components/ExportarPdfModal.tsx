import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../contexts/AuthContext'
import { useToastContext } from '../../../contexts/ToastContext'
import type { VersaoPdf } from '../services/pdf/blocosBancos'
import { exportarSimulacaoPdf } from '../services/pdf/simulacaoPdf'
import { carregarLogos } from '../services/pdf/logosBancos'
import { loadPdfMake } from '../../../utils/pdfMake'
import type { FiSimulacao } from '../types'
import { ordenarResultados } from '../utils/comparativo'
import { resultadoDe, seloDe } from '../utils/situacao'
import { LogoBanco } from './LogoBanco'

interface ExportarPdfModalProps {
  simulacoes: FiSimulacao[]
  nomeBanco: (codigo: string) => string
  cliente: string
  onClose: () => void
}

const VERSOES: { valor: VersaoPdf; rotulo: string; descricao: string }[] = [
  { valor: 'cliente', rotulo: 'Para o cliente', descricao: 'Sem retorno, tabela, seguros, tarifas e observações dos bancos.' },
  { valor: 'interna', rotulo: 'Interna da loja', descricao: 'Com retorno, tabela, seguros, tarifas e observações dos bancos.' }
]

/** Só bancos que responderam (aprovado ou reprovado) entram no PDF; erros ficam de fora. */
export function ExportarPdfModal({ simulacoes, nomeBanco, cliente, onClose }: ExportarPdfModalProps) {
  const { empresaNome } = useAuthContext()
  const { showError } = useToastContext()
  const respondidas = ordenarResultados(simulacoes.filter((s) => resultadoDe(s)))
  const [marcados, setMarcados] = useState(() => new Set(respondidas.map((s) => s.id)))
  const [versao, setVersao] = useState<VersaoPdf>('cliente')
  const [gerando, setGerando] = useState(false)
  const codigos = respondidas.map((s) => s.banco).join(',')

  // A primeira geração (o padrão é a versão do cliente) baixa o pdfmake. Se isso
  // acontece só no clique, o navegador perde o gesto e o download não sai.
  useEffect(() => {
    void loadPdfMake()
    void carregarLogos(codigos ? codigos.split(',') : [])
  }, [codigos])

  const alternar = (id: string) =>
    setMarcados((atual) => {
      const novo = new Set(atual)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })

  const gerar = async () => {
    setGerando(true)
    try {
      const escolhidas = respondidas.filter((s) => marcados.has(s.id))
      await exportarSimulacaoPdf({ simulacoes: escolhidas, nomeBanco, empresaNome, cliente, versao })
      onClose()
    } catch (err) {
      showError('Não foi possível gerar o PDF', err instanceof Error ? err.message : '')
    } finally {
      setGerando(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Exportar simulação em PDF</h2>
            <p className="text-sm text-gray-500">Escolha os bancos e a versão do documento.</p>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600" aria-label="Fechar">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-5 overflow-y-auto">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-800">Bancos</p>
              <button
                onClick={() => setMarcados(marcados.size === respondidas.length ? new Set() : new Set(respondidas.map((s) => s.id)))}
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                {marcados.size === respondidas.length ? 'Desmarcar todos' : 'Marcar todos'}
              </button>
            </div>
            {respondidas.length === 0 ? (
              <p className="text-sm text-gray-500">Nenhum banco respondeu nesta simulação.</p>
            ) : (
              <ul className="space-y-1.5">
                {respondidas.map((s) => {
                  const selo = seloDe(s)
                  return (
                    <li key={s.id}>
                      <label className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 cursor-pointer hover:bg-gray-50">
                        <input type="checkbox" checked={marcados.has(s.id)} onChange={() => alternar(s.id)} className="rounded text-primary-600" />
                        <LogoBanco codigo={s.banco} nome={nomeBanco(s.banco)} tamanho="sm" />
                        <span className="flex-1 text-sm text-gray-900">{nomeBanco(s.banco)}</span>
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-md ${selo.classe}`}>{selo.rotulo}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section>
            <p className="mb-2 text-sm font-semibold text-gray-800">Versão</p>
            <div className="grid grid-cols-2 gap-2">
              {VERSOES.map((v) => (
                <label
                  key={v.valor}
                  className={`rounded-lg border px-3 py-2 cursor-pointer ${versao === v.valor ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'}`}
                >
                  <input type="radio" name="versao-pdf" className="sr-only" checked={versao === v.valor} onChange={() => setVersao(v.valor)} />
                  <span className="block text-sm font-medium text-gray-900">{v.rotulo}</span>
                  <span className="block text-xs text-gray-500">{v.descricao}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-100">
          <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancelar
          </button>
          <button
            onClick={gerar}
            disabled={gerando || marcados.size === 0}
            className="rounded-lg bg-primary-500 px-3 py-2 text-sm font-medium text-white hover:bg-primary-600 disabled:opacity-60"
          >
            {gerando ? 'Gerando...' : 'Gerar PDF'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
