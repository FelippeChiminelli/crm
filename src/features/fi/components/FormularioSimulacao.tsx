import { useState } from 'react'
import { BuildingLibraryIcon, IdentificationIcon, PlayIcon } from '@heroicons/react/24/outline'
import { crmValidation } from '../../../utils/validation'
import { useToastContext } from '../../../contexts/ToastContext'
import { solicitarSimulacoes } from '../services/fiService'
import type { FiBanco, FiCredencial, Negociacao } from '../types'
import { mascararCpf, mascararPlaca } from '../utils/formatacao'
import { CampoMoeda } from './CampoMoeda'
import { IconeCarro } from './layout/IconeCarro'
import { Bloco, classeCampo, classeRotulo, Dicas } from './layout/Pagina'
import { SeletorBancos } from './SeletorBancos'
import { SeletorLead, type LeadEscolhido } from './SeletorLead'

interface FormularioSimulacaoProps {
  leadInicial: LeadEscolhido | null
  bancos: FiBanco[]
  credencialDo: (banco: string) => FiCredencial | undefined
  onSolicitada: (leadId: string, loteId: string) => void
}

const UFS = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO']

const DICAS = [
  'Escolha o lead e confira CPF e data de nascimento do cliente.',
  'Confira placa, valor do veículo e entrada.',
  'Selecione pelo menos um banco com credencial cadastrada.',
  'Os resultados aparecem ao vivo, banco a banco, assim que cada um responder.'
]

export function FormularioSimulacao({ leadInicial, bancos, credencialDo, onSolicitada }: FormularioSimulacaoProps) {
  const { showError } = useToastContext()
  const [lead, setLead] = useState<LeadEscolhido | null>(leadInicial)
  const [cpf, setCpf] = useState('')
  const [nascimento, setNascimento] = useState('')
  const [placa, setPlaca] = useState('')
  const [valor, setValor] = useState<number | null>(null)
  const [entrada, setEntrada] = useState<number | null>(null)
  const [uf, setUf] = useState('SC')
  const [observacoes, setObservacoes] = useState('')
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)

  const enviar = async () => {
    const telefone = (lead?.phone ?? '').replace(/\D/g, '')
    const problema = lead ? validar(cpf, nascimento, placa, valor, entrada, escolhidos, telefone) : 'Escolha o lead.'
    if (problema) return showError('Confira os dados', problema)
    const negociacao: Negociacao = {
      cpf: cpf.replace(/\D/g, ''),
      data_nascimento: nascimento,
      placa,
      valor_veiculo: valor!.toFixed(2),
      entrada: entrada ? entrada.toFixed(2) : null,
      uf_licenciamento: uf,
      telefone: telefone || null,
      observacoes: observacoes.trim() || null
    }
    setEnviando(true)
    try {
      onSolicitada(lead!.id, await solicitarSimulacoes(lead!.id, escolhidos, negociacao))
    } catch (err) {
      showError('Não foi possível simular', err instanceof Error ? err.message : '')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(240px,0.7fr)]">
      <div className="space-y-4">
        <Bloco icone={IdentificationIcon} titulo="Dados do Cliente" descricao="Lead, CPF e data de nascimento usados na simulação.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="fi-lead" className={classeRotulo}>Lead <span className="text-red-500">*</span></label>
              <SeletorLead lead={lead} onChange={setLead} inputClass={classeCampo} />
            </div>
            <div>
              <label htmlFor="fi-cpf" className={classeRotulo}>CPF <span className="text-red-500">*</span></label>
              <input id="fi-cpf" inputMode="numeric" className={classeCampo} value={cpf} onChange={(e) => setCpf(mascararCpf(e.target.value))} placeholder="000.000.000-00" />
            </div>
            <div>
              <label htmlFor="fi-nascimento" className={classeRotulo}>Data de nascimento <span className="text-red-500">*</span></label>
              <input id="fi-nascimento" type="date" className={classeCampo} value={nascimento} onChange={(e) => setNascimento(e.target.value)} />
            </div>
          </div>
        </Bloco>

        <Bloco icone={IconeCarro} titulo="Dados do Veículo" descricao="Placa, valor, entrada e onde o carro está licenciado.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fi-placa" className={classeRotulo}>Placa do carro <span className="text-red-500">*</span></label>
              <input id="fi-placa" className={classeCampo} value={placa} onChange={(e) => setPlaca(mascararPlaca(e.target.value))} placeholder="ABC1D23" />
            </div>
            <div>
              <label htmlFor="fi-valor" className={classeRotulo}>Valor do veículo <span className="text-red-500">*</span></label>
              <CampoMoeda id="fi-valor" className={classeCampo} valor={valor} onChange={setValor} />
            </div>
            <div>
              <label htmlFor="fi-entrada" className={classeRotulo}>Entrada</label>
              <CampoMoeda id="fi-entrada" className={classeCampo} valor={entrada} onChange={setEntrada} placeholder="Mínima do banco" />
            </div>
            <div>
              <label htmlFor="fi-uf" className={classeRotulo}>UF do licenciamento</label>
              <select id="fi-uf" className={classeCampo} value={uf} onChange={(e) => setUf(e.target.value)}>
                {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label htmlFor="fi-obs" className={classeRotulo}>Observações</label>
            <textarea id="fi-obs" rows={2} className={classeCampo} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Informações da negociação..." />
          </div>
        </Bloco>
      </div>

      <div className="space-y-4 md:sticky md:top-0">
        <Bloco icone={BuildingLibraryIcon} titulo="Bancos" descricao="Selecione onde simular.">
          <SeletorBancos bancos={bancos} credencialDo={credencialDo} escolhidos={escolhidos} onChange={setEscolhidos} className="grid grid-cols-1 gap-2" />
        </Bloco>
        <button
          onClick={enviar}
          disabled={enviando}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-500 py-3 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-60"
        >
          <PlayIcon className="h-5 w-5" />
          {enviando ? 'Enviando...' : 'Executar simulação'}
        </button>
        <Dicas itens={DICAS} />
      </div>
    </div>
  )
}

function validar(
  cpf: string,
  nascimento: string,
  placa: string,
  valor: number | null,
  entrada: number | null,
  bancos: string[],
  telefone: string
): string | null {
  if (!crmValidation.cpf(cpf)) return 'CPF inválido.'
  if (!nascimento) return 'Informe a data de nascimento.'
  if (!crmValidation.birthDate(nascimento)) return 'O cliente precisa ter 18 anos ou mais.'
  if (placa.length !== 7) return 'Placa deve ter 7 caracteres.'
  if (!valor) return 'Informe o valor do veículo.'
  if (entrada !== null && entrada >= valor) return 'A entrada precisa ser menor que o valor do veículo.'
  if (bancos.length === 0) return 'Escolha ao menos um banco.'
  if (bancos.includes('623') && telefone.length < 10) return 'O Pan pede o celular do cliente. Cadastre o telefone no lead.'
  return null
}
