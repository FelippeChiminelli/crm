import { useAuthContext } from '../../../contexts/AuthContext'
import { useFiBancos } from '../hooks/useFiBancos'
import { CardCredencial } from './CardCredencial'

/** Credenciais do vendedor em cada banco ativo; usada no F&I e em Meu Perfil. */
export function CredenciaisBancosTab() {
  const { user } = useAuthContext()
  const { bancos, credencialDo, loading, recarregarCredenciais } = useFiBancos(user?.id)

  if (loading) return <p className="text-sm text-gray-500">Carregando...</p>

  return (
    <div className="space-y-3">
      {bancos.map((banco) => (
        <CardCredencial key={banco.codigo} banco={banco} credencial={credencialDo(banco.codigo)} onChanged={recarregarCredenciais} />
      ))}
    </div>
  )
}
