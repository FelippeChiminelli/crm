import { classeCampo, classeRotulo } from './layout/Pagina'
import { mascararPlaca, mascararTelefone } from '../utils/formatacao'
import type { FiltroSimulacao } from '../utils/filtroSimulacao'

interface FiltroUltimasSimulacoesProps {
  filtro: FiltroSimulacao
  onChange: (filtro: FiltroSimulacao) => void
}

export function FiltroUltimasSimulacoes({ filtro, onChange }: FiltroUltimasSimulacoesProps) {
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-3">
      <label>
        <span className={classeRotulo}>Nome do lead</span>
        <input
          className={classeCampo}
          value={filtro.nome}
          onChange={(e) => onChange({ ...filtro, nome: e.target.value })}
          placeholder="Nome do cliente"
        />
      </label>
      <label>
        <span className={classeRotulo}>Placa</span>
        <input
          className={classeCampo}
          value={filtro.placa}
          onChange={(e) => onChange({ ...filtro, placa: mascararPlaca(e.target.value) })}
          placeholder="ABC1D23"
        />
      </label>
      <label>
        <span className={classeRotulo}>Telefone</span>
        <input
          className={classeCampo}
          value={filtro.telefone}
          onChange={(e) => onChange({ ...filtro, telefone: mascararTelefone(e.target.value) })}
          placeholder="(47) 99999-8888"
          inputMode="tel"
        />
      </label>
    </div>
  )
}
