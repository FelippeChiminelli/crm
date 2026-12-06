import { useState } from 'react'
import { visualDoBanco } from '../utils/bancosVisual'

interface LogoBancoProps {
  codigo: string
  nome: string
  tamanho?: 'sm' | 'md'
}

const TAMANHOS = { sm: 'w-9 h-9', md: 'w-11 h-11' }

/** Símbolo do banco num quadrado branco; sem arquivo de logo, a sigla na cor do banco. */
export function LogoBanco({ codigo, nome, tamanho = 'md' }: LogoBancoProps) {
  const visual = visualDoBanco(codigo, nome)
  const [falhou, setFalhou] = useState(false)

  if (visual.logo && !falhou) {
    return (
      <span className={`${TAMANHOS[tamanho]} flex-shrink-0 rounded-lg border border-gray-100 bg-white p-1 flex items-center justify-center`}>
        <img src={visual.logo} alt={nome} className="max-w-full max-h-full object-contain" onError={() => setFalhou(true)} />
      </span>
    )
  }

  return (
    <span
      className={`${TAMANHOS[tamanho]} flex-shrink-0 rounded-lg flex items-center justify-center text-white text-xs font-bold`}
      style={{ backgroundColor: visual.cor }}
      aria-label={nome}
    >
      {visual.sigla}
    </span>
  )
}
