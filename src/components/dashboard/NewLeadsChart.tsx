import { useMemo, useState } from 'react'
import { UserGroupIcon } from '@heroicons/react/24/outline'
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
import type { Lead } from '../../types'
import { ds } from '../../utils/designSystem'

interface NewLeadsChartProps {
  leads: Lead[]
  carregando: boolean
  erro: boolean
  aoTentar: () => void
}

function buildDailyData(leads: Lead[], days: number) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const buckets: { date: Date; label: string; total: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    buckets.push({
      date: d,
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      total: 0
    })
  }

  for (const lead of leads) {
    const created = new Date(lead.created_at)
    if (isNaN(created.getTime())) continue
    const dateStr = created.toDateString()
    const bucket = buckets.find(b => b.date.toDateString() === dateStr)
    if (bucket) bucket.total++
  }

  return buckets.map(b => ({ name: b.label, total: b.total }))
}

export function NewLeadsChart({ leads, carregando, erro, aoTentar }: NewLeadsChartProps) {
  const [days, setDays] = useState(7)

  const chartData = useMemo(() => buildDailyData(leads, days), [leads, days])

  const totalPeriod = useMemo(
    () => chartData.reduce((s, d) => s + d.total, 0),
    [chartData]
  )

  const pronto = !carregando && !erro

  return (
    <section className={ds.card()} aria-labelledby="novos-leads-titulo">
      <div className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="novos-leads-titulo" className="flex items-center gap-2 text-sm font-semibold text-gray-900 sm:text-base">
              <UserGroupIcon className="h-5 w-5 text-blue-600" />
              Novos leads
            </h2>
            {pronto && (
              <p className="text-xs text-gray-500">
                {totalPeriod.toLocaleString('pt-BR')} em {days} dias · {chartData[chartData.length - 1].total} hoje
              </p>
            )}
          </div>
          <select
            aria-label="Período"
            value={days}
            onChange={e => setDays(Number(e.target.value))}
            className="rounded-md border border-gray-300 bg-white py-1.5 pl-2 pr-8 text-xs text-gray-700 focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
          >
            <option value={7}>7 dias</option>
            <option value={14}>14 dias</option>
            <option value={30}>30 dias</option>
          </select>
        </div>

        {erro ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center" role="alert">
            <p className="text-sm text-gray-600">Não foi possível carregar os leads.</p>
            <button type="button" className={ds.button('secondary')} onClick={aoTentar}>Tentar novamente</button>
          </div>
        ) : carregando ? (
          <div className="mt-2 h-24 animate-pulse rounded-lg bg-gray-100" role="status" aria-label="Carregando leads" />
        ) : (
          <div className="mt-2 h-24">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={8} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
                  labelStyle={{ fontWeight: 600 }}
                  formatter={(value: number) => [`${value} lead${value !== 1 ? 's' : ''}`, 'Novos']}
                />
                <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  )
}
