import { useAuthContext } from '../../../contexts/AuthContext'
import { FiLayout } from '../FiLayout'
import { Cabecalho } from '../components/layout/Pagina'
import { PainelAnaliseFi } from '../analise/componentes/PainelAnaliseFi'

export default function AnaliseFiPage() {
  const { isAdmin } = useAuthContext()
  return (
    <FiLayout largo>
      <Cabecalho
        secao="Desempenho"
        titulo="Análise de"
        destaque="F&I"
        descricao={isAdmin ? 'Resultados dos vendedores e dos bancos da sua loja.' : 'Os resultados das suas simulações e de cada banco.'}
      />
      <PainelAnaliseFi />
    </FiLayout>
  )
}
