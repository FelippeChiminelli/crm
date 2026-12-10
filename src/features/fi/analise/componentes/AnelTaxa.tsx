import { formatarTaxa } from '../periodos'

const RAIO = 26
const CIRCUNFERENCIA = 2 * Math.PI * RAIO

function corDaTaxa(taxa: number | null): string {
  if (taxa === null) return '#d1d5db'
  if (taxa >= 60) return '#16a34a'
  if (taxa >= 30) return '#f59e0b'
  return '#dc2626'
}

/** Anel de progresso com a taxa de aprovação no centro; sem respostas, anel cinza e "—". */
export function AnelTaxa({ taxa, tamanho = 64 }: { taxa: number | null; tamanho?: number }) {
  const preenchido = ((taxa ?? 0) / 100) * CIRCUNFERENCIA
  return (
    <span className="relative inline-flex flex-shrink-0 items-center justify-center" style={{ width: tamanho, height: tamanho }}>
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
        <circle cx="32" cy="32" r={RAIO} fill="none" stroke="#f3f4f6" strokeWidth="6" />
        <circle
          cx="32" cy="32" r={RAIO} fill="none" stroke={corDaTaxa(taxa)} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${preenchido} ${CIRCUNFERENCIA}`}
        />
      </svg>
      <span className="absolute text-xs font-bold text-gray-900">{formatarTaxa(taxa)}</span>
    </span>
  )
}
