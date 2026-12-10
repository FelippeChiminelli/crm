import { classeCampo } from '../../components/layout/Pagina'
import { ATALHOS } from '../periodos'
import type { PeriodoAnalise } from '../tipos'

interface FiltroPeriodoProps {
  periodo: PeriodoAnalise
  atalho: string | null
  onChange: (periodo: PeriodoAnalise, atalho: string | null) => void
}

/** Atalhos de período e, para datas livres, os campos De/Até. */
export function FiltroPeriodo({ periodo, atalho, onChange }: FiltroPeriodoProps) {
  const mudarData = (campo: keyof PeriodoAnalise, valor: string) => {
    if (!valor) return
    const novo = { ...periodo, [campo]: valor }
    if (novo.inicio > novo.fim) return
    onChange(novo, null)
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex rounded-lg border border-gray-200 bg-white p-0.5">
        {ATALHOS.map(({ chave, rotulo, periodo: calcular }) => (
          <button
            key={chave}
            type="button"
            onClick={() => onChange(calcular(), chave)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              atalho === chave ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      <label className="text-xs text-gray-500">
        De
        <input type="date" value={periodo.inicio} max={periodo.fim} onChange={(e) => mudarData('inicio', e.target.value)} className={`${classeCampo} py-1.5`} />
      </label>
      <label className="text-xs text-gray-500">
        Até
        <input type="date" value={periodo.fim} min={periodo.inicio} onChange={(e) => mudarData('fim', e.target.value)} className={`${classeCampo} py-1.5`} />
      </label>
    </div>
  )
}
