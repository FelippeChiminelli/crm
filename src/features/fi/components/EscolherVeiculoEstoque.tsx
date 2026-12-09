import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { getVehicles } from '../../../services/vehicleService'
import type { Vehicle } from '../../../types'
import { formatCurrency } from '../../../utils/validation'
import { IconeCarro } from './layout/IconeCarro'

interface EscolherVeiculoEstoqueProps {
  empresaId: string
  onEscolher: (escolha: { placa: string; valor: number | null }) => void
  onClose: () => void
}

/** Preço de venda do anúncio: o promocional, quando houver. */
const precoDeVenda = (v: Vehicle) => v.promotion_price || v.price_veiculo || null

const titulo = (v: Vehicle) => v.titulo_veiculo || `${v.marca_veiculo ?? ''} ${v.modelo_veiculo ?? ''}`.trim() || 'Veículo sem título'

const foto = (v: Vehicle) => [...(v.images ?? [])].sort((a, b) => a.position - b.position)[0]?.url

export function EscolherVeiculoEstoque({ empresaId, onEscolher, onClose }: EscolherVeiculoEstoqueProps) {
  const [digitado, setDigitado] = useState('')
  const [termo, setTermo] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setTermo(digitado.trim()), 300)
    return () => clearTimeout(timer)
  }, [digitado])

  const { data: veiculos = [], isLoading } = useQuery({
    queryKey: ['fi-estoque', empresaId, termo],
    queryFn: async () => (await getVehicles(empresaId, termo ? { search: termo } : undefined, 50, 0)).vehicles
  })

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h3 className="text-base font-semibold text-gray-900">Escolher veículo do estoque</h3>
          <button type="button" onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600" aria-label="Fechar">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="border-b border-gray-100 p-3">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              autoFocus
              value={digitado}
              onChange={(e) => setDigitado(e.target.value)}
              placeholder="Buscar por placa, marca, modelo ou título..."
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        <div className="flex-1 divide-y divide-gray-100 overflow-y-auto">
          {isLoading ? (
            <p className="py-10 text-center text-sm text-gray-500">Carregando...</p>
          ) : veiculos.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">{termo ? 'Nenhum veículo encontrado.' : 'Nenhum veículo disponível no estoque.'}</p>
          ) : (
            veiculos.map((v) => (
              <LinhaVeiculo key={v.id} veiculo={v} onClick={() => onEscolher({ placa: v.plate_veiculo ?? '', valor: precoDeVenda(v) })} />
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

function LinhaVeiculo({ veiculo, onClick }: { veiculo: Vehicle; onClick: () => void }) {
  const url = foto(veiculo)
  const preco = precoDeVenda(veiculo)
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 p-3 text-left hover:bg-gray-50">
      <div className="flex h-12 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
        {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <IconeCarro className="h-5 w-8 text-gray-300" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-gray-900">{titulo(veiculo)}</p>
        <p className="text-xs text-gray-500">
          {[veiculo.plate_veiculo || 'Sem placa', veiculo.ano_veiculo].filter(Boolean).join(' · ')}
        </p>
      </div>
      <p className="flex-shrink-0 text-sm font-semibold text-primary-600">{preco ? formatCurrency(preco) : 'Sem preço'}</p>
    </button>
  )
}
