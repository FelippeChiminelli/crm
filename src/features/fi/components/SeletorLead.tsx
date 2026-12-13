import { useEffect, useState } from 'react'
import { PlusIcon } from '@heroicons/react/24/outline'
import { NewLeadModal } from '../../../components/kanban/modals/NewLeadModal'
import { createLead } from '../../../services/leadService'
import { createCustomValue } from '../../../services/leadCustomValueService'
import { buscarLeads, type LeadDaSimulacao } from '../services/fiService'

export interface LeadEscolhido {
  id: string
  name: string
  phone?: string | null
  cpf?: string | null
  data_nascimento?: string | null
  email?: string | null
}

interface SeletorLeadProps {
  lead: LeadEscolhido | null
  onChange: (lead: LeadEscolhido | null) => void
  inputClass: string
}

/** O que foi digitado vai para o nome, ou para o telefone quando são só números. */
function sugestaoDoTermo(termo: string): { nome: string; telefone: string } {
  const digitos = termo.replace(/\D/g, '')
  const pareceTelefone = digitos.length >= 8 && digitos.length >= termo.replace(/\s/g, '').length * 0.6
  return pareceTelefone ? { nome: '', telefone: termo.trim() } : { nome: termo.trim(), telefone: '' }
}

/** Busca o lead por nome ou telefone; a simulação fica registrada nele. */
export function SeletorLead({ lead, onChange, inputClass }: SeletorLeadProps) {
  const [termo, setTermo] = useState('')
  const [opcoes, setOpcoes] = useState<LeadDaSimulacao[]>([])
  const [buscando, setBuscando] = useState(false)
  const [cadastrando, setCadastrando] = useState(false)

  useEffect(() => {
    if (lead) return
    const limpo = termo.trim()
    if (limpo.length < 2) {
      setOpcoes([])
      setBuscando(false)
      return
    }
    setBuscando(true)
    const id = window.setTimeout(() => {
      buscarLeads(limpo)
        .then(setOpcoes)
        .catch(() => setOpcoes([]))
        .finally(() => setBuscando(false))
    }, 300)
    return () => window.clearTimeout(id)
  }, [termo, lead])

  const semResultado = !lead && termo.trim().length >= 2 && !buscando && opcoes.length === 0
  const sugestao = sugestaoDoTermo(lead ? '' : termo)

  const criar = async (dados: Parameters<typeof createLead>[0], campos: Record<string, unknown>) => {
    const { data, error } = await createLead(dados)
    if (error || !data) throw new Error(error?.message ?? 'Não foi possível cadastrar o lead')
    await salvarCamposPersonalizados(data.id, campos)
    return data
  }

  return (
    <div className="flex items-start gap-2">
      <div className="relative min-w-0 flex-1">
        {lead ? (
          <div className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-primary-300 bg-primary-50 text-sm">
            <span className="font-medium text-gray-900">{lead.name}</span>
            <button type="button" onClick={() => onChange(null)} className="text-xs text-primary-600 hover:underline">
              Trocar
            </button>
          </div>
        ) : (
          <>
            <input
              id="fi-lead"
              className={inputClass}
              placeholder="Nome, telefone ou final do telefone"
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              autoComplete="off"
            />
            {opcoes.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                {opcoes.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => onChange(o)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      <span className="font-medium text-gray-900">{o.name}</span>
                      {o.phone && <span className="ml-2 text-xs text-gray-500">{o.phone}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {semResultado && (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-dashed border-gray-300 px-3 py-2">
                <p className="text-xs text-gray-500">Nenhum lead encontrado.</p>
                <button type="button" onClick={() => setCadastrando(true)} className="text-xs font-semibold text-primary-600 hover:underline">
                  Cadastrar lead
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <button
        type="button"
        onClick={() => setCadastrando(true)}
        title="Cadastrar novo lead"
        aria-label="Cadastrar novo lead"
        className="flex h-[42px] flex-shrink-0 items-center justify-center rounded-lg border border-gray-300 bg-white px-3 text-gray-500 hover:border-primary-500 hover:text-primary-600"
      >
        <PlusIcon className="h-5 w-5" />
      </button>

      <NewLeadModal
        isOpen={cadastrando}
        onClose={() => setCadastrando(false)}
        pipelines={[]}
        initialName={sugestao.nome}
        initialPhone={sugestao.telefone}
        onSubmit={criar}
        onLeadCreated={(criado) => onChange({ id: criado.id, name: criado.name, phone: criado.phone ?? sugestao.telefone })}
      />
    </div>
  )
}

async function salvarCamposPersonalizados(leadId: string, campos: Record<string, unknown>): Promise<void> {
  for (const [fieldId, value] of Object.entries(campos)) {
    if (value === null || value === undefined || value === '') continue
    await createCustomValue({
      lead_id: leadId,
      field_id: fieldId,
      value: Array.isArray(value) ? value.join(',') : String(value)
    })
  }
}
