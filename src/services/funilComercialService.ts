import { supabase } from './supabaseClient'
import type { FunilComercial } from '../utils/funilComercial'

/** Funil de um mês (YYYY-MM-01). O banco ignora `vendedor` para quem só pode ver os próprios números. */
export async function buscarFunilComercial(mes: string, vendedor: string | null): Promise<FunilComercial> {
  const { data, error } = await supabase.rpc('funil_comercial', { p_mes: mes, p_vendedor: vendedor })
  if (error) throw error
  return data as FunilComercial
}
