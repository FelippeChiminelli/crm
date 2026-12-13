import { useState } from 'react'
import { CampoMoeda } from './CampoMoeda'

interface CampoEntradaProps {
  entrada: number | null
  valorVeiculo: number | null
  onChange: (entrada: number | null) => void
  className?: string
}

/** Entrada em reais ou em % do valor do veículo; o valor em reais é o que segue para os bancos. */
export function CampoEntrada({ entrada, valorVeiculo, onChange, className }: CampoEntradaProps) {
  // Enquanto o vendedor digita o percentual, o texto dele fica como está; fora disso, o % é calculado da entrada.
  const [percentualDigitado, setPercentualDigitado] = useState<string | null>(null)
  const percentual = percentualDigitado ?? percentualDe(entrada, valorVeiculo)

  const digitarPercentual = (texto: string) => {
    const limpo = texto.replace(/[^\d,.]/g, '').replace('.', ',').slice(0, 6)
    setPercentualDigitado(limpo)
    const numero = Number(limpo.replace(',', '.'))
    if (!limpo || Number.isNaN(numero) || !valorVeiculo) return onChange(null)
    onChange(Math.round(valorVeiculo * numero) / 100)
  }

  return (
    <div className="flex gap-2">
      <CampoMoeda id="fi-entrada" className={className} valor={entrada} onChange={onChange} placeholder="Mínima do banco" />
      <div className="relative w-24 flex-shrink-0">
        <input
          id="fi-entrada-percentual"
          aria-label="Entrada em percentual do valor do veículo"
          inputMode="decimal"
          className={`${className ?? ''} pr-7`}
          value={percentual}
          onChange={(e) => digitarPercentual(e.target.value)}
          onBlur={() => setPercentualDigitado(null)}
          disabled={!valorVeiculo}
          title={valorVeiculo ? undefined : 'Informe o valor do veículo para usar o percentual'}
          placeholder="0"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-gray-400">%</span>
      </div>
    </div>
  )
}

function percentualDe(entrada: number | null, valorVeiculo: number | null): string {
  if (entrada === null || !valorVeiculo) return ''
  return (Math.round((entrada / valorVeiculo) * 10000) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}
