import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { ChartPieIcon } from '@heroicons/react/24/outline'
import { Bloco } from '../../components/layout/Pagina'
import { formatarTaxa } from '../periodos'
import type { TotaisAnalise } from '../tipos'

const FATIAS = [
  { chave: 'aprovadas', rotulo: 'Aprovado', cor: '#16a34a' },
  { chave: 'reprovadas', rotulo: 'Reprovado', cor: '#dc2626' },
  { chave: 'erros', rotulo: 'Erro', cor: '#9ca3af' },
  { chave: 'andamento', rotulo: 'Em andamento', cor: '#3b82f6' }
] as const

/** Distribuição dos resultados no período, com o total no centro. */
export function ResultadoRosca({ totais }: { totais: TotaisAnalise }) {
  const fatias = FATIAS.map((f) => ({ ...f, valor: totais[f.chave] }))

  return (
    <Bloco icone={ChartPieIcon} titulo="Resultado das simulações" descricao="Como os bancos responderam">
      <div className="relative mx-auto h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={fatias.filter((f) => f.valor > 0)} dataKey="valor" innerRadius="68%" outerRadius="100%" paddingAngle={1} stroke="none">
              {fatias.filter((f) => f.valor > 0).map((f) => <Cell key={f.chave} fill={f.cor} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">{totais.simulacoes}</span>
          <span className="text-xs text-gray-500">simulações</span>
        </div>
      </div>
      <ul className="mt-4 space-y-1.5">
        {fatias.map((f) => (
          <li key={f.chave} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: f.cor }} />
            <span className="text-gray-600">{f.rotulo}</span>
            <span className="ml-auto font-semibold text-gray-900">{f.valor}</span>
            <span className="w-12 text-right text-xs text-gray-400">
              {totais.simulacoes ? formatarTaxa((f.valor / totais.simulacoes) * 100) : '—'}
            </span>
          </li>
        ))}
      </ul>
    </Bloco>
  )
}
