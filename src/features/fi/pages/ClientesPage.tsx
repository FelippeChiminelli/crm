import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MagnifyingGlassIcon, UserGroupIcon, UserIcon } from '@heroicons/react/24/outline'
import { FiLayout } from '../FiLayout'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { clientesDosLotes, seloDoLote, situacaoDoLote, type SituacaoCliente } from '../utils/clientes'
import { mascararCpf } from '../utils/formatacao'
import { FiltroSituacao } from '../components/FiltroSituacao'
import { Bloco, Cabecalho, classeCampo, FaixaDestaque } from '../components/layout/Pagina'

export default function ClientesPage() {
  const { lotes, loading } = useSimulacoes()
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState<SituacaoCliente | null>(null)
  const clientes = useMemo(() => clientesDosLotes(lotes), [lotes])

  const encontrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    const digitos = termo.replace(/\D/g, '')
    if (!termo) return clientes
    return clientes.filter(
      (c) => c.nome.toLowerCase().includes(termo) || c.placa.toLowerCase().includes(termo) || (digitos.length >= 3 && c.cpf.includes(digitos))
    )
  }, [clientes, busca])

  const contagem = useMemo(() => {
    const total = { aprovado: 0, simulando: 0, reprovado: 0, versao: 0, sem_resposta: 0 }
    for (const c of encontrados) total[situacaoDoLote(c.ultimoLote)] += 1
    return total
  }, [encontrados])

  const visiveis = situacao ? encontrados.filter((c) => situacaoDoLote(c.ultimoLote) === situacao) : encontrados

  return (
    <FiLayout>
      <Cabecalho secao="Clientes" titulo="Histórico de" destaque="Clientes" descricao="Consulte os clientes simulados e o resultado de cada banco." />
      <FaixaDestaque>
        Todos os seus <strong>clientes</strong> simulados em um só lugar.
      </FaixaDestaque>

      <Bloco icone={UserGroupIcon} titulo="Histórico de Clientes" descricao="Clique em um cliente para ver os resultados por banco.">
        <div className="relative mb-4">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input className={`${classeCampo} pl-9`} placeholder="Digite o nome, CPF ou placa do cliente..." value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>

        {!loading && clientes.length > 0 && (
          <FiltroSituacao contagem={contagem} total={encontrados.length} valor={situacao} onChange={setSituacao} />
        )}

        {loading ? (
          <p className="text-sm text-gray-500">Carregando...</p>
        ) : visiveis.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            {clientes.length === 0 ? 'Nenhum cliente simulado ainda.' : 'Nenhum cliente encontrado.'}
          </p>
        ) : (
          <ul className="space-y-2.5">
            {visiveis.map((c) => {
              const selo = seloDoLote(c.ultimoLote)
              return (
                <li key={c.leadId}>
                  <Link
                    to={`/fi/clientes/${c.leadId}`}
                    className="flex items-center gap-3 rounded-xl border border-gray-200 border-l-4 border-l-primary-500 bg-white px-4 py-3 hover:bg-gray-50"
                  >
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50">
                      <UserIcon className="h-5 w-5 text-primary-500" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-gray-900">{c.nome}</p>
                      <p className="truncate text-xs text-gray-500">
                        CPF {mascararCpf(c.cpf)} · {c.placa} · {c.totalLotes} {c.totalLotes === 1 ? 'simulação' : 'simulações'}
                      </p>
                    </div>
                    <span className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${selo.classe}`}>{selo.rotulo}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Bloco>
    </FiLayout>
  )
}
