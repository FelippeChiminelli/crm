import { Link } from 'react-router-dom'
import { EyeIcon, UserIcon } from '@heroicons/react/24/outline'
import { seloDoLote, type ClienteFi } from '../utils/clientes'
import { mascararCpf } from '../utils/formatacao'

interface Props {
  cliente: ClienteFi
  onVerLead: (leadId: string) => void
}

export function ItemCliente({ cliente: c, onVerLead }: Props) {
  const selo = seloDoLote(c.ultimoLote)
  return (
    <li className="relative flex items-center gap-3 rounded-xl border border-gray-200 border-l-4 border-l-primary-500 bg-white px-4 py-3 hover:bg-gray-50">
      <Link to={`/fi/clientes/${c.leadId}`} className="absolute inset-0 rounded-xl" aria-label={`Ver resultados de ${c.nome}`} />
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50">
        <UserIcon className="h-5 w-5 text-primary-500" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <p className="truncate font-semibold text-gray-900">{c.nome}</p>
          <button
            type="button"
            onClick={() => onVerLead(c.leadId)}
            className="relative z-10 flex-shrink-0 rounded-md p-1 text-gray-400 hover:bg-primary-50 hover:text-primary-600"
            title="Ver detalhes do lead"
            aria-label={`Ver detalhes do lead ${c.nome}`}
          >
            <EyeIcon className="h-4 w-4" />
          </button>
        </div>
        <p className="truncate text-xs text-gray-500">
          CPF {mascararCpf(c.cpf)} · {c.placa} · {c.totalLotes} {c.totalLotes === 1 ? 'simulação' : 'simulações'}
        </p>
      </div>
      <span className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${selo.classe}`}>{selo.rotulo}</span>
    </li>
  )
}
