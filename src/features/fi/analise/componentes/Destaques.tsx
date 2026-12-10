import { ExclamationTriangleIcon, InformationCircleIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { gerarDestaques, type Destaque } from '../destaques'
import type { AnaliseFi } from '../tipos'

const ESTILO: Record<Destaque['tipo'], { icone: React.ElementType; classe: string }> = {
  bom: { icone: SparklesIcon, classe: 'border-green-100 bg-green-50/70 text-green-800' },
  alerta: { icone: ExclamationTriangleIcon, classe: 'border-amber-100 bg-amber-50/70 text-amber-800' },
  info: { icone: InformationCircleIcon, classe: 'border-blue-100 bg-blue-50/70 text-blue-800' }
}

/** Leitura rápida do período em frases, para quem não quer interpretar gráfico. */
export function Destaques({ analise }: { analise: AnaliseFi }) {
  const destaques = gerarDestaques(analise)
  if (destaques.length === 0) return null
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {destaques.map(({ tipo, texto }) => {
        const { icone: Icone, classe } = ESTILO[tipo]
        return (
          <p key={texto} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${classe}`}>
            <Icone className="mt-0.5 h-4 w-4 flex-shrink-0" />
            {texto}
          </p>
        )
      })}
    </div>
  )
}
