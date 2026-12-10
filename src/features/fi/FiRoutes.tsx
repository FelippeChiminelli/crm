import { Navigate, Route, Routes } from 'react-router-dom'
import FiInicioPage from './pages/FiInicioPage'
import SimulacaoRapidaPage from './pages/SimulacaoRapidaPage'
import ClientesPage from './pages/ClientesPage'
import ClienteResultadosPage from './pages/ClienteResultadosPage'
import CredenciaisPage from './pages/CredenciaisPage'
import ConexaoPage from './pages/ConexaoPage'
import AnaliseFiPage from './pages/AnaliseFiPage'

/** Módulo F&I (chunk lazy), montado sob /fi/* em routes/index.tsx. */
export default function FiRoutes() {
  return (
    <Routes>
      <Route index element={<FiInicioPage />} />
      <Route path="simulacao" element={<SimulacaoRapidaPage />} />
      <Route path="clientes" element={<ClientesPage />} />
      <Route path="clientes/:leadId" element={<ClienteResultadosPage />} />
      <Route path="analise" element={<AnaliseFiPage />} />
      <Route path="credenciais" element={<CredenciaisPage />} />
      <Route path="conexao" element={<ConexaoPage />} />
      <Route path="*" element={<Navigate to="/fi" replace />} />
    </Routes>
  )
}
