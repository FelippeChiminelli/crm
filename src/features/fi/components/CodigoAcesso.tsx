import { useState, type FormEvent } from 'react'
import { useToastContext } from '../../../contexts/ToastContext'
import { enviarCodigo } from '../services/fiService'

interface CodigoAcessoProps {
  simulacaoId: string
  nomeBanco: string
  aviso: string | null
}

/** O login do banco pediu o código de uso único do aplicativo autenticador; o robô espera no login. */
export function CodigoAcesso({ simulacaoId, nomeBanco, aviso }: CodigoAcessoProps) {
  const { showError } = useToastContext()
  const [codigo, setCodigo] = useState('')
  const [estado, setEstado] = useState<'digitando' | 'enviando' | 'enviado'>('digitando')

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    setEstado('enviando')
    try {
      await enviarCodigo(simulacaoId, codigo)
      setEstado('enviado')
    } catch (err) {
      showError('Não foi possível enviar o código', err instanceof Error ? err.message : '')
      setEstado('digitando')
    }
  }

  if (estado === 'enviado') {
    return <p className="text-sm text-blue-700">Código enviado. Entrando no {nomeBanco}...</p>
  }

  return (
    <form onSubmit={enviar} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm space-y-2">
      <p className="text-amber-900">
        {aviso ?? `O ${nomeBanco} pediu o código de acesso. Abra o aplicativo autenticador e digite o código atual.`}
      </p>
      <div className="flex gap-2">
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={8}
          placeholder="Código"
          autoFocus
          className="w-32 rounded-md border border-amber-300 px-3 py-1.5 tracking-widest"
        />
        <button
          type="submit"
          disabled={codigo.length < 6 || estado === 'enviando'}
          className="px-3 py-1.5 rounded-md bg-primary-600 text-white font-medium hover:bg-primary-700 disabled:opacity-60"
        >
          {estado === 'enviando' ? 'Enviando...' : 'Enviar'}
        </button>
      </div>
      <p className="text-xs text-amber-800">O robô aguarda o código por até 2 minutos.</p>
    </form>
  )
}
