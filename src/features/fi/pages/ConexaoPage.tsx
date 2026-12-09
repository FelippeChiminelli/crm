import { useState } from 'react'
import { ArrowDownTrayIcon, SignalIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../contexts/AuthContext'
import { useToastContext } from '../../../contexts/ToastContext'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { FiLayout } from '../FiLayout'
import { useAgente } from '../hooks/useAgente'
import { desconectarDispositivo } from '../services/agenteService'
import { BaixarAgente } from '../components/agente/BaixarAgente'
import { StatusAgente } from '../components/agente/StatusAgente'
import { Bloco, Cabecalho, Dicas, FaixaDestaque } from '../components/layout/Pagina'
import { PASSOS_INSTALACAO, PLATAFORMAS_AGENTE, sistemaDoNavegador, type SistemaAgente } from '../utils/agente'

export default function ConexaoPage() {
  const { user } = useAuthContext()
  const { showError, showSuccess } = useToastContext()
  const { dispositivo, estado, loading, recarregar } = useAgente(user?.id)
  const [confirmarDesconexao, setConfirmarDesconexao] = useState(false)
  const [sistema, setSistema] = useState<SistemaAgente>(sistemaDoNavegador)

  const desconectar = async () => {
    setConfirmarDesconexao(false)
    if (!dispositivo) return
    try {
      await desconectarDispositivo(dispositivo.id)
      showSuccess('Computador desconectado')
      recarregar()
    } catch (err) {
      showError('Não foi possível desconectar', err instanceof Error ? err.message : '')
    }
  }

  return (
    <FiLayout>
      <Cabecalho
        secao="Conexão"
        titulo="Conexão do"
        destaque="Computador"
        descricao="Instale o Aucta Agente no computador da loja: é por ele que os robôs acessam os bancos."
      />
      <FaixaDestaque>
        Um <strong>instalador</strong>, e os bancos atendem pelo computador da sua loja.
      </FaixaDestaque>

      <Bloco
        icone={SignalIcon}
        titulo="Status da conexão"
        descricao="Atualizado automaticamente a cada 15 segundos."
        acoes={
          dispositivo && (
            <button onClick={() => setConfirmarDesconexao(true)} className="text-xs text-gray-500 hover:text-red-600">
              Desconectar computador
            </button>
          )
        }
      >
        {loading ? <p className="text-sm text-gray-500">Verificando...</p> : <StatusAgente estado={estado} dispositivo={dispositivo} />}
      </Bloco>

      <Bloco icone={ArrowDownTrayIcon} titulo="Instalador do Aucta Agente" descricao="Baixe no computador da loja que vai ficar conectado.">
        <BaixarAgente sistema={sistema} onSistemaChange={setSistema} substituiAtual={!!dispositivo} />
      </Bloco>

      <Dicas titulo={`Como instalar no ${PLATAFORMAS_AGENTE[sistema].nome}`} itens={PASSOS_INSTALACAO[sistema]} />

      <ConfirmDialog
        isOpen={confirmarDesconexao}
        title="Desconectar este computador?"
        message="As simulações param de usar este computador até você conectar um novo com o Aucta Agente."
        confirmText="Desconectar"
        cancelText="Cancelar"
        onClose={() => setConfirmarDesconexao(false)}
        onConfirm={desconectar}
      />
    </FiLayout>
  )
}
