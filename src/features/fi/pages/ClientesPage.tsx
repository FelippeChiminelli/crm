import { useMemo, useState } from 'react'
import { MagnifyingGlassIcon, UserGroupIcon } from '@heroicons/react/24/outline'
import { LeadDetailModal } from '../../../components/leads/LeadDetailModal'
import { FiLayout } from '../FiLayout'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { useDetalheLead } from '../hooks/useDetalheLead'
import { clientesDosLotes, situacaoDoLote, type SituacaoCliente } from '../utils/clientes'
import { FiltroSituacao } from '../components/FiltroSituacao'
import { ItemCliente } from '../components/ItemCliente'
import { Bloco, Cabecalho, classeCampo, FaixaDestaque } from '../components/layout/Pagina'

export default function ClientesPage() {
  const { lotes, loading } = useSimulacoes()
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState<SituacaoCliente | null>(null)
  const clientes = useMemo(() => clientesDosLotes(lotes), [lotes])
  const detalhe = useDetalheLead()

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
            {visiveis.map((c) => (
              <ItemCliente key={c.leadId} cliente={c} onVerLead={detalhe.abrir} />
            ))}
          </ul>
        )}
      </Bloco>

      <LeadDetailModal lead={detalhe.lead} isOpen={detalhe.lead !== null} onClose={detalhe.fechar} onLeadUpdate={detalhe.atualizar} />
    </FiLayout>
  )
}
