import { supabase } from './supabaseClient'
import { getUserEmpresaId } from './authService'
import type { FunilMarcacao } from '../utils/funilMarcacoes'

export interface MarcacaoEtapa {
  stage_id: string
  marcacao: FunilMarcacao
}

async function exigirEmpresa(): Promise<string> {
  const empresaId = await getUserEmpresaId()
  if (!empresaId) throw new Error('Não foi possível identificar a empresa')
  return empresaId
}

export async function listarMarcacoes(): Promise<MarcacaoEtapa[]> {
  const { data, error } = await supabase
    .from('funil_marcacoes_etapa')
    .select('stage_id, marcacao')
    .eq('empresa_id', await exigirEmpresa())
  if (error) throw error
  return (data || []) as MarcacaoEtapa[]
}

export async function adicionarMarcacoes(marcacoes: MarcacaoEtapa[]): Promise<void> {
  if (marcacoes.length === 0) return
  const empresaId = await exigirEmpresa()
  const { error } = await supabase
    .from('funil_marcacoes_etapa')
    .upsert(marcacoes.map(marcacao => ({ ...marcacao, empresa_id: empresaId })), {
      onConflict: 'stage_id,marcacao',
      ignoreDuplicates: true
    })
  if (error) throw error
}

export async function removerMarcacao({ stage_id, marcacao }: MarcacaoEtapa): Promise<void> {
  const { error } = await supabase
    .from('funil_marcacoes_etapa')
    .delete()
    .eq('stage_id', stage_id)
    .eq('marcacao', marcacao)
  if (error) throw error
}
