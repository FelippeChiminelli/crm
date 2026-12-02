import { useState } from 'react'
import { EyeIcon, EyeSlashIcon, LockClosedIcon, UserIcon } from '@heroicons/react/24/outline'
import { useToastContext } from '../../../contexts/ToastContext'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { removerCredencial, salvarCredencial } from '../services/fiService'
import type { FiBanco, FiCredencial, StatusCredencial } from '../types'
import { visualDoBanco } from '../utils/bancosVisual'
import { LogoBanco } from './LogoBanco'
import { classeCampo, classeRotulo } from './layout/Pagina'

interface CardCredencialProps {
  banco: FiBanco
  credencial: FiCredencial | undefined
  onChanged: () => void
}

const SELO: Record<StatusCredencial, { rotulo: string; classe: string }> = {
  pendente: { rotulo: 'Ainda não testada', classe: 'bg-gray-100 text-gray-600' },
  valida: { rotulo: 'Funcionando', classe: 'bg-green-100 text-green-700' },
  invalida: { rotulo: 'Senha recusada pelo banco', classe: 'bg-red-100 text-red-700' }
}

/** Acesso do vendedor a um banco. A senha guardada nunca volta para a tela; vazia mantém a atual. */
export function CardCredencial({ banco, credencial, onChanged }: CardCredencialProps) {
  const { showError, showSuccess } = useToastContext()
  const visual = visualDoBanco(banco.codigo, banco.nome)
  const [editando, setEditando] = useState(false)
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [extras, setExtras] = useState<Record<string, string>>({})
  const [verSenha, setVerSenha] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [confirmarRemocao, setConfirmarRemocao] = useState(false)

  const abrir = () => {
    setUsuario(credencial?.usuario ?? '')
    setSenha('')
    setExtras(credencial?.campos_extras ?? {})
    setEditando(true)
  }

  const executar = async (acao: () => Promise<void>, sucesso: string) => {
    setSalvando(true)
    try {
      await acao()
      showSuccess(sucesso)
      setEditando(false)
      onChanged()
    } catch (err) {
      showError('Não foi possível salvar', err instanceof Error ? err.message : '')
    } finally {
      setSalvando(false)
    }
  }

  const salvar = () => {
    if (!usuario.trim()) return showError('Informe o usuário do banco')
    if (!credencial && !senha) return showError('Informe a senha do banco')
    executar(() => salvarCredencial(banco.codigo, usuario.trim(), senha, extras), `Credencial do ${banco.nome} salva`)
  }

  const valorUsuario = editando ? usuario : credencial?.usuario ?? ''
  const extrasVisiveis = editando ? extras : credencial?.campos_extras ?? {}

  return (
    <div className="rounded-xl border border-gray-200 border-l-4 bg-white p-4" style={{ borderLeftColor: visual.cor }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <LogoBanco codigo={banco.codigo} nome={banco.nome} tamanho="sm" />
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{banco.nome}</h3>
            <p className="text-xs text-gray-500">Credenciais de acesso</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {credencial && (
            <span className={`px-2 py-0.5 text-[11px] font-medium rounded ${SELO[credencial.status].classe}`}>
              {SELO[credencial.status].rotulo}
            </span>
          )}
          {!editando && (
            <button onClick={abrir} className="text-xs font-medium text-primary-600 hover:underline">
              {credencial ? 'Editar' : 'Cadastrar'}
            </button>
          )}
          {credencial && !editando && (
            <button onClick={() => setConfirmarRemocao(true)} className="text-xs text-gray-500 hover:text-red-600">
              Remover
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <CampoComIcone icone={UserIcon} rotulo="Usuário">
          <input className={`${classeCampo} pl-9`} disabled={!editando} autoComplete="off" value={valorUsuario} onChange={(e) => setUsuario(e.target.value)} />
        </CampoComIcone>
        <CampoComIcone icone={LockClosedIcon} rotulo="Senha">
          <div className="flex gap-2">
            <input
              className={`${classeCampo} pl-9`}
              type={verSenha ? 'text' : 'password'}
              disabled={!editando}
              autoComplete="new-password"
              placeholder={editando ? (credencial ? 'Nova senha (vazio mantém a atual)' : 'Senha') : credencial ? '••••••••' : ''}
              value={editando ? senha : ''}
              onChange={(e) => setSenha(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setVerSenha((v) => !v)}
              disabled={!editando}
              className="flex-shrink-0 rounded-lg border border-gray-300 px-2.5 text-gray-500 hover:bg-gray-50 disabled:opacity-50"
              aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {verSenha ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
            </button>
          </div>
        </CampoComIcone>
        {visual.camposExtras?.map((campo) => (
          <div key={campo.chave}>
            <label className={classeRotulo}>{campo.rotulo}</label>
            <input
              className={classeCampo}
              disabled={!editando}
              placeholder={campo.placeholder}
              inputMode={campo.somenteNumeros ? 'numeric' : undefined}
              value={extrasVisiveis[campo.chave] ?? ''}
              onChange={(e) => {
                const valor = campo.somenteNumeros ? e.target.value.replace(/\D/g, '') : e.target.value
                setExtras((atuais) => ({ ...atuais, [campo.chave]: valor }))
              }}
            />
          </div>
        ))}
      </div>

      {editando && (
        <div className="mt-3 flex justify-end gap-2">
          <button onClick={() => setEditando(false)} className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 text-gray-700">
            Cancelar
          </button>
          <button
            onClick={salvar}
            disabled={salvando}
            className="px-3 py-1.5 text-sm rounded-lg bg-primary-500 text-white font-medium hover:bg-primary-600 disabled:opacity-60"
          >
            {salvando ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmarRemocao}
        title={`Remover credencial do ${banco.nome}?`}
        message="As próximas simulações neste banco vão falhar até você cadastrar de novo."
        confirmText="Remover"
        cancelText="Cancelar"
        onClose={() => setConfirmarRemocao(false)}
        onConfirm={() => {
          setConfirmarRemocao(false)
          executar(() => removerCredencial(banco.codigo), `Credencial do ${banco.nome} removida`)
        }}
      />
    </div>
  )
}

function CampoComIcone({ icone: Icone, rotulo, children }: { icone: React.ElementType; rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={classeRotulo}>{rotulo}</label>
      <div className="relative">
        <Icone className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-gray-400" />
        {children}
      </div>
    </div>
  )
}
