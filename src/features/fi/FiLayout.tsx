import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { BoltIcon, ChartBarIcon, ComputerDesktopIcon, HomeIcon, KeyIcon, UserGroupIcon } from '@heroicons/react/24/outline'
import { MainLayout } from '../../components/layout/MainLayout'
import { AlertaAgente } from './components/agente/AlertaAgente'

const SUBMENU = [
  { para: '/fi', rotulo: 'Início', icone: HomeIcon, exato: true },
  { para: '/fi/simulacao', rotulo: 'Simulação', icone: BoltIcon },
  { para: '/fi/clientes', rotulo: 'Clientes', icone: UserGroupIcon },
  { para: '/fi/analise', rotulo: 'Análise', icone: ChartBarIcon },
  { para: '/fi/credenciais', rotulo: 'Credenciais dos bancos', icone: KeyIcon },
  { para: '/fi/conexao', rotulo: 'Conexão do computador', icone: ComputerDesktopIcon }
]

/** Layout do F&I: menu principal do CRM e, ao lado, o submenu do módulo. `largo` usa a largura da tela toda. */
export function FiLayout({ children, largo }: { children: ReactNode; largo?: boolean }) {
  return (
    <MainLayout>
      <div className="flex h-full flex-col lg:flex-row overflow-hidden bg-gray-50">
        <nav className="flex lg:flex-col gap-1 overflow-x-auto border-b lg:border-b-0 lg:border-r border-gray-200 bg-white p-2 lg:w-56 lg:flex-shrink-0 lg:p-3">
          <p className="hidden lg:block px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-400">F&amp;I</p>
          {SUBMENU.map(({ para, rotulo, icone: Icone, exato }) => (
            <NavLink
              key={para}
              to={para}
              end={exato}
              className={({ isActive }) =>
                `flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-primary-50 text-primary-600' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <Icone className="h-5 w-5" />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className={`mx-auto space-y-5 px-4 py-5 sm:px-6 sm:py-6 ${largo ? 'max-w-screen-2xl' : 'max-w-6xl'}`}>
            <AlertaAgente />
            {children}
          </div>
        </main>
      </div>
    </MainLayout>
  )
}
