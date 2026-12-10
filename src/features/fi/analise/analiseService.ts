import { supabase } from '../../../services/supabaseClient'
import type { AnaliseFi, PeriodoAnalise } from './tipos'

/** Números do período já agregados no banco; `vendedor` filtra um profile (o admin no ranking). */
export async function buscarAnalise(periodo: PeriodoAnalise, vendedor: string | null): Promise<AnaliseFi> {
  const { data, error } = await supabase.rpc('fi_analise', {
    p_inicio: periodo.inicio,
    p_fim: periodo.fim,
    p_vendedor: vendedor
  })
  if (error) throw error
  return data as AnaliseFi
}
