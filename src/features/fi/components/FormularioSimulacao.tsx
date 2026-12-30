import { useState } from 'react'
import { BuildingLibraryIcon, IdentificationIcon, PlayIcon } from '@heroicons/react/24/outline'
import { crmValidation } from '../../../utils/validation'
import { useToastContext } from '../../../contexts/ToastContext'
import { useAuthContext } from '../../../contexts/AuthContext'
import { solicitarSimulacoes } from '../services/fiService'
import type { FiBanco, FiCredencial, Negociacao } from '../types'
import { useAgente } from '../hooks/useAgente'
import { agenteDesconectado } from '../utils/avisoAgente'
import { mascararCpf, mascararPlaca, mascararTelefone } from '../utils/formatacao'
import { ModalAgenteDesconectado } from './agente/ModalAgenteDesconectado'
import { CampoEntrada } from './CampoEntrada'
import { CampoMoeda } from './CampoMoeda'
import { CamposCarbank } from './CamposCarbank'
import { CODIGO_CARBANK, negociacaoCarbank, validarCarbank, type DadosCarbank } from '../utils/carbank'
import { EscolherVeiculoEstoque } from './EscolherVeiculoEstoque'
import { IconeCarro } from './layout/IconeCarro'
import { Bloco, classeCampo, classeRotulo, Dicas } from './layout/Pagina'
import { podeSimular } from '../utils/credencial'
import { SeletorBancos } from './SeletorBancos'
import { SeletorLead, type LeadEscolhido } from './SeletorLead'

