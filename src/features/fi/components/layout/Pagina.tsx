import type { ReactNode } from 'react'
import { IconeCarro } from './IconeCarro'

interface CabecalhoProps {
  secao: string
  titulo: string
  destaque: string
  descricao: string
  acoes?: ReactNode
}

/** Título no padrão do F&I: seção pequena, título com a última parte em destaque e descrição. */
export function Cabecalho({ secao, titulo, destaque, descricao, acoes }: CabecalhoProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-sm text-gray-500">{secao}</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          {titulo} <span className="text-primary-500">{destaque}</span>
        </h1>
        <p className="mt-1 text-sm text-gray-500">{descricao}</p>
      </div>
      {acoes}
    </div>
  )
}

/** Faixa em degradê com o carro, abaixo do título. `children` é a frase, com <strong> no destaque. */
export function FaixaDestaque({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-400 via-primary-500 to-primary-800 px-5 py-4 sm:px-6">
      <div className="absolute inset-y-0 left-0 w-1/2 bg-white/10 [clip-path:polygon(0_0,75%_0,100%_50%,75%_100%,0_100%)]" />
      <p className="relative max-w-md pr-24 text-base leading-snug text-white sm:text-lg [&_strong]:font-bold">{children}</p>
      <IconeCarro className="absolute right-5 top-1/2 h-10 w-16 -translate-y-1/2 text-white/70 sm:h-12 sm:w-20" />
    </div>
  )
}

interface BlocoProps {
  icone: React.ElementType
  titulo: string
  descricao?: string
  acoes?: ReactNode
  children: ReactNode
}

/** Bloco branco de conteúdo com ícone, título e descrição. */
export function Bloco({ icone: Icone, titulo, descricao, acoes, children }: BlocoProps) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50">
            <Icone className="h-5 w-5 text-primary-500" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-gray-900">{titulo}</h2>
            {descricao && <p className="text-xs text-gray-500">{descricao}</p>}
          </div>
        </div>
        {acoes}
      </div>
      {children}
    </section>
  )
}

/** Quadro "Dicas importantes" numerado, no fim dos formulários. */
export function Dicas({ titulo = 'Dicas importantes', itens }: { titulo?: string; itens: string[] }) {
  return (
    <section className="rounded-2xl border border-primary-100 bg-primary-50/50 p-4 sm:p-5">
      <h2 className="mb-3 text-sm font-semibold text-gray-900">{titulo}</h2>
      <ol className="space-y-2">
        {itens.map((item, i) => (
          <li key={item} className="flex items-center gap-3 text-sm text-gray-600">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-primary-200 bg-white text-xs text-primary-600">
              {i + 1}
            </span>
            {item}
          </li>
        ))}
      </ol>
    </section>
  )
}

export const classeCampo =
  'w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100'
export const classeRotulo = 'block text-xs font-semibold text-gray-700 mb-1'
