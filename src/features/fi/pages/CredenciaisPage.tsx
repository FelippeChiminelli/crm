import { BuildingLibraryIcon } from '@heroicons/react/24/outline'
import { FiLayout } from '../FiLayout'
import { CredenciaisBancosTab } from '../components/CredenciaisBancosTab'
import { Bloco, Cabecalho, Dicas, FaixaDestaque } from '../components/layout/Pagina'

const IMPORTANTE = [
  'Use o seu próprio acesso a cada portal e mantenha as credenciais atualizadas.',
  'A senha fica guardada em cofre criptografado e não aparece de novo na tela.',
  'Se um banco recusar a senha, o card mostra "Senha recusada pelo banco": atualize e simule de novo.'
]

export default function CredenciaisPage() {
  return (
    <FiLayout>
      <Cabecalho
        secao="Credenciais"
        titulo="Credenciais dos"
        destaque="Bancos"
        descricao="Gerencie seus dados de acesso aos portais dos bancos."
      />
      <FaixaDestaque>
        Seus dados <strong>sempre seguros</strong> para mais resultados.
      </FaixaDestaque>
      <Bloco icone={BuildingLibraryIcon} titulo="Credenciais dos Bancos" descricao="Mantenha seus dados de acesso atualizados para realizar as simulações.">
        <CredenciaisBancosTab />
      </Bloco>
      <Dicas titulo="Importante" itens={IMPORTANTE} />
    </FiLayout>
  )
}
