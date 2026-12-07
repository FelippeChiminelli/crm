import { Link } from 'react-router-dom'
import type { FiBanco, FiCredencial } from '../types'
import { podeSimular } from '../utils/credencial'
import { LogoBanco } from './LogoBanco'

interface SeletorBancosProps {
  bancos: FiBanco[]
  credencialDo: (banco: string) => FiCredencial | undefined
  escolhidos: string[]
  onChange: (escolhidos: string[]) => void
  className?: string
}

/** Cards dos bancos em que a simulação vai rodar; avisa antes quando falta credencial. */
export function SeletorBancos({ bancos, credencialDo, escolhidos, onChange, className }: SeletorBancosProps) {
  const alternar = (codigo: string) =>
    onChange(escolhidos.includes(codigo) ? escolhidos.filter((c) => c !== codigo) : [...escolhidos, codigo])

  return (
    <div className={className ?? 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
      {bancos.map((banco) => {
        const credencial = credencialDo(banco.codigo)
        const liberado = podeSimular(credencial)
        const marcado = liberado && escolhidos.includes(banco.codigo)
        return (
          <label
            key={banco.codigo}
            className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
              !liberado
                ? 'cursor-not-allowed border-gray-200 bg-gray-50'
                : marcado
                  ? 'cursor-pointer border-primary-400 bg-primary-50/60'
                  : 'cursor-pointer border-gray-200 bg-white hover:bg-gray-50'
            }`}
          >
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-primary-500 disabled:opacity-40"
              checked={marcado}
              disabled={!liberado}
              onChange={() => alternar(banco.codigo)}
            />
            <span className={liberado ? '' : 'opacity-50 grayscale'}>
              <LogoBanco codigo={banco.codigo} nome={banco.nome} />
            </span>
            <div className="min-w-0">
              <p className={`truncate text-sm font-semibold ${liberado ? 'text-gray-900' : 'text-gray-500'}`}>{banco.nome}</p>
              <SituacaoCredencial credencial={credencial} />
            </div>
          </label>
        )
      })}
    </div>
  )
}

function SituacaoCredencial({ credencial }: { credencial: FiCredencial | undefined }) {
  if (!podeSimular(credencial)) {
    return (
      <Link to="/fi/credenciais" className="text-xs text-red-600 hover:underline">
        {credencial ? 'Senha recusada: atualize a credencial' : 'Cadastre sua credencial'}
      </Link>
    )
  }
  return <p className="text-xs text-gray-500">Pronto para simular</p>
}
