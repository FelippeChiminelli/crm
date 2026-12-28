import { supabase } from './supabaseClient'
import { getUserEmpresaId } from './authService'
import { limparTaxas, type TaxasManuais } from '../utils/funilMeta'

export interface MetaFunil {
  vendas: number
  taxas: TaxasManuais
}

async function exigirEmpresa(): Promise<string> {
  const empresaId = await getUserEmpresaId()
  if (!empresaId) throw new Error('Não foi possível identificar a empresa')
  return empresaId
}

/** Meta do mês (YYYY-MM-01); `vendedor` nulo é a meta da loja. */
export async function buscarMeta(mes: string, vendedor: string | null): Promise<MetaFunil | null> {
  const consulta = supabase
    .from('funil_metas')
    .select('vendas, taxas')
    .eq('empresa_id', await exigirEmpresa())
    .eq('mes', mes)
  const { data, error } = await (vendedor ? consulta.eq('profile_id', vendedor) : consulta.is('profile_id', null)).maybeSingle()
  if (error) throw error
  return data ? { vendas: data.vendas, taxas: limparTaxas(data.taxas) } : null
}

export async function salvarMeta(mes: string, vendedor: string | null, meta: MetaFunil): Promise<void> {
  const { error } = await supabase.from('funil_metas').upsert(
    { empresa_id: await exigirEmpresa(), mes, profile_id: vendedor, ...meta, updated_at: new Date().toISOString() },
    { onConflict: 'empresa_id,mes,profile_id' }
  )
  if (error) throw error
}

export async function removerMeta(mes: string, vendedor: string | null): Promise<void> {
  const consulta = supabase
    .from('funil_metas')
    .delete()
    .eq('empresa_id', await exigirEmpresa())
    .eq('mes', mes)
  const { error } = await (vendedor ? consulta.eq('profile_id', vendedor) : consulta.is('profile_id', null))
  if (error) throw error
}
