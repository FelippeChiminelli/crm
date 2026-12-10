import type { ResultadoSimulacao } from '../types'
import { moeda, percentual } from '../utils/formatacao'

/** Taxas, CET, seguros e tarifas devolvidos pelo banco. */
export function DetalhesResultado({ resultado }: { resultado: ResultadoSimulacao }) {
  return (
    <div className="space-y-3 rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
        <Item rotulo="Taxa" valor={`${percentual(resultado.taxa_mensal)} a.m. · ${percentual(resultado.taxa_anual)} a.a.`} />
        <Item rotulo="CET" valor={`${percentual(resultado.cet_mensal)} a.m. · ${percentual(resultado.cet_anual)} a.a.`} />
        <Item rotulo="1º vencimento" valor={resultado.primeiro_vencimento ?? '—'} />
        <Item rotulo="Tabela" valor={resultado.tabela_comercial ?? '—'} />
        <Item rotulo="Retorno" valor={resultado.retorno ?? '—'} />
      </dl>

      {resultado.seguros.length > 0 && (
        <Lista titulo="Seguros" itens={resultado.seguros.map((s) => [s.nome, `${moeda(s.parcela_mensal)}/mês`])} />
      )}
      {resultado.tarifas.length > 0 && (
        <Lista titulo="Tarifas" itens={resultado.tarifas.map((t) => [t.nome, moeda(t.valor)])} />
      )}
    </div>
  )
}

function Item({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <dt className="text-gray-500">{rotulo}</dt>
      <dd className="font-medium text-gray-800">{valor}</dd>
    </div>
  )
}

function Lista({ titulo, itens }: { titulo: string; itens: [string, string][] }) {
  return (
    <div>
      <p className="text-gray-500 mb-1">{titulo}</p>
      <ul className="space-y-0.5">
        {itens.map(([nome, valor]) => (
          <li key={nome} className="flex justify-between gap-2">
            <span>{nome}</span>
            <span className="font-medium text-gray-800">{valor}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
