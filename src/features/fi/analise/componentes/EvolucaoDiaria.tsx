import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartBarIcon } from '@heroicons/react/24/outline'
import { Bloco } from '../../components/layout/Pagina'
import { diaCurto } from '../periodos'
import type { DiaAnalise } from '../tipos'

/** Simulações por dia, com a parte aprovada empilhada embaixo. */
export function EvolucaoDiaria({ dias }: { dias: DiaAnalise[] }) {
  const dados = dias.map((d) => ({ dia: diaCurto(d.dia), Aprovadas: d.aprovadas, Outras: d.total - d.aprovadas }))
  const pico = Math.max(0, ...dias.map((d) => d.total))

  return (
    <Bloco icone={ChartBarIcon} titulo="Evolução das simulações" descricao={`Simulações por dia${pico ? ` · pico de ${pico}` : ''}`}>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dados} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="dia" tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} minTickGap={12} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: '#fff7ed' }} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
            <Bar dataKey="Aprovadas" stackId="dia" fill="#16a34a" />
            <Bar dataKey="Outras" stackId="dia" fill="#fdba74" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Bloco>
  )
}