interface FormularioSimulacaoProps {
  leadInicial: LeadEscolhido | null
  // "Nova simulação" a partir de um resultado: repete os dados, mas os bancos começam desmarcados.
  negociacaoInicial?: Negociacao | null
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

export function FormularioSimulacao({ leadInicial, negociacaoInicial, bancos, credencialDo, onSolicitada }: FormularioSimulacaoProps) {
  const { showError } = useToastContext()
  const { user, profile } = useAuthContext()
  const empresaId = profile?.empresa_id
  const { consultar } = useAgente(user?.id)
  const [avisoAgente, setAvisoAgente] = useState(false)
  const [consultandoAgente, setConsultandoAgente] = useState(false)
  const [estoqueAberto, setEstoqueAberto] = useState(false)
  const n = negociacaoInicial
  const [lead, setLead] = useState<LeadEscolhido | null>(leadInicial)
  // O lead guarda o último CPF e nascimento usados; a negociação repetida pode ser de um lote antigo.
  const [cpf, setCpf] = useState(mascararCpf(leadInicial?.cpf || n?.cpf || ''))
  const [nascimento, setNascimento] = useState(leadInicial?.data_nascimento || n?.data_nascimento || '')
  const [telefone, setTelefone] = useState(mascararTelefone(n?.telefone || leadInicial?.phone || ''))
  const [placa, setPlaca] = useState(n?.placa ?? '')
  const [valor, setValor] = useState<number | null>(n ? Number(n.valor_veiculo) : null)
  const [entrada, setEntrada] = useState<number | null>(n?.entrada ? Number(n.entrada) : null)
  const [uf, setUf] = useState(n?.uf_licenciamento ?? 'SC')
  const [observacoes, setObservacoes] = useState(n?.observacoes ?? '')
  const [escolhidos, setEscolhidos] = useState<string[]>([])
  const [carbank, setCarbank] = useState<DadosCarbank>({
    email: leadInicial?.email || n?.email || '',
    quilometragem: n?.quilometragem ?? ''
  })
  const comCarbank = escolhidos.includes(CODIGO_CARBANK)
  const [enviando, setEnviando] = useState(false)
  const liberados = bancos.filter((b) => podeSimular(credencialDo(b.codigo))).map((b) => b.codigo)
  const todosMarcados = liberados.length > 0 && liberados.every((c) => escolhidos.includes(c))

  const escolherLead = (escolhido: LeadEscolhido | null) => {
    setLead(escolhido)
    setTelefone(mascararTelefone(escolhido?.phone ?? ''))
    if (escolhido?.cpf) setCpf(mascararCpf(escolhido.cpf))
    if (escolhido?.data_nascimento) setNascimento(escolhido.data_nascimento)
    if (escolhido?.email) setCarbank((atual) => ({ ...atual, email: escolhido.email! }))
  }

  const problemaDoFormulario = () => {
    const celular = telefone.replace(/\D/g, '')
    return lead
      ? validar(cpf, nascimento, placa, valor, entrada, escolhidos, celular) || (comCarbank ? validarCarbank(carbank, celular) : null)
      : 'Escolha o lead.'
  }

  const pedirSimulacao = async () => {
    const problema = problemaDoFormulario()
    if (problema) return showError('Confira os dados', problema)
    setConsultandoAgente(true)
    try {
      if (agenteDesconectado(await consultar())) {
        setAvisoAgente(true)
        return
      }
    } catch (err) {
      showError('Não foi possível verificar a conexão', err instanceof Error ? err.message : '')
      return
    } finally {
      setConsultandoAgente(false)
    }
    await enviar()
  }

  const enviar = async () => {
    const celular = telefone.replace(/\D/g, '')
    const problema = problemaDoFormulario()
    if (problema) return showError('Confira os dados', problema)
    const negociacao: Negociacao = {
      cpf: cpf.replace(/\D/g, ''),
      data_nascimento: nascimento,
      placa,
      valor_veiculo: valor!.toFixed(2),
      entrada: entrada ? entrada.toFixed(2) : null,
      uf_licenciamento: uf,
      telefone: celular || null,
      observacoes: observacoes.trim() || null,
      ...(comCarbank ? negociacaoCarbank(carbank, lead!.name) : {})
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
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Bloco icone={IdentificationIcon} titulo="Dados do Cliente" descricao="Lead, CPF, celular e data de nascimento usados na simulação.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label htmlFor="fi-lead" className={classeRotulo}>Lead <span className="text-red-500">*</span></label>
              <SeletorLead lead={lead} onChange={escolherLead} inputClass={classeCampo} />
            </div>
            <div>
              <label htmlFor="fi-cpf" className={classeRotulo}>CPF <span className="text-red-500">*</span></label>
              <input id="fi-cpf" inputMode="numeric" className={classeCampo} value={cpf} onChange={(e) => setCpf(mascararCpf(e.target.value))} placeholder="000.000.000-00" />
            </div>
            <div>
              <label htmlFor="fi-nascimento" className={classeRotulo}>Data de nascimento <span className="text-red-500">*</span></label>
              <input id="fi-nascimento" type="date" className={classeCampo} value={nascimento} onChange={(e) => setNascimento(e.target.value)} />
            </div>
            <div>
              <label htmlFor="fi-telefone" className={classeRotulo}>Celular</label>
              <input
                id="fi-telefone"
                inputMode="numeric"
                className={classeCampo}
                value={telefone}
                onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
                placeholder="(47) 99999-8888"
              />
            </div>
          </div>
        </Bloco>

        <Bloco icone={IconeCarro} titulo="Dados do Veículo" descricao="Placa, valor, entrada e onde o carro está licenciado.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fi-placa" className={classeRotulo}>Placa do carro <span className="text-red-500">*</span></label>
              <div className="flex gap-2">
                <input id="fi-placa" className={classeCampo} value={placa} onChange={(e) => setPlaca(mascararPlaca(e.target.value))} placeholder="ABC1D23" />
                {empresaId && (
                  <button
                    type="button"
                    onClick={() => setEstoqueAberto(true)}
                    title="Escolher do estoque"
                    aria-label="Escolher veículo do estoque"
                    className="flex flex-shrink-0 items-center justify-center rounded-lg border border-gray-300 bg-white px-3 text-gray-500 hover:border-primary-500 hover:text-primary-600"
                  >
                    <IconeCarro className="h-4 w-6" />
                  </button>
                )}
              </div>
            </div>
            <div>
              <label htmlFor="fi-valor" className={classeRotulo}>Valor do veículo <span className="text-red-500">*</span></label>
              <CampoMoeda id="fi-valor" className={classeCampo} valor={valor} onChange={setValor} />
            </div>
            <div>
              <label htmlFor="fi-entrada" className={classeRotulo}>Entrada</label>
              <CampoEntrada entrada={entrada} valorVeiculo={valor} onChange={setEntrada} className={classeCampo} />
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

        {comCarbank && <CamposCarbank dados={carbank} onChange={setCarbank} />}
      </div>

      <div className="space-y-4 lg:sticky lg:top-0">
        <Bloco
          icone={BuildingLibraryIcon}
          titulo="Bancos"
          descricao="Selecione onde simular."
          acoes={
            liberados.length > 0 && (
              <button
                type="button"
                onClick={() => setEscolhidos(todosMarcados ? [] : liberados)}
                className="flex-shrink-0 text-xs font-medium text-primary-600 hover:underline"
              >
                {todosMarcados ? 'Desmarcar todos' : 'Marcar todos com credencial'}
              </button>
            )
          }
        >
          <SeletorBancos bancos={bancos} credencialDo={credencialDo} escolhidos={escolhidos} onChange={setEscolhidos} className="grid grid-cols-1 gap-2 sm:grid-cols-2" />
        </Bloco>
        <button
          onClick={pedirSimulacao}
          disabled={enviando || consultandoAgente}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-500 py-3 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-60"
        >
          <PlayIcon className="h-5 w-5" />
          {enviando ? 'Enviando...' : consultandoAgente ? 'Verificando conexão...' : textoBotao(escolhidos.length)}
        </button>
        <Dicas itens={DICAS} />
      </div>

      {estoqueAberto && empresaId && (
        <EscolherVeiculoEstoque
          empresaId={empresaId}
          onClose={() => setEstoqueAberto(false)}
          onEscolher={(escolha) => {
            setPlaca(mascararPlaca(escolha.placa))
            if (escolha.valor) setValor(escolha.valor)
            setEstoqueAberto(false)
            if (!escolha.placa) showError('Veículo sem placa', 'Este veículo não tem placa no estoque. Digite a placa.')
          }}
        />
      )}

      <ModalAgenteDesconectado
        aberto={avisoAgente}
        onCancelar={() => setAvisoAgente(false)}
        onContinuar={() => {
          setAvisoAgente(false)
          void enviar()
        }}
      />
    </div>
  )
}

function textoBotao(quantidade: number): string {
  if (quantidade === 0) return 'Executar simulação'
  return `Simular em ${quantidade} ${quantidade === 1 ? 'banco' : 'bancos'}`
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
  if (telefone.length > 0 && telefone.length < 10) return 'Informe o celular com DDD, ou deixe em branco.'
  if (bancos.includes('623') && telefone.length < 10) return 'O Pan pede o celular do cliente com DDD. Informe o celular.'
  return null
}
