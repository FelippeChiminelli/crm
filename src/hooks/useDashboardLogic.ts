import { useEffect, useMemo } from 'react'
import { useAuthContext } from '../contexts/AuthContext'
import { useAllLeads } from './useAllLeads'
import { useTasksLogic } from './useTasksLogic'

export function useDashboardLogic() {
  const { user, isAdmin } = useAuthContext()
  const { allLeads, loading: carregandoLeads, error: erroLeads, fetchAllLeads } = useAllLeads()
  const { tasks: tarefas, loading: carregandoTarefas, error: erroTarefas, loadTasks } = useTasksLogic()

  useEffect(() => {
    fetchAllLeads()
    loadTasks()
  }, [fetchAllLeads, loadTasks])

  const leads = useMemo(() => {
    if (isAdmin || !user) return allLeads
    return allLeads.filter(lead => lead.responsible_uuid === user.id)
  }, [allLeads, isAdmin, user])

  return { leads, carregandoLeads, erroLeads, recarregarLeads: fetchAllLeads, tarefas, carregandoTarefas, erroTarefas }
}
