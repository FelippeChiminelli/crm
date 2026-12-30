// Tipos de empresa (multi-tenancy)
export interface Empresa {
  id: string
  nome: string
  cnpj?: string
  email?: string
  telefone?: string
  endereco?: string
  ativo: boolean
  plano: 'basico' | 'premium' | 'enterprise'
  max_usuarios: number
  nicho?: string
  modulo_fi?: boolean
  parceiro_id?: string
  created_at: string
  updated_at: string
}

// Tipos de autenticação
export interface Profile {
  uuid: string
  full_name: string
  phone: string
  email: string
  birth_date?: string
  gender?: 'masculino' | 'feminino'
  empresa_id?: string
  created_at?: string
  // Campos de roteamento de leads
  participa_rotacao?: boolean
  ordem_rotacao?: number | null
  peso_rotacao?: number
  // Campo de mensagens de saudação
  greeting_message?: boolean
  // Permite que vendedor veja e edite todos os leads da empresa (apenas Leads e Kanban)
  ver_todos_leads?: boolean
}

export interface CreateProfileData {
  uuid: string
  full_name: string
  phone: string
  email: string
  birth_date?: string
  gender?: 'masculino' | 'feminino'
  empresa_id?: string
}

// Tipos para empresa
export interface CreateEmpresaData {
  nome: string
  cnpj: string
  email?: string
  telefone?: string
  endereco?: string
  plano?: 'basico' | 'premium' | 'enterprise'
  max_usuarios?: number
}

export interface UpdateEmpresaData {
  nome?: string
  cnpj?: string
  email?: string
  telefone?: string
  endereco?: string
  plano?: 'basico' | 'premium' | 'enterprise'
  max_usuarios?: number
  ativo?: boolean
}

export interface Parceiro {
  id: string
  codigo: string
  nome: string
  ativo: boolean
  created_at?: string
  updated_at?: string
}

export interface EmpresaStats {
  usuarios: number
  leads: number
  pipelines: number
  maxUsuarios: number
  plano: string
  ativo: boolean
}

// Tipos de formulário
export interface LoginFormData {
  email: string
  password: string
}

export interface RegisterFormData {
  codigoParceiro: string
  fullName: string
  phone: string
  email: string
  password: string
  confirmPassword: string
  birthDate: string
  gender: 'masculino' | 'feminino'
  // Dados da empresa (sempre obrigatório)
  empresaNome?: string
  empresaCnpj?: string
}

// Interface para criar novos usuários da empresa (admin only)
export interface CreateUserData {
  fullName: string
  email: string
  phone: string
  birthDate: string
  gender: 'masculino' | 'feminino' | 'outro'
  password: string
}

// Tipos de validação
export interface ValidationError {
  field: string
  message: string
}

export interface FormValidationResult {
  isValid: boolean
  errors: ValidationError[]
}

// Tipos de usuário
export interface UserProfile {
  id: string
  email: string
  profile: Profile | null
}

// Tipos de navegação
export interface RouteConfig {
  path: string
  element: React.ComponentType
  protected?: boolean
  roles?: string[]
}

// ===========================================
// SISTEMA DE ROLES E PERMISSÕES
// ===========================================

// Role/Papel do usuário
export interface Role {
  id: string
  name: string
  description?: string
  empresa_id: string
  is_system_role: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

// Permissão individual
export interface Permission {
  id: string
  name: string // ex: 'leads.create'
  description: string
  module: string // ex: 'leads', 'tasks', 'reports'
  action: string // ex: 'create', 'view', 'edit', 'delete'
  is_active: boolean
  created_at: string
}

// Relacionamento Role-Permission
export interface RolePermission {
  id: string
  role_id: string
  permission_id: string
  granted: boolean
  created_at: string
}

// Role com permissões populadas
export interface RoleWithPermissions extends Role {
  permissions: Permission[]
}

// Dados para criar um novo role
export interface CreateRoleData {
  name: string
  description?: string
  permission_ids: string[]
}

// Dados para atualizar um role
export interface UpdateRoleData {
  name?: string
  description?: string
  permission_ids?: string[]
  is_active?: boolean
}

// Dados para atualizar perfil do usuário
export interface UpdateProfileData {
  full_name?: string
  phone?: string
  email?: string
  birth_date?: string
  gender?: 'masculino' | 'feminino' | 'outro'
  greeting_message?: boolean
}

// Perfil com role e permissões
export interface ProfileWithRole extends Profile {
  role?: Role
  is_admin: boolean
  empresa_nome?: string // Nome da empresa
  empresa_nicho?: string // Nicho da empresa (ex: loja_veiculo)
  empresa_ativa?: boolean // Status ativo da empresa
  empresa_modulo_fi?: boolean // Módulo F&I ligado na empresa
}

// Módulos do sistema para agrupamento de permissões
export interface PermissionModule {
  name: string
  label: string
  permissions: Permission[]
}

// Matriz de permissões para interface
export interface PermissionMatrix {
  [roleName: string]: {
    [permissionName: string]: boolean
  }
}

// Estatísticas de roles
export interface RoleStats {
  total_roles: number
  total_permissions: number
  users_by_role: {
    [roleName: string]: number
  }
}

// Funil de Vendas (Kanban)
export type LeadCardVisibleField = 
  | 'company' 
  | 'value' 
  | 'phone' 
  | 'email' 
  | 'status' 
  | 'origin' 
  | 'created_at' 
  | 'tags' 
  | 'notes' 
  | 'last_contact_at'
  | 'pipeline_stage'
  | `custom_field_${string}` // Campos personalizados seguem o padrão custom_field_{id}

// Campos predefinidos disponíveis no formulário de mudança de estágio
export type StageChangeFormField = 'observations' | 'change_reason' | 'next_action' | 'expected_date'

export interface Pipeline {
  id: string
  name: string
  description?: string
  active: boolean
  display_order?: number
  card_visible_fields?: LeadCardVisibleField[] // Campos visíveis nos cards do kanban
  empresa_id?: string
  created_at: string
  responsavel_id?: string // Vendedor responsável (usado no roteamento)
  show_sold_leads?: boolean // Mostrar leads vendidos no kanban
  show_lost_leads?: boolean // Mostrar leads perdidos no kanban
  show_waiting_leads?: boolean // Mostrar leads aguardando veículo (procura ativa) no kanban
  require_stage_change_notes?: boolean // Exige formulário ao mudar de estágio
  stage_change_form_fields?: StageChangeFormField[] // Campos predefinidos no formulário
  
  // Relacionamento populado (opcional)
  responsavel?: Profile
}

export interface Stage {
  id: string
  pipeline_id: string
  name: string
  color: string
  position: number
  empresa_id?: string
  created_at: string
  is_inicial?: boolean // Define se é a etapa inicial da pipeline
}

export interface Lead {
  id: string
  pipeline_id: string
  stage_id: string
  responsible_uuid?: string
  /** Populado em listagens (ex.: getLeads) via join com profiles */
  responsible?: { full_name?: string } | null
  name: string
  company?: string
  value?: number
  phone?: string
  email?: string
  origin?: string
  status?: string
  last_contact_at?: string
  estimated_close_at?: string
  tags?: string[]
  notes?: string
  empresa_id?: string
  created_at: string
  // Campos de motivo de perda
  loss_reason_category?: string | null // Pode ser UUID (novo) ou valor antigo (ex: 'negociacao')
  loss_reason_notes?: string
  lost_at?: string
  // Campos de venda concluída
  sold_at?: string // Timestamp de quando foi marcado como vendido
  aguardando_veiculo?: boolean // Tem procura de veículo ativa (mantido pelo banco)
  sold_value?: number // Valor final da venda (pode ser diferente do value estimado)
  sale_notes?: string // Notas sobre a venda (forma de pagamento, condições, etc)
  current_stage_since?: string
  // Relacionamentos populados (opcionais)
  pipeline?: { name: string } | Pipeline
  stage?: { name: string; color?: string } | Stage
}

export interface LeadCustomField {
  id: string
  pipeline_id: string | null  // Permite campos globais (null) ou específicos do pipeline
  name: string
  type: 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'link' | 'vehicle' | 'product'
  options?: string[]
  required: boolean
  position: number
  empresa_id?: string
  created_at: string
}

export interface LossReason {
  id: string
  empresa_id: string
  name: string
  pipeline_id: string | null
  position: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface EmpresaOriginOption {
  id: string
  empresa_id: string
  name: string
  position: number
  created_at: string
}

export interface LeadCustomValue {
  id: string
  lead_id: string
  field_id: string
  value: string
}

// Anexos do Lead (arquivos armazenados no Supabase Storage)
export interface LeadAttachment {
  id: string
  lead_id: string
  empresa_id: string
  file_name: string
  file_path: string
  url: string
  mime_type: string
  file_size: number
  uploaded_by: string
  created_at: string
}

// ============================================
// CONTRATOS
// ============================================

// Documento do editor TipTap. Guardado como JSON (não HTML) porque é ele que
// alimenta a conversão para PDF no cliente.
export interface TipTapNode {
  type?: string
  text?: string
  attrs?: Record<string, any>
  marks?: { type: string; attrs?: Record<string, any> }[]
  content?: TipTapNode[]
}

export interface TipTapDoc {
  type: 'doc'
  content?: TipTapNode[]
}

// Margens em pontos (72pt = 1 polegada), na ordem do pdfmake.
export interface ContractPageSettings {
  marginTop?: number
  marginRight?: number
  marginBottom?: number
  marginLeft?: number
  fontSize?: number
  showPageNumbers?: boolean
}

export interface ContractTemplate {
  id: string
  empresa_id: string
  name: string
  description?: string | null
  body_json: TipTapDoc
  /** Cabeçalho é texto formatado, igual ao corpo. O rodapé é texto simples. */
  header_json?: TipTapDoc | null
  footer_text?: string | null
  page_settings: ContractPageSettings
  required_variables: string[]
  is_active: boolean
  created_by?: string | null
  created_at: string
  updated_at: string
}

export interface Contract {
  id: string
  empresa_id: string
  template_id: string | null
  lead_id: string
  attachment_id: string | null
  contract_number: number | null
  status: 'generated' | 'error'
  file_name: string | null
  file_path: string | null
  url: string | null
  variables_snapshot: Record<string, string>
  generated_by: string | null
  automation_id: string | null
  error_message: string | null
  created_at: string
}

// Variável disponível para uso no template. 'group' organiza o picker do editor.
export interface ContractVariable {
  key: string
  label: string
  group: 'Lead' | 'Venda' | 'Empresa' | 'Vendedor' | 'Contrato' | 'Campos personalizados'
  example: string
}

// Interações do Lead (anotações de contato registradas pelo vendedor).
// created_at é o momento da interação, carimbado pelo banco no lançamento.
// author_name é um texto fixo: a interação não referencia o usuário.
export interface LeadInteraction {
  id: string
  lead_id: string
  empresa_id: string
  description: string
  author_name: string | null
  created_at: string
  updated_at: string
}

// Atribuição de tráfego: anúncio Meta que originou o lead (tabela meta_ads).
// Populada pela integração externa; no CRM é apenas leitura.
// As chaves 'campaing-id' e ctwaClid preservam o nome original das colunas.
export interface MetaAd {
  id: string
  lead_id: string
  empresa_id: string
  source_id: string | null
  ctwaClid: string | null
  title_ads: string | null
  body_ads: string | null
  source_url: string | null
  source_type: string | null
  source_app: string | null
  message_whats: string | null
  thumbnail_url: string | null
  ads_convertido: boolean
  created_at: string
  // Hierarquia da Meta: campanha > conjunto de anúncios > anúncio.
  // O ID do anúncio é o source_id; o nome, name_ads.
  name_ads: string | null
  id_conjunto_anuncio: string | null
  name_conjunto_anuncio: string | null
  name_campaign: string | null
  // A integração ainda grava o ID da campanha em 'campaing-id' (nome legado,
  // com a grafia incorreta de origem); id_campaign existe mas chega vazia.
  'campaing-id': string | null
  id_campaign: string | null
}

// Histórico de alterações do Lead
export interface LeadHistoryEntry {
  id: string
  lead_id: string
  empresa_id: string
  pipeline_id: string | null
  stage_id: string | null
  previous_pipeline_id: string | null
  previous_stage_id: string | null
  changed_at: string
  changed_by: string | null
  change_type:
    | 'created'
    | 'pipeline_changed'
    | 'stage_changed'
    | 'both_changed'
    | 'marked_as_lost'
    | 'reactivated'
    | 'marked_as_sold'
    | 'sale_unmarked'
    | 'responsible_changed'
    | 'field_updated'
    | 'task_created'
    | 'task_completed'
    | 'task_cancelled'
    | 'task_rescheduled'
    | 'booking_created'
    | 'booking_cancelled'
    | 'booking_completed'
    | 'attachment_added'
    | 'attachment_removed'
    | 'custom_field_changed'
    | 'interaction_logged'
  notes: string | null
  metadata?: Record<string, unknown> | null
  created_at: string
  // Relacionamentos populados (opcionais)
  changed_by_user?: { full_name: string }
  pipeline?: { name: string }
  stage?: { name: string }
  previous_pipeline?: { name: string }
  previous_stage?: { name: string }
}

// Sistema de Tarefas e Atividades
export type TaskStatus = 'pendente' | 'em_andamento' | 'concluida' | 'cancelada' | 'atrasada'
export type TaskPriority = 'baixa' | 'media' | 'alta' | 'urgente'
export type TaskCommentType = 'comment' | 'status_change' | 'assignment_change' | 'due_date_change'
export type ReminderType = 'email' | 'push'

export interface TaskType {
  id: string
  name: string
  color: string
  icon: string
  empresa_id: string
  active: boolean
  sistema?: 'visita' | null // Tipo usado por regras do sistema, independente do nome
  created_at: string
}

export interface Task {
  id: string
  title: string
  description?: string
  empresa_id: string
  assigned_to?: string
  created_by: string
  lead_id?: string
  pipeline_id?: string
  task_type_id?: string
  status: TaskStatus
  priority: TaskPriority
  due_date?: string
  due_time?: string
  completed_at?: string
  started_at?: string
  tags?: string[]
  estimated_hours?: number
  actual_hours?: number
  visita_resultado?: 'veio' | 'nao_veio' | null
  created_at: string
  updated_at: string
  
  // Relacionamentos populados
  task_type?: TaskType
  assigned_user?: Profile
  created_user?: Profile
  lead?: Lead
  pipeline?: Pipeline
}

export interface TaskComment {
  id: string
  task_id: string
  user_id: string
  comment: string
  type: TaskCommentType
  metadata?: any
  created_at: string
  
  // Relacionamentos populados
  user?: Profile
}

export interface TaskReminder {
  id: string
  task_id: string
  user_id: string
  remind_at: string
  type: ReminderType
  sent: boolean
  sent_at?: string
  created_at: string
}

// Tipos para criação e atualização de tarefas
export interface CreateTaskData {
  title: string
  description?: string
  assigned_to?: string
  lead_id?: string
  pipeline_id?: string
  task_type_id?: string
  status?: TaskStatus
  priority?: TaskPriority
  due_date?: string
  due_time?: string
  tags?: string[]
  estimated_hours?: number
  completed_at?: string
  visita_resultado?: 'veio' | 'nao_veio'
}

export interface UpdateTaskData {
  title?: string
  description?: string
  assigned_to?: string
  lead_id?: string
  pipeline_id?: string
  task_type_id?: string
  status?: TaskStatus
  priority?: TaskPriority
  due_date?: string
  due_time?: string
  tags?: string[]
  estimated_hours?: number
  actual_hours?: number
  visita_resultado?: 'veio' | 'nao_veio' | null
}

export interface CreateTaskCommentData {
  comment: string
  type?: TaskCommentType
  metadata?: any
}

export interface CreateTaskReminderData {
  remind_at: string
  type?: ReminderType
}

// Estatísticas de tarefas
export interface TaskStats {
  total_tasks: number
  pending_tasks: number
  in_progress_tasks: number
  completed_tasks: number
  overdue_tasks: number
  today_tasks: number
  this_week_tasks: number
}

// Filtros de tarefas
export interface TaskFilters {
  status?: TaskStatus[]
  priority?: TaskPriority[]
  assigned_to?: string[]
  created_by?: string[]
  task_type_id?: string[]
  lead_id?: string[]
  pipeline_id?: string[]
  due_date_from?: string
  due_date_to?: string
  search?: string
  tags?: string[]
} 

// ========================================
// SISTEMA DE COMUNICAÇÃO E TEMPLATES
// ========================================

// Tipos básicos de comunicação
export type MessageType = 'email' | 'sms'
export type MessageStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed'
export type TemplateCategory = 'geral' | 'boas_vindas' | 'follow_up' | 'cobranca' | 'agradecimento' | 'promocional'
export type NotificationType = 'info' | 'warning' | 'error' | 'success'

// Configurações de comunicação por empresa
export interface CommunicationSettings {
  id: string
  empresa_id: string
  
  // Email
  email_enabled: boolean
  smtp_host?: string
  smtp_port?: number
  smtp_user?: string
  smtp_pass?: string
  email_from_name?: string
  email_from_address?: string
  
  // Configurações gerais
  auto_response_enabled: boolean
  business_hours_start: string
  business_hours_end: string
  
  created_at: string
  updated_at: string
}

export interface CreateCommunicationSettingsData {
  email_enabled?: boolean
  smtp_host?: string
  smtp_port?: number
  smtp_user?: string
  smtp_pass?: string
  email_from_name?: string
  email_from_address?: string
  auto_response_enabled?: boolean
  business_hours_start?: string
  business_hours_end?: string
}

export interface UpdateCommunicationSettingsData extends CreateCommunicationSettingsData {}

// Templates de mensagens
export interface MessageTemplate {
  id: string
  empresa_id: string
  name: string
  description?: string
  category: TemplateCategory
  subject?: string // Para emails
  content: string
  type: MessageType
  active: boolean
  is_default: boolean
  available_variables: string[]
  created_by: string
  created_at: string
  updated_at: string
  
  // Relacionamentos populados
  created_user?: Profile
}

export interface CreateMessageTemplateData {
  name: string
  description?: string
  category: TemplateCategory
  subject?: string
  content: string
  type?: MessageType
  active?: boolean
  is_default?: boolean
  available_variables?: string[]
}

export interface UpdateMessageTemplateData extends CreateMessageTemplateData {}

// Mensagens enviadas (histórico)
export interface SentMessage {
  id: string
  empresa_id: string
  template_id?: string
  lead_id: string
  task_id?: string
  sent_by: string
  type: MessageType
  recipient_phone?: string
  recipient_email?: string
  subject?: string
  content: string
  status: MessageStatus
  external_id?: string
  api_response?: any
  error_message?: string
  delivery_attempts: number
  sent_at: string
  delivered_at?: string
  read_at?: string
  is_automated: boolean
  automation_trigger?: string
  created_at: string
  
  // Relacionamentos populados
  template?: MessageTemplate
  lead?: Lead
  task?: Task
  sent_user?: Profile
}

export interface CreateSentMessageData {
  template_id?: string
  lead_id: string
  task_id?: string
  type: MessageType
  recipient_phone?: string
  recipient_email?: string
  subject?: string
  content: string
  is_automated?: boolean
  automation_trigger?: string
}

// Tipos para automações
export type AutomationTriggerType = 
  | 'lead_created' 
  | 'lead_stage_changed' 
  | 'lead_stagnant' 
  | 'task_created' 
  | 'task_overdue' 
  | 'task_completed'
  | 'manual'

export type AutomationActionType = 
  | 'send_message' 
  | 'send_whatsapp'
  | 'create_task' 
  | 'move_lead' 
  | 'send_notification'

/** Destinatário da ação send_whatsapp em automações */
export type WhatsAppAutomationRecipient = 'lead' | 'responsible' | 'task_assignee'

// Regras simples de automação por empresa
export interface AutomationRule {
  id: string
  empresa_id: string
  name: string
  description?: string
  active: boolean
  event_type: 'lead_stage_changed' | 'lead_created' | 'task_created' | 'task_moved' | 'task_due_date_reached' | 'lead_marked_sold' | 'lead_marked_lost' | 'lead_responsible_assigned' | 'conversation_created' | 'lead_idle_in_stage' | 'custom_field_date_reached' | 'booking_created' | 'lead_not_contacted'
  // condition e action serão configuráveis e validadas na aplicação
  condition: Record<string, any>
  action?: Record<string, any> // legado (ação única)
  actions?: Record<string, any>[] // novo formato (múltiplas ações)
  created_at: string
  updated_at: string
}

export interface CreateAutomationRuleData {
  name: string
  description?: string
  active?: boolean
  event_type: AutomationRule['event_type']
  condition?: Record<string, any>
  action?: Record<string, any> // legado
  actions?: Record<string, any>[] // novo formato
}

export interface UpdateAutomationRuleData extends Partial<CreateAutomationRuleData> {}

// Status de uma execução de ação de automação
export type AutomationRunStatus = 'success' | 'skipped' | 'error'

// Alvo da execução (entidade sobre a qual a ação atuou)
export type AutomationRunTargetType = 'lead' | 'task' | 'conversation' | 'booking'

/**
 * Janela em que uma automação de tempo (lead_idle_in_stage, lead_not_contacted) pode executar.
 * `days` segue Date.getDay() (0 = domingo); horários em HH:MM no `timezone`.
 */
export interface AutomationScheduleWindow {
  start: string
  end: string
  days: number[]
  timezone: string
}

/** Condições opcionais para automações com gatilho booking_created */
export interface BookingCreatedAutomationCondition {
  calendar_ids?: string[]
  booking_type_ids?: string[]
  assigned_to_ids?: string[]
  statuses?: ('pending' | 'confirmed')[]
}

/**
 * Condições opcionais para automações com gatilho lead_created.
 * Listas vazias/ausentes significam "qualquer valor".
 * Avaliadas server-side na Edge Function handle-lead-automation.
 */
export interface LeadCreatedAutomationCondition {
  pipeline_ids?: string[]
  stage_ids?: string[]
  responsible_uuids?: string[]
  statuses?: string[]
  origins?: string[]
  tags?: string[]
}

export type DuplicateLeadMatchField = 'phone' | 'email'
export type DuplicateLeadScope = 'empresa' | 'target_pipeline'

/** Configuração da ação create_lead em automações de agendamento */
export interface CreateLeadAutomationAction {
  type: 'create_lead'
  target_pipeline_id: string
  target_stage_id: string
  responsible_uuid?: string
  assign_to_booking_owner?: boolean
  origin?: string
  status?: string
  notes_template?: string
  prevent_duplicate?: boolean
  duplicate_match_fields?: DuplicateLeadMatchField[]
  duplicate_scope?: DuplicateLeadScope
}

// Log auditável de execução de automações (uma linha por ação executada)
export interface AutomationRunLog {
  id: string
  empresa_id: string
  rule_id: string
  rule_name?: string | null
  event_type?: string | null
  target_type?: AutomationRunTargetType | null
  target_id?: string | null
  target_label?: string | null
  action_type?: string | null
  status: AutomationRunStatus
  detail?: Record<string, any> | null
  error_message?: string | null
  created_at: string
}

export interface CommunicationAutomation {
  id: string
  empresa_id: string
  name: string
  description?: string
  active: boolean
  trigger_type: AutomationTriggerType
  trigger_config: Record<string, any>
  conditions: Record<string, any>
  action_type: AutomationActionType
  action_config: Record<string, any>
  template_id?: string
  delay_minutes: number
  business_hours_only: boolean
  total_executions: number
  successful_executions: number
  last_execution_at?: string
  created_by: string
  created_at: string
  updated_at: string
  
  // Relacionamentos populados
  template?: MessageTemplate
  created_user?: Profile
}

export interface CreateCommunicationAutomationData {
  name: string
  description?: string
  active?: boolean
  trigger_type: AutomationTriggerType
  trigger_config?: Record<string, any>
  conditions?: Record<string, any>
  action_type: AutomationActionType
  action_config: Record<string, any>
  template_id?: string
  delay_minutes?: number
  business_hours_only?: boolean
}

export interface UpdateCommunicationAutomationData extends CreateCommunicationAutomationData {}

// Notificações internas
export interface Notification {
  id: string
  empresa_id: string
  user_id: string
  title: string
  message: string
  type: NotificationType
  lead_id?: string
  task_id?: string
  read: boolean
  read_at?: string
  action_url?: string
  metadata: Record<string, any>
  created_at: string
  
  // Relacionamentos populados
  lead?: Lead
  task?: Task
}

export interface CreateNotificationData {
  user_id: string
  title: string
  message: string
  type?: NotificationType
  lead_id?: string
  task_id?: string
  action_url?: string
  metadata?: Record<string, any>
}

// Tipos para envio de mensagens via EvolutionAPI




// Variáveis disponíveis para templates
export interface TemplateVariable {
  key: string
  label: string
  description: string
  example: string
}

export const TEMPLATE_VARIABLES: TemplateVariable[] = [
  {
    key: 'nome',
    label: 'Nome do Lead',
    description: 'Nome completo do lead/cliente',
    example: 'João Silva'
  },
  {
    key: 'empresa',
    label: 'Empresa do Lead',
    description: 'Nome da empresa do lead',
    example: 'Empresa ABC Ltda'
  },
  {
    key: 'empresa_nome',
    label: 'Nome da Sua Empresa',
    description: 'Nome da empresa que está enviando a mensagem',
    example: 'Minha Empresa'
  },
  {
    key: 'telefone',
    label: 'Telefone do Lead',
    description: 'Número de telefone do lead',
    example: '(11) 99999-9999'
  },
  {
    key: 'email',
    label: 'Email do Lead',
    description: 'Endereço de email do lead',
    example: 'joao@email.com'
  },
  {
    key: 'valor',
    label: 'Valor do Lead',
    description: 'Valor estimado da oportunidade',
    example: 'R$ 5.000,00'
  },
  {
    key: 'pipeline',
    label: 'Nome do Pipeline',
    description: 'Nome do funil onde o lead está',
    example: 'Vendas B2B'
  },
  {
    key: 'stage',
    label: 'Etapa do Pipeline',
    description: 'Etapa atual do lead no funil',
    example: 'Negociação'
  },
  {
    key: 'responsavel',
    label: 'Responsável pelo Lead',
    description: 'Nome do usuário responsável',
    example: 'Maria Santos'
  }
]

// Filtros para mensagens e templates
export interface MessageFilters {
  type?: MessageType[]
  status?: MessageStatus[]
  template_id?: string[]
  lead_id?: string[]
  sent_by?: string[]
  date_from?: string
  date_to?: string
  search?: string
}

export interface TemplateFilters {
  category?: TemplateCategory[]
  type?: MessageType[]
  active?: boolean
  created_by?: string[]
  search?: string
}

// =====================================================
// CONFIGURAÇÕES DO CALENDÁRIO
// =====================================================

// Configurações de visualização do calendário
export interface CalendarViewConfig {
  view: 'month' | 'week' | 'day' | 'agenda'
  current_date: string
  timezone: string
}

// ===========================================
// TIPOS PARA CHAT/WHATSAPP
// =========================================== 

export interface WhatsAppInstance {
  id: string
  name: string
  display_name?: string | null
  phone_number: string
  status: 'connected' | 'disconnected' | 'connecting' | 'open' | 'close' | 'active' | 'error'
  qr_code?: string
  empresa_id: string
  created_at: string
  updated_at: string
  auto_create_leads?: boolean
  default_pipeline_id?: string | null
  default_stage_id?: string | null
  default_responsible_uuid?: string | null
  /** Token da instância no provedor (ex.: uazapi); usado em webhooks de ciclo de vida */
  token_instance?: string | null
  /**
   * Fonte da conexão. Quando ausente, assume-se 'uazapi' (legado).
   * Cloud API é mapeada de `waba_config` para apresentar-se como instância
   * selecionável no chat — o `id` aponta para `waba_config.id`.
   */
  source?: 'uazapi' | 'cloud_api'
}

export interface ChatMessage {
  id: string
  conversation_id: string // Mudança de lead_id para conversation_id
  instance_id: string
  /** `call` registra uma ligação e é gravado apenas pelo webhook, nunca enviado pelo CRM. */
  message_type: 'text' | 'image' | 'audio' | 'document' | 'video' | 'call'
  content: string
  media_url?: string
  direction: 'inbound' | 'outbound'
  status: 'sent' | 'delivered' | 'read' | 'failed'
  timestamp: string
  created_at: string
  /** Preenchido pelo webhook apenas em mensagens `call`; registros antigos podem vir sem. */
  metadata?: CallMessageMetadata | null
}

export type CallResult = 'atendida' | 'nao_atendida' | 'perdida' | 'recusada'

export interface CallMessageMetadata {
  resultado?: CallResult
  is_video?: boolean
  duracao_seg?: number
  motivo?: string
  iniciada_em?: string
  atendida_em?: string
  encerrada_em?: string
  rejeitada_em?: string
}

export interface ChatConversation {
  id: string
  lead_id?: string // Opcional agora
  lead_name: string
  lead_company?: string
  lead_phone: string
  lead_pipeline_id?: string // ID da pipeline do lead, se existir
  lead_tags?: string[] // Tags do lead
  instance_id: string
  nome_instancia?: string // Nome da instância WhatsApp
  last_message?: string
  last_message_time?: string
  /** outbound = última msg do cliente; inbound = atendente respondeu */
  last_message_direction?: 'inbound' | 'outbound' | null
  unread_count: number
  status: 'active' | 'archived'
  created_at: string
  updated_at: string
  Nome_Whatsapp?: string // Nome do WhatsApp
}

export interface ConnectInstanceData {
  name: string
  phone_number: string
  default_responsible_uuid?: string
}

export interface UnifiedChatMessage extends ChatMessage {
  instance_name: string
}

export interface SendMessageData {
  conversation_id: string // Mudança de lead_id para conversation_id
  instance_id: string
  message_type: 'text' | 'image' | 'audio' | 'document' | 'video'
  content: string
  media_url?: string
}

export interface ChatFilters {
  search?: string
  status?: 'active' | 'archived'
  instance_id?: string
  lead_id?: string
  assigned_user_id?: string
  unassigned_only?: boolean
}

// ===========================================
// TIPOS PARA WHATSAPP CLOUD API (Meta Embedded Signup)
// ===========================================

export type WabaConnectionStatus = 'active' | 'disconnected' | 'error'

export interface WabaConnection {
  id: string
  empresa_id: string
  waba_id: string
  phone_number_id: string
  display_phone_number: string | null
  verified_name: string | null
  status: WabaConnectionStatus
  connected_at: string
  updated_at: string
}

/**
 * Payload enviado pelo frontend para o webhook do n8n.
 * `code` é opcional porque o flow hosted da Meta pode retornar apenas
 * `phone_number_id`/`waba_id` (depende da configuração do config_id).
 * `empresa_id`/`user_id` são enviados pelo frontend para o n8n saber
 * em qual empresa persistir (sem JWT em transit por enquanto).
 */
export interface ConnectWabaPayload {
  waba_id: string
  phone_number_id: string
  code?: string
  empresa_id: string
  user_id: string
}

export interface ConnectWabaResponse {
  status: 'connected' | 'error'
  phone_number_id: string
  waba_id?: string
  display_phone_number?: string | null
  verified_name?: string | null
  message?: string
}

/** Item exibido na lista unificada da aba "Números WhatsApp". */
export type WhatsAppNumberSource = 'uazapi' | 'cloud_api'

export interface UnifiedWhatsAppNumber {
  source: WhatsAppNumberSource
  id: string
  display_name: string
  phone_number: string
  status: 'connected' | 'disconnected' | 'connecting' | 'open' | 'close' | 'active' | 'error'
  empresa_id: string
  created_at: string
  /** Campos específicos uazapi (presentes quando source === 'uazapi') */
  uazapi?: WhatsAppInstance
  /** Campos específicos cloud_api (presentes quando source === 'cloud_api') */
  cloud?: WabaConnection
}

// ===========================================
// TIPOS PARA CONTROLE DE PERMISSÕES DE PIPELINE
// ===========================================

export interface UserPipelinePermission {
  id: string
  user_id: string
  pipeline_id: string
  empresa_id: string
  granted: boolean
  created_at: string
  updated_at: string
}

export interface PipelinePermissionData {
  user_id: string
  pipeline_id: string
  granted: boolean
}

export interface UserStagePermission {
  id: string
  user_id: string
  pipeline_id: string
  stage_id: string
  empresa_id: string
  granted: boolean
  granted_by?: string
  created_at: string
}

// ===========================================
// TIPOS PARA API RESPONSES
// ===========================================

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface ConnectInstanceResponse {
  instance_id: string
  qr_code: string
  status: 'pending' | 'connected' | 'failed'
  pairing_code?: string
}

export interface SendMessageResponse {
  message_id: string
  status: 'sent' | 'failed'
  error?: string
}

// ===========================================
// SISTEMA DE ANALYTICS E RELATÓRIOS
// ===========================================

// Tipos de métricas disponíveis
export type MetricType = 
  | 'leads_by_pipeline'
  | 'leads_by_stage'
  | 'leads_by_origin'
  | 'average_response_time'
  | 'first_response_time'
  | 'conversion_rate_by_stage'
  | 'average_lead_value'
  | 'leads_over_time'
  | 'total_leads'
  | 'total_value'

// Tipos de visualização
export type VisualizationType = 
  | 'kpi_card'
  | 'bar_chart'
  | 'pie_chart'
  | 'line_chart'
  | 'data_table'
  | 'funnel_chart'
  | 'comparison_card'

// Intervalo para séries temporais
export type TimeInterval = 'day' | 'week' | 'month' | 'quarter' | 'year'

// Período de análise
export interface AnalyticsPeriod {
  start: string // ISO date
  end: string   // ISO date
}

// Filtros de analytics para leads/pipeline
export interface LeadAnalyticsFilters {
  period: AnalyticsPeriod
  pipelines?: string[]
  stages?: string[]
  origins?: string[]
  status?: string[]
  comparePeriod?: AnalyticsPeriod // Para comparação entre períodos
}

// Filtros de analytics para chat
export interface ChatAnalyticsFilters {
  period: AnalyticsPeriod
  instances?: string[]
  comparePeriod?: AnalyticsPeriod // Para comparação entre períodos
  timeRange?: {
    start: string // formato HH:mm
    end: string // formato HH:mm
  }
  filterBy?: 'messages' | 'lead_transfer' // Critério de filtro: mensagens ou transferência do lead
  inactiveHours?: number // Janela em horas que define uma conversa como parada (padrão 24)
  // Origens do lead (valores brutos de leads.origin). O seletor agrupa grafias
  // equivalentes, mas envia todas as variantes para que a comparação no banco
  // continue sendo igualdade simples.
  origins?: string[]
}

// Estágio do atendimento de uma conversa de chat
// Convenção do banco: direction 'inbound' = loja, 'outbound' = cliente
export type ChatEngagementCategory =
  | 'nao_respondido'       // A loja nunca enviou mensagem
  | 'aguardando_loja'      // Houve troca, o cliente falou por último e passou da janela
  | 'cliente_parou'        // Houve troca, a loja falou por último e passou da janela
  | 'sem_resposta_cliente' // O cliente nunca enviou mensagem
  | 'em_conversa'          // Houve troca dos dois lados e há atividade dentro da janela

export interface ChatEngagementSummary {
  category: ChatEngagementCategory
  conversations: number
  stale_conversations: number // Quantas já passaram da janela de inatividade
  percentage: number
  avg_idle_hours: number
  // Conversas sem lead vinculado descartadas pelo filtro de origem. Vem repetido
  // em todas as linhas porque é um total do período, não da categoria.
  excluded_no_lead: number
}

export interface ChatEngagementConversation {
  conversation_id: string
  lead_id: string | null
  lead_name: string | null
  contact_name: string | null
  phone: string | null
  instance_name: string | null
  responsible_name: string | null
  msgs_loja: number
  msgs_cliente: number
  last_message_at: string
  idle_hours: number
  total_count: number
}

export type * from './metaAdsAnalytics'

// Filtros de analytics para tarefas
export interface TaskAnalyticsFilters {
  period: AnalyticsPeriod
  status?: TaskStatus[]
  priority?: TaskPriority[]
  assigned_to?: string[] // IDs dos usuários atribuídos
  pipeline_id?: string[] // Pipelines associados
  lead_id?: string[] // Leads associados
  task_type_id?: string[] // Tipos de tarefa
  comparePeriod?: AnalyticsPeriod // Para comparação entre períodos
}

// Filtros de analytics para vendas
export interface SalesAnalyticsFilters {
  period: AnalyticsPeriod
  pipelines?: string[]
  origins?: string[]
  responsibles?: string[] // IDs dos vendedores/responsáveis
  comparePeriod?: AnalyticsPeriod // Para comparação entre períodos
}

// Filtros de analytics para estoque (produtos/serviços)
export interface StockAnalyticsFilters {
  period: AnalyticsPeriod
  categoria_ids?: string[]
  marcas?: string[]
  tipos?: ('produto' | 'servico')[]
  comparePeriod?: AnalyticsPeriod
}

// Funil de conversão por pipeline (novo)
export interface PipelineFunnelStageData {
  stage_id: string
  stage_name: string
  position: number
  total_leads: number
  conversion_rate_from_start: number // % do total inicial
  conversion_rate_from_previous: number // % da etapa anterior
  pipeline_id: string
  pipeline_name: string
}

export interface PipelineFunnelData {
  pipeline_id: string
  pipeline_name: string
  stages: PipelineFunnelStageData[]
  total_entrada: number
  total_vendas: number
  total_perdas: number
  taxa_conversao_final: number
}

// Filtros de analytics (compatibilidade com código legado)
export interface AnalyticsFilters {
  period: AnalyticsPeriod
  pipelines?: string[]
  stages?: string[]
  origins?: string[]
  responsibles?: string[]
  instances?: string[]
  status?: string[]
  comparePeriod?: AnalyticsPeriod // Para comparação entre períodos
}

// Configuração de uma métrica
export interface MetricConfig {
  id: string
  type: MetricType
  visualization: VisualizationType
  filters?: Partial<AnalyticsFilters>
  label?: string
  description?: string
}

// Configuração de relatório
export interface ReportConfig {
  filters: AnalyticsFilters
  metrics: MetricConfig[]
  layout?: 'grid' | 'list' | 'dashboard'
}

// Relatório salvo
export interface SavedReport {
  id: string
  empresa_id: string
  created_by: string
  name: string
  description?: string
  config: ReportConfig
  is_favorite: boolean
  is_shared: boolean
  created_at: string
  updated_at: string
  last_viewed_at?: string
  
  // Relacionamentos populados
  created_user?: Profile
}

// Dados para criar relatório
export interface CreateSavedReportData {
  name: string
  description?: string
  config: ReportConfig
  is_favorite?: boolean
  is_shared?: boolean
}

// Dados para atualizar relatório
export interface UpdateSavedReportData {
  name?: string
  description?: string
  config?: ReportConfig
  is_favorite?: boolean
  is_shared?: boolean
}

// Permissão de analytics
export interface AnalyticsPermission {
  id: string
  empresa_id: string
  user_id: string
  granted: boolean
  granted_by?: string
  created_at: string
  updated_at: string
  
  // Relacionamentos populados
  user?: Profile
  granted_by_user?: Profile
}

// Dados para conceder/revogar permissão
export interface AnalyticsPermissionData {
  user_id: string
  granted: boolean
}

// Resultado de métrica genérico
export interface MetricResult {
  metric_type: MetricType
  value: any // Pode ser number, array, object dependendo da métrica
  formatted_value?: string
  unit?: string
  change?: number // % de mudança vs período anterior
  trend?: 'up' | 'down' | 'stable'
}

// Resultado para "Leads por Pipeline"
export interface LeadsByPipelineResult {
  pipeline_id: string
  pipeline_name: string
  count: number
  percentage: number
  total_value: number
}

// Resultado para "Leads por Estágio"
export interface LeadsByStageResult {
  stage_id: string
  stage_name: string
  stage_position: number
  pipeline_id: string
  pipeline_name: string
  count: number
  percentage: number
  total_value: number
  average_value: number
}

// Resultado agregado de entradas em pipeline/estágio no período (histórico)
export interface PipelinePeriodEntriesResult {
  byPipeline: LeadsByPipelineResult[]
  byStage: LeadsByStageResult[]
}

// Resultado para "Leads por Origem"
export interface LeadsByOriginResult {
  origin: string
  count: number
  percentage: number
  total_value: number
  average_value: number
  conversion_rate?: number
  investment?: number
  cost_per_lead?: number
  cost_per_sale?: number
  cost_per_loss?: number
  roi?: number
  conversion_value?: number
}

// Investimento por Origem
export interface OriginInvestment {
  id: string
  empresa_id: string
  origin: string
  start_date: string
  end_date: string
  value: number
  notes?: string
  created_by: string
  created_at: string
  updated_at: string
}

export interface CreateOriginInvestmentData {
  origin: string
  start_date: string
  end_date: string
  value: number
  notes?: string
}

export interface UpdateOriginInvestmentData {
  origin?: string
  start_date?: string
  end_date?: string
  value?: number
  notes?: string
}

// Resultado para "Taxa de Conversão"
export interface ConversionRateResult {
  stage_from_id: string
  stage_from_name: string
  stage_to_id: string
  stage_to_name: string
  total_leads: number
  converted_leads: number
  conversion_rate: number
  average_time_days: number
}

// Resultado para "Tempo Médio"
export interface AverageTimeResult {
  instance_id?: string
  instance_name?: string
  average_seconds: number
  average_formatted: string // "2h 30min"
  median_seconds?: number
  total_conversations: number
}

// Resultado para série temporal
export interface TimeSeriesPoint {
  date: string // ISO date
  value: number
  label?: string
  metadata?: Record<string, any>
}

// Resultado de funil
export interface FunnelStageData {
  stage_id: string
  stage_name: string
  stage_position: number
  count: number
  percentage: number
  drop_off_rate?: number
  avg_time_minutes?: number
  avg_time_formatted?: string
}

// Estatísticas gerais de analytics
export interface AnalyticsStats {
  total_leads: number
  total_value: number
  average_value: number
  active_pipelines: number
  active_users: number
  total_sales: number // Quantidade de vendas confirmadas
  sales_value: number // Valor total das vendas confirmadas
  total_lost: number // Quantidade de leads perdidos
  period: AnalyticsPeriod
}

// Taxa de conversão detalhada entre estágios
export interface DetailedConversionRate {
  stage_from_id: string
  stage_from_name: string
  stage_to_id: string
  stage_to_name: string
  pipeline_id: string
  pipeline_name: string
  total_leads_entered: number // Total que entrou no estágio origem
  converted_to_next: number // Quantos foram para o próximo estágio
  conversion_rate: number // % de conversão
  lost_leads: number // Quantos foram perdidos
  loss_rate: number // % de perda
  avg_time_to_convert_minutes: number // Tempo médio para converter
  avg_time_to_convert_formatted: string // Tempo formatado
}

// Tempo médio em cada estágio do funil
export interface StageTimeMetrics {
  stage_id: string
  stage_name: string
  stage_position: number
  pipeline_id: string
  pipeline_name: string
  total_leads: number // Total de leads que passaram por este estágio
  avg_time_minutes: number // Tempo médio no estágio (em minutos)
  avg_time_formatted: string // Tempo formatado (Ex: "2d 5h 30min")
  median_time_minutes: number // Mediana para lidar com outliers
  min_time_minutes: number // Tempo mínimo
  max_time_minutes: number // Tempo máximo
  leads_stuck: number // Leads que ficaram mais de X dias (estagnados)
}

// ===========================================
// SISTEMA DE ROTEAMENTO DE LEADS
// ===========================================

// Estado da fila de distribuição por empresa
export interface LeadDistributionState {
  empresa_id: string
  ultimo_vendedor_id: string | null
  updated_at: string
  created_at: string
  
  // Relacionamento populado (opcional)
  ultimo_vendedor?: Profile
}

// Log de distribuição de leads
export interface LeadAssignmentLog {
  id: string
  empresa_id: string
  lead_id: string
  vendedor_id: string
  pipeline_id: string | null
  stage_id: string | null
  origem: string | null
  created_at: string
  
  // Relacionamentos populados (opcionais)
  lead?: Lead
  vendedor?: Profile
  pipeline?: Pipeline
  stage?: Stage
}

// Configuração de rotação de um vendedor
export interface VendorRotationConfig {
  uuid: string
  full_name: string
  email: string
  participa_rotacao: boolean
  ordem_rotacao: number | null
  peso_rotacao: number
  is_admin: boolean
  pipeline_rotacao_id?: string | null // Pipeline específica para roteamento
  
  // Pipeline associada (se houver) - pipeline de roteamento ou fallback para responsavel_id
  pipeline?: {
    id: string
    name: string
  }
  
  // Pipelines disponíveis para este vendedor (baseado em permissões)
  available_pipelines?: Array<{
    id: string
    name: string
  }>
}

// Resultado da função assign_lead
export interface AssignLeadResult {
  vendedor_id: string
  pipeline_id: string
  stage_id: string
}

// Dados para atualizar configuração de rotação de um vendedor
export interface UpdateVendorRotationData {
  participa_rotacao?: boolean
  ordem_rotacao?: number | null
  peso_rotacao?: number
  pipeline_rotacao_id?: string | null // Pipeline específica para roteamento
}

// Estado da fila com informações completas
export interface QueueState {
  ultimo_vendedor: {
    id: string
    name: string
  } | null
  proximo_vendedor: {
    id: string
    name: string
  } | null
  updated_at: string | null
  total_vendedores_ativos: number
}

// Dados para simulação de roteamento
export interface SimulateRoutingResult {
  vendedor: {
    id: string
    name: string
  }
  pipeline: {
    id: string
    name: string
  }
  stage: {
    id: string
    name: string
  }
  posicao_na_fila: number
  total_vendedores: number
}

// Estatísticas de roteamento
export interface RoutingStats {
  total_distribuicoes: number
  distribuicoes_hoje: number
  distribuicoes_semana: number
  distribuicoes_mes: number
  por_vendedor: {
    vendedor_id: string
    vendedor_name: string
    total: number
    hoje: number
    semana: number
    mes: number
  }[]
  por_origem: {
    origem: string
    total: number
    porcentagem: number
  }[]
}

// Filtros para log de distribuição
export interface RoutingLogFilters {
  vendedor_id?: string[]
  pipeline_id?: string[]
  origem?: string[]
  date_from?: string
  date_to?: string
  limit?: number
  offset?: number
}

// ===========================================
// CAMPANHAS DE WHATSAPP
// ===========================================

// Status possíveis de uma campanha
export type WhatsAppCampaignStatus = 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'failed'

// Tipo de mensagem da campanha
export type WhatsAppCampaignMessageType = 'text' | 'image' | 'video' | 'audio'

// Modo de seleção de leads para campanha
export type CampaignSelectionMode = 'stage' | 'tags' | 'origin'

// Tipo de evento do log
export type WhatsAppCampaignLogEventType = 'started' | 'paused' | 'resumed' | 'completed' | 'failed' | 'recipient_sent' | 'recipient_failed' | 'n8n_triggered' | 'n8n_trigger_failed'

// Campanha de WhatsApp
export interface WhatsAppCampaign {
  id: string
  empresa_id: string
  
  // Informações básicas
  name: string
  description?: string
  
  // Instância WhatsApp
  instance_id: string // Instância que enviará as mensagens
  
  // Responsável
  responsible_uuid?: string // Quem é responsável pela campanha
  lead_responsible_uuid?: string | null // Filtra leads por responsável (null = todos)
  
  // Configuração da mensagem
  message_type: WhatsAppCampaignMessageType
  message_text?: string // Texto da mensagem ou legenda da mídia
  media_url?: string // URL da mídia (image, video, audio)
  media_filename?: string
  media_size_bytes?: number
  
  // Modo de seleção de leads
  selection_mode?: CampaignSelectionMode // 'stage' (padrão), 'tags' ou 'origin'
  selected_tags?: string[] // Tags selecionadas (quando selection_mode = 'tags')
  selected_origins?: string[] // Origens selecionadas (quando selection_mode = 'origin')
  selected_lead_ids?: string[] // IDs dos leads selecionados (modos 'tags' e 'origin')
  
  // Lógica de movimentação de leads
  pipeline_id: string // Pipeline onde buscar leads (ou destino quando mode = 'tags'/'origin')
  from_stage_id?: string // Stage de origem (de onde os leads saem) - opcional quando mode != 'stage'
  to_stage_id?: string // Stage de destino (para onde vão após envio) - opcional se "manter na atual"
  
  // Status e execução
  status: WhatsAppCampaignStatus
  scheduled_at?: string
  started_at?: string
  completed_at?: string
  
  // Estatísticas
  total_recipients: number
  messages_sent: number
  messages_failed: number
  
  // Controle de envio
  messages_per_batch: number // Quantidade limite por disparo
  interval_min_minutes: number // Intervalo mínimo em minutos
  interval_max_minutes: number // Intervalo máximo em minutos
  
  // Auditoria
  created_by?: string
  created_at: string
  updated_at: string
  
  // Relacionamentos populados (opcional)
  created_user?: Profile
  responsible_user?: Profile // Usuário responsável
  pipeline?: Pipeline
  from_stage?: Stage
  to_stage?: Stage
}

// Dados para criar campanha
export interface CreateWhatsAppCampaignData {
  name: string
  description?: string
  instance_id: string
  responsible_uuid?: string
  lead_responsible_uuid?: string | null // null = todos os vendedores
  message_type: WhatsAppCampaignMessageType
  message_text?: string
  media_url?: string
  media_filename?: string
  media_size_bytes?: number
  selection_mode?: CampaignSelectionMode // 'stage' (padrão), 'tags' ou 'origin'
  selected_tags?: string[] // Tags selecionadas (quando selection_mode = 'tags')
  selected_origins?: string[] // Origens selecionadas (quando selection_mode = 'origin')
  selected_lead_ids?: string[] // IDs dos leads selecionados (modos 'tags' e 'origin')
  pipeline_id?: string | null // Obrigatório no modo 'stage'; filtro opcional nos demais
  from_stage_id?: string | null // Obrigatório no modo 'stage'; filtro opcional nos demais
  to_stage_id?: string // Opcional se "manter na atual"
  scheduled_at?: string
  messages_per_batch?: number
  interval_min_minutes?: number
  interval_max_minutes?: number
}

// Dados para atualizar campanha
export interface UpdateWhatsAppCampaignData {
  name?: string
  description?: string
  instance_id?: string
  responsible_uuid?: string
  lead_responsible_uuid?: string | null // null = todos os vendedores
  message_type?: WhatsAppCampaignMessageType
  message_text?: string
  media_url?: string
  media_filename?: string
  media_size_bytes?: number
  selection_mode?: CampaignSelectionMode
  selected_tags?: string[]
  selected_origins?: string[]
  selected_lead_ids?: string[] // IDs dos leads selecionados (modos 'tags' e 'origin')
  pipeline_id?: string | null // null limpa o filtro de pipeline
  from_stage_id?: string | null // null limpa o filtro de stage de origem
  to_stage_id?: string
  status?: WhatsAppCampaignStatus
  scheduled_at?: string
  started_at?: string
  completed_at?: string
  messages_per_batch?: number
  interval_min_minutes?: number
  interval_max_minutes?: number
  messages_sent?: number
  messages_failed?: number
  total_recipients?: number
}

// Log de campanha
export interface WhatsAppCampaignLog {
  id: string
  campaign_id: string
  empresa_id: string
  event_type: WhatsAppCampaignLogEventType
  message?: string
  metadata?: Record<string, any>
  recipient_id?: string
  lead_id?: string
  created_at: string
  
  // Relacionamentos populados (opcional)
  lead?: Lead
}

// Dados para criar log
export interface CreateWhatsAppCampaignLogData {
  campaign_id: string
  event_type: WhatsAppCampaignLogEventType
  message?: string
  metadata?: Record<string, any>
  recipient_id?: string
  lead_id?: string
}

// Estatísticas da campanha (resumo)
export interface WhatsAppCampaignStats {
  total_campaigns: number
  active_campaigns: number
  completed_campaigns: number
  total_messages_sent: number
  total_messages_failed: number
  success_rate: number
}

// ===========================================
// SISTEMA DE ESTOQUE DE VEÍCULOS
// ===========================================

export type VehicleStatus = 'disponivel' | 'vendido'

// Veículo
export interface Vehicle {
  id: string
  external_id?: number
  empresa_id: string
  titulo_veiculo?: string
  modelo_veiculo?: string
  marca_veiculo?: string
  ano_veiculo?: number // Ano do modelo
  ano_fabric_veiculo?: number // Ano de fabricação
  color_veiculo?: string
  combustivel_veiculo?: string
  cambio_veiculo?: string
  quilometragem_veiculo?: number
  plate_veiculo?: string
  price_veiculo?: number
  promotion_price?: number
  accessories_veiculo?: string
  status_veiculo?: VehicleStatus
  display_order: number
  created_at: string
  updated_at: string
  
  // Relacionamentos populados (opcional)
  images?: VehicleImage[]
}

// Procura de veículo: o que o cliente do lead está esperando chegar no estoque
export type ProcuraStatus = 'ativa' | 'atendida' | 'cancelada'
export type ProcuraCambio = 'automatico' | 'manual'
export type ProcuraCombustivel = 'flex' | 'diesel' | 'eletrico'
export type ProcuraMatchStatus = 'novo' | 'oferecido' | 'descartado'

export interface LeadProcura {
  id: string
  empresa_id: string
  lead_id: string
  created_by?: string | null
  marca: string
  modelo?: string | null
  ano_min?: number | null
  ano_max?: number | null
  preco_max?: number | null
  km_max?: number | null
  cambio?: ProcuraCambio | null
  combustivel?: ProcuraCombustivel | null
  observacao?: string | null
  status: ProcuraStatus
  expira_em: string
  created_at: string
  updated_at: string
}

export type LeadProcuraInput = Pick<
  LeadProcura,
  'marca' | 'modelo' | 'ano_min' | 'ano_max' | 'preco_max' | 'km_max' | 'cambio' | 'combustivel' | 'observacao' | 'expira_em'
>

export interface LeadProcuraMatch {
  id: string
  procura_id: string
  lead_id: string
  vehicle_external_id: number
  vehicle_id?: string | null
  origem: 'entrada_estoque' | 'estoque_existente'
  status: ProcuraMatchStatus
  created_at: string
  // Veículo atual com esse external_id (o sync recria os registros); null se saiu do estoque
  vehicle?: Vehicle | null
}

// Imagem do veículo
export interface VehicleImage {
  id: string
  vehicle_id: string
  empresa_id: string
  url: string
  position: number
  created_at: string
}

// Dados para criar veículo
export interface CreateVehicleData {
  external_id?: number
  titulo_veiculo?: string
  modelo_veiculo?: string
  marca_veiculo?: string
  ano_veiculo?: number
  ano_fabric_veiculo?: number
  color_veiculo?: string
  combustivel_veiculo?: string
  cambio_veiculo?: string
  quilometragem_veiculo?: number
  plate_veiculo?: string
  price_veiculo?: number
  promotion_price?: number
  accessories_veiculo?: string
  status_veiculo?: VehicleStatus
}

// Dados para atualizar veículo
export interface UpdateVehicleData {
  external_id?: number
  titulo_veiculo?: string
  modelo_veiculo?: string
  marca_veiculo?: string
  ano_veiculo?: number
  ano_fabric_veiculo?: number
  color_veiculo?: string
  combustivel_veiculo?: string
  cambio_veiculo?: string
  quilometragem_veiculo?: number
  plate_veiculo?: string
  price_veiculo?: number
  promotion_price?: number
  accessories_veiculo?: string
  status_veiculo?: VehicleStatus
}

// Dados para criar imagem de veículo
export interface CreateVehicleImageData {
  vehicle_id: string
  url: string
  position: number
}

// Filtros de busca de veículos
export interface VehicleFilters {
  search?: string // Busca por título, marca, modelo
  marca?: string[]
  combustivel?: string[]
  cambio?: string[]
  ano_min?: number
  ano_max?: number
  price_min?: number
  price_max?: number
  quilometragem_max?: number
  only_promotion?: boolean
  status_veiculo?: VehicleStatus | 'todos'
  sort_by?: 'custom' | 'price_asc' | 'price_desc' | 'year_desc' | 'year_asc' | 'created_desc' | 'created_asc'
}

// Estatísticas de veículos
export interface VehicleStats {
  total_vehicles: number
  total_value: number
  average_price: number
  vehicles_on_promotion: number
  vehicles_sold: number
  vehicles_by_brand: {
    brand: string
    count: number
    total_value: number
  }[]
  vehicles_by_year: {
    year: number
    count: number
  }[]
}

// Dados para importação de veículos (CSV)
export interface VehicleImportData {
  titulo_veiculo?: string
  marca_veiculo?: string
  modelo_veiculo?: string
  ano_veiculo?: number
  ano_fabric_veiculo?: number
  color_veiculo?: string
  combustivel_veiculo?: string
  cambio_veiculo?: string
  quilometragem_veiculo?: number
  plate_veiculo?: string
  price_veiculo?: number
  promotion_price?: number
  accessories_veiculo?: string
  image_urls?: string[] // URLs separadas por vírgula
}

// Resultado da importação
export interface VehicleImportResult {
  success: number
  failed: number
  errors: {
    row: number
    message: string
  }[]
}

// =====================================================
// SISTEMA DE AGENDAS PERSONALIZADAS (BOOKING)
// =====================================================

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'
export type CalendarOwnerRole = 'admin' | 'member'
export type BookingRecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly'
export type BookingRecurrenceEndType = 'never' | 'until'
export type BookingRecurrenceMonthlyMode = 'day_of_month' | 'day_of_week'
export type BookingUpdateScope = 'single' | 'future' | 'all'

export interface BookingRecurrenceConfig {
  type: Exclude<BookingRecurrenceType, 'none'>
  interval: number
  weekdays?: number[]
  end_type: BookingRecurrenceEndType
  until?: string
  count?: number
  monthly_mode?: BookingRecurrenceMonthlyMode
}

// Agenda personalizada
export interface BookingCalendar {
  id: string
  empresa_id: string
  name: string
  description?: string
  color: string
  timezone: string
  is_active: boolean
  created_by: string
  created_at: string
  updated_at: string
  // Configurações de link público (opcionais até rodar migration)
  public_slug?: string
  is_public?: boolean
  create_lead_on_booking?: boolean
  default_pipeline_id?: string
  default_stage_id?: string
  min_advance_hours?: number
  max_advance_days?: number
  max_bookings_per_slot?: number
  cover_image_url?: string
  // Populados
  owners?: BookingCalendarOwner[]
  availability?: BookingAvailability[]
  booking_types?: BookingType[]
}

// Dono/responsável da agenda
export interface BookingCalendarOwner {
  id: string
  calendar_id: string
  user_id: string
  role: CalendarOwnerRole
  can_receive_bookings: boolean
  booking_weight: number
  created_at: string
  // Populado
  user?: Profile
}

// Horário de disponibilidade
export interface BookingAvailability {
  id: string
  calendar_id: string
  day_of_week: number // 0=domingo, 6=sábado
  start_time: string // HH:mm
  end_time: string // HH:mm
  is_active: boolean
  created_at?: string
}

// Tipo de atendimento
export interface BookingType {
  id: string
  calendar_id: string
  name: string
  description?: string
  duration_minutes: number
  buffer_before_minutes: number
  buffer_after_minutes: number
  color: string
  price?: number
  max_per_day?: number
  min_advance_hours: number
  is_active: boolean
  position: number
  created_at?: string
  image_url?: string
}

// Bloqueio de horário
export interface BookingBlock {
  id: string
  calendar_id: string
  start_datetime: string
  end_datetime: string
  reason?: string
  created_by: string
  created_at?: string
}

// Agendamento
export interface Booking {
  id: string
  empresa_id: string
  calendar_id: string
  booking_type_id: string
  assigned_to: string
  lead_id?: string
  client_name?: string
  client_phone?: string
  client_email?: string
  start_datetime: string
  end_datetime: string
  status: BookingStatus
  notes?: string
  event_id?: string
  series_id?: string | null
  is_recurring?: boolean
  recurrence_type?: Exclude<BookingRecurrenceType, 'none'> | null
  recurrence_interval?: number | null
  recurrence_weekdays?: number[] | null
  recurrence_monthly_mode?: BookingRecurrenceMonthlyMode | null
  recurrence_until?: string | null
  recurrence_count?: number | null
  series_original_start?: string | null
  created_by: string
  created_at: string
  updated_at?: string
  // Populados
  calendar?: BookingCalendar
  booking_type?: BookingType
  assigned_user?: Profile
  lead?: Lead
  event?: Event
}

// =====================================================
// BOOKING - Interfaces de criação/atualização
// =====================================================

export interface CreateBookingCalendarData {
  name: string
  description?: string
  color?: string
  timezone?: string
  owners?: { user_id: string; role?: CalendarOwnerRole; can_receive_bookings?: boolean; booking_weight?: number }[]
  availability?: Omit<BookingAvailability, 'id' | 'calendar_id' | 'created_at'>[]
  // Configurações de link público
  public_slug?: string
  is_public?: boolean
  create_lead_on_booking?: boolean
  default_pipeline_id?: string
  default_stage_id?: string
  min_advance_hours?: number
  max_advance_days?: number
  max_bookings_per_slot?: number
}

export interface UpdateBookingCalendarData {
  name?: string
  description?: string
  color?: string
  timezone?: string
  is_active?: boolean
  // Configurações de link público
  public_slug?: string
  is_public?: boolean
  create_lead_on_booking?: boolean
  default_pipeline_id?: string | null
  default_stage_id?: string | null
  min_advance_hours?: number
  max_advance_days?: number
  max_bookings_per_slot?: number
  cover_image_url?: string | null
}

export interface CreateBookingCalendarOwnerData {
  user_id: string
  role?: CalendarOwnerRole
  can_receive_bookings?: boolean
  booking_weight?: number
}

export interface UpdateBookingCalendarOwnerData {
  role?: CalendarOwnerRole
  can_receive_bookings?: boolean
  booking_weight?: number
}

export interface CreateBookingTypeData {
  calendar_id: string
  name: string
  description?: string
  duration_minutes: number
  buffer_before_minutes?: number
  buffer_after_minutes?: number
  color?: string
  price?: number
  max_per_day?: number
  min_advance_hours?: number
  image_url?: string
}

export interface UpdateBookingTypeData {
  name?: string
  description?: string
  duration_minutes?: number
  buffer_before_minutes?: number
  buffer_after_minutes?: number
  color?: string
  price?: number
  max_per_day?: number
  min_advance_hours?: number
  is_active?: boolean
  position?: number
  image_url?: string | null
}

export interface CreateBookingBlockData {
  calendar_id: string
  start_datetime: string
  end_datetime: string
  reason?: string
}

export interface CreateBookingData {
  calendar_id: string
  booking_type_id: string
  start_datetime: string
  recurrence?: BookingRecurrenceConfig
  lead_id?: string
  client_name?: string
  client_phone?: string
  client_email?: string
  notes?: string
}

export interface UpdateBookingData {
  start_datetime?: string
  end_datetime?: string
  status?: BookingStatus
  update_scope?: BookingUpdateScope
  notes?: string
  lead_id?: string
  client_name?: string
  client_phone?: string
  client_email?: string
}

// =====================================================
// BOOKING - Filtros e utilitários
// =====================================================

export interface BookingFilters {
  calendar_id?: string
  status?: BookingStatus[]
  assigned_to?: string[]
  lead_id?: string
  date_from?: string
  date_to?: string
  search?: string
}

export interface BookingCalendarFilters {
  is_active?: boolean
  search?: string
}

// Slot disponível para agendamento
export interface AvailableSlot {
  start: Date
  end: Date
  owner_id: string
  owner_name: string
}

// Estatísticas de booking
export interface BookingStats {
  total_calendars: number
  total_bookings: number
  bookings_today: number
  bookings_this_week: number
  bookings_pending: number
  bookings_completed: number
  bookings_cancelled: number
}

// Dados para criação de booking público (sem autenticação)
export interface CreatePublicBookingData {
  calendar_id: string
  booking_type_id: string
  start_datetime: string
  end_datetime: string
  client_name: string
  client_phone: string
  client_email?: string
  notes?: string
}

// Calendário público (retornado para usuários anônimos)
export interface PublicBookingCalendar {
  id: string
  name: string
  description?: string
  color: string
  timezone: string
  min_advance_hours: number
  max_advance_days: number
  cover_image_url?: string
  booking_types: BookingType[]
  availability: BookingAvailability[]
}

// ===========================================
// SISTEMA DE DASHBOARDS PERSONALIZADOS
// ===========================================

// Tipos de widgets disponíveis
export type DashboardWidgetType = 'kpi' | 'bar_chart' | 'line_chart' | 'pie_chart' | 'table' | 'funnel'

// Permissão de compartilhamento
export type DashboardSharePermission = 'view' | 'edit'

// Categorias de métricas
export type MetricCategory =
  | 'leads'
  | 'sales'
  | 'losses'
  | 'chat'
  | 'tasks'
  | 'pipeline'
  | 'custom_fields'
  | 'calculations'
  | 'variables'

// Dashboard personalizado
export interface CustomDashboard {
  id: string
  empresa_id: string
  created_by: string
  name: string
  description?: string
  is_default: boolean
  created_at: string
  updated_at: string
  // Link de visualização pública
  share_token?: string | null
  share_period?: { start: string; end: string } | null
  share_active?: boolean
  // Relacionamentos populados
  created_user?: Profile
  widgets?: DashboardWidget[]
  shares?: DashboardShare[]
  // Permissão do usuário atual
  user_permission?: DashboardSharePermission | 'owner'
}

// Widget do dashboard
export interface DashboardWidget {
  id: string
  dashboard_id: string
  widget_type: DashboardWidgetType
  metric_key: string
  title: string
  config: DashboardWidgetConfig
  position_x: number
  position_y: number
  width: number
  height: number
  created_at: string
}

// Tipo de filtro de status para campos personalizados
export type CustomFieldStatusFilter = 'all' | 'active' | 'sold' | 'lost'

// Modo de contagem para widgets de pipeline
export type PipelineCountMode = 'current' | 'period_entries'

// Configuração do widget (armazenado em JSONB)
export interface DashboardWidgetConfig {
  // Filtros específicos do widget
  pipelines?: string[]
  stages?: string[]
  origins?: string[]
  responsibles?: string[]
  instances?: string[]
  status?: string[]
  priority?: string[]
  // Filtro de status para campos personalizados
  statusFilter?: CustomFieldStatusFilter
  // ID do campo personalizado (para métricas de campos customizados)
  customFieldId?: string
  // ID do cálculo personalizado
  calculationId?: string
  // Configurações visuais
  showLegend?: boolean
  showValues?: boolean
  colorScheme?: string
  // Cor do card KPI
  kpiColor?: string
  // Configurações de período
  useDashboardPeriod?: boolean
  customPeriod?: {
    start: string
    end: string
  }
  // Pipeline: quantidade atual (snapshot) ou entradas no período (histórico)
  pipelineCountMode?: PipelineCountMode
  // Outras configurações específicas por tipo
  [key: string]: unknown
}

// Compartilhamento de dashboard
export interface DashboardShare {
  id: string
  dashboard_id: string
  shared_with_user_id?: string
  shared_with_all: boolean
  permission: DashboardSharePermission
  created_at: string
  // Relacionamentos populados
  shared_with_user?: Profile
}

// Dados para criar dashboard
export interface CreateCustomDashboardData {
  name: string
  description?: string
  is_default?: boolean
}

// Dados para atualizar dashboard
export interface UpdateCustomDashboardData {
  name?: string
  description?: string
  is_default?: boolean
}

// Dados para criar widget
export interface CreateDashboardWidgetData {
  dashboard_id: string
  widget_type: DashboardWidgetType
  metric_key: string
  title: string
  config?: DashboardWidgetConfig
  position_x?: number
  position_y?: number
  width?: number
  height?: number
}

// Dados para atualizar widget
export interface UpdateDashboardWidgetData {
  widget_type?: DashboardWidgetType
  metric_key?: string
  title?: string
  config?: DashboardWidgetConfig
  position_x?: number
  position_y?: number
  width?: number
  height?: number
}

// Dados para criar compartilhamento
export interface CreateDashboardShareData {
  dashboard_id: string
  shared_with_user_id?: string
  shared_with_all?: boolean
  permission: DashboardSharePermission
}

// Dados para atualizar compartilhamento
export interface UpdateDashboardShareData {
  permission: DashboardSharePermission
}

// Definição de uma métrica disponível
export interface AvailableMetric {
  key: string
  label: string
  description: string
  category: MetricCategory
  supportedWidgets: DashboardWidgetType[]
  defaultConfig?: Partial<DashboardWidgetConfig>
}

// Definição de um tipo de widget
export interface WidgetTypeDefinition {
  type: DashboardWidgetType
  label: string
  description: string
  icon: string
  minWidth: number
  minHeight: number
  maxWidth: number
  maxHeight: number
  defaultWidth: number
  defaultHeight: number
}

// =====================================================
// CÁLCULOS PERSONALIZADOS
// =====================================================

// Operadores suportados
export type CalculationOperator = '+' | '-' | '*' | '/'

// Filtros opcionais por métrica dentro da fórmula
export interface CalculationNodeFilters {
  pipelines?: string[]
  stages?: string[]
  origins?: string[]
  responsibles?: string[]
  instances?: string[]
  status?: string[]
  priority?: string[]
  task_type_id?: string[]
  pipelineCountMode?: PipelineCountMode
}

// Node da árvore de fórmula
export interface CalculationNode {
  type: 'operation' | 'metric' | 'custom_field' | 'constant' | 'variable'
  // operation
  operator?: CalculationOperator
  left?: CalculationNode
  right?: CalculationNode
  // metric (ex: 'leads_total', 'sales_total_value')
  metricKey?: string
  // filtros aplicados especificamente para esta métrica
  nodeFilters?: CalculationNodeFilters
  // custom_field
  customFieldId?: string
  // constant
  value?: number
  // variable (referência a uma DashboardVariable)
  variableId?: string
}

// Formato do resultado
export type CalculationResultFormat = 'number' | 'currency' | 'percentage'

// Cálculo salvo no banco
export interface DashboardCalculation {
  id: string
  empresa_id: string
  created_by: string
  name: string
  description?: string
  formula: CalculationNode
  result_format: CalculationResultFormat
  created_at: string
  updated_at: string
}

// Dados para criar cálculo
export interface CreateCalculationData {
  name: string
  description?: string
  formula: CalculationNode
  result_format: CalculationResultFormat
}

// Dados para atualizar cálculo
export interface UpdateCalculationData {
  name?: string
  description?: string
  formula?: CalculationNode
  result_format?: CalculationResultFormat
}

// =====================================================
// VARIÁVEIS REUTILIZÁVEIS
// =====================================================

// Formato de exibição da variável
export type VariableFormat = 'number' | 'currency' | 'percentage'

// Tipo de valor da variável
export type VariableValueType = 'fixed' | 'periodic'

// Variável salva no banco
export interface DashboardVariable {
  id: string
  empresa_id: string
  created_by: string
  name: string
  value: number
  format: VariableFormat
  value_type: VariableValueType
  description?: string
  created_at: string
  updated_at: string
}

// Período de uma variável periódica
export interface VariablePeriod {
  id: string
  variable_id: string
  start_date: string
  end_date: string
  value: number
  created_at: string
}

// Dados para criar variável
export interface CreateVariableData {
  name: string
  value: number
  format?: VariableFormat
  value_type?: VariableValueType
  description?: string
}

// Dados para atualizar variável
export interface UpdateVariableData {
  name?: string
  value?: number
  format?: VariableFormat
  value_type?: VariableValueType
  description?: string
}

// ===========================================
// SISTEMA DE PRODUTOS
// ===========================================

export type ProductStatus = 'ativo' | 'inativo' | 'esgotado' | 'vendido'
export type ProductType = 'produto' | 'servico'
export type RecurrenceType = 'unico' | 'semanal' | 'quinzenal' | 'mensal' | 'bimestral' | 'trimestral' | 'semestral' | 'anual'

export interface ProductCategory {
  id: string
  empresa_id: string
  nome: string
  descricao?: string
  created_at: string
}

export interface ProductImage {
  id: string
  product_id: string
  empresa_id: string
  url: string
  position: number
  created_at: string
}

export interface Product {
  id: string
  empresa_id: string
  nome: string
  descricao?: string
  sku?: string
  categoria_id?: string
  marca?: string
  preco?: number
  preco_promocional?: number
  quantidade_estoque: number
  unidade_medida: string
  status: ProductStatus
  tipo: ProductType
  duracao_estimada?: string
  recorrencia?: RecurrenceType
  created_at: string
  updated_at: string
  category?: ProductCategory
  images?: ProductImage[]
}

export interface CreateProductData {
  nome: string
  descricao?: string
  sku?: string
  categoria_id?: string
  marca?: string
  preco?: number
  preco_promocional?: number
  quantidade_estoque?: number
  unidade_medida?: string
  status?: ProductStatus
  tipo?: ProductType
  duracao_estimada?: string
  recorrencia?: RecurrenceType
}

export interface UpdateProductData {
  nome?: string
  descricao?: string
  sku?: string
  categoria_id?: string | null
  marca?: string
  preco?: number
  preco_promocional?: number | null
  quantidade_estoque?: number
  unidade_medida?: string
  status?: ProductStatus
  tipo?: ProductType
  duracao_estimada?: string | null
  recorrencia?: RecurrenceType | null
}

export interface ProductFilters {
  search?: string
  categoria_id?: string
  marca?: string[]
  status?: ProductStatus[]
  tipo?: ProductType
  preco_min?: number
  preco_max?: number
  only_promotion?: boolean
  // Filtro de disponibilidade (espelha status_veiculo do estoque de veículos)
  // 'ativo' = em estoque (default), 'vendido' = somente vendidos, 'todos' = todos
  status_produto?: 'ativo' | 'vendido' | 'todos'
  sort_by?: 'preco_asc' | 'preco_desc' | 'nome_asc' | 'nome_desc' | 'created_desc' | 'created_asc' | 'estoque_asc' | 'estoque_desc'
}

export interface ProductStats {
  total_products: number
  total_services: number
  total_value: number
  average_price: number
  products_on_promotion: number
  products_sold: number
  products_by_category: {
    category_name: string
    count: number
    total_value: number
  }[]
  products_by_status: {
    status: ProductStatus
    count: number
  }[]
}

export interface ProductImportData {
  nome: string
  descricao?: string
  sku?: string
  categoria_nome?: string
  marca?: string
  preco?: number
  preco_promocional?: number
  quantidade_estoque?: number
  unidade_medida?: string
  status?: string
  tipo?: string
  duracao_estimada?: string
  recorrencia?: string
  image_urls?: string[]
}

export interface ProductImportResult {
  success: number
  failed: number
  errors: {
    row: number
    message: string
  }[]
}

// ============================================================================
// HISTÓRICO DE VENDAS DE PRODUTOS (tabela product_sales)
// ============================================================================
export interface ProductSale {
  id: string
  empresa_id: string
  product_id: string
  lead_id?: string | null
  responsible_uuid?: string | null
  quantidade_vendida: number
  sold_value: number | null
  unit_price: number | null
  sold_at: string
  created_at: string
}

// ============================================================================
// TIPOS DE RETORNO DO ANALYTICS DE ESTOQUE
// ============================================================================

// KPIs do snapshot atual do inventário
export interface ProductInventoryStats {
  total_products: number       // produtos disponíveis (status != vendido)
  total_services: number       // serviços disponíveis
  total_value: number          // valor total em estoque
  average_price: number        // preço médio dos itens disponíveis
  products_on_promotion: number
  products_sold_period: number // vendidos no período (a partir de product_sales)
  low_stock_count: number      // itens com estoque baixo (<= threshold)
}

// Distribuição genérica (marca, categoria, status, tipo)
export interface ProductDistributionItem {
  key: string                  // identificador (marca, status, tipo, etc)
  label: string                // nome amigável para exibição
  count: number
  total_value: number
  percentage: number
}

// KPIs de vendas no período
export interface ProductSalesStats {
  total_sales: number          // qtd de operações de venda
  total_revenue: number        // soma de sold_value
  total_units: number          // soma de quantidade_vendida
  average_ticket: number       // total_revenue / total_sales
}

// Item do ranking de mais vendidos
export interface TopSellingProduct {
  product_id: string
  product_name: string
  product_tipo: 'produto' | 'servico'
  marca: string | null
  total_quantity: number
  total_revenue: number
  sales_count: number
}

// Item com baixo estoque
export interface LowStockItem {
  product_id: string
  product_name: string
  marca: string | null
  categoria_nome: string | null
  quantidade_estoque: number
  status: ProductStatus
  preco: number | null
}

// Ponto da série temporal de vendas
export interface ProductSalesOverTimePoint {
  date: string                 // ISO date (YYYY-MM-DD)
  count: number                // qtd de vendas
  revenue: number              // receita do dia
  units: number                // unidades vendidas
}

// Item da lista detalhada de vendas
export interface ProductSaleListItem {
  id: string
  product_id: string
  product_name: string
  product_tipo: 'produto' | 'servico'
  quantidade_vendida: number
  unit_price: number | null
  sold_value: number | null
  sold_at: string
  responsible_name: string | null
  lead_name: string | null
}

// Meta Conversions API (CAPI)
export type MetaCapiEventStatus = 'pending' | 'sent' | 'error'

export interface MetaCapiConfig {
  id: string
  empresa_id: string
  name: string
  /** Resolvido pelo n8n a partir do token permanente (legado quando preenchido manualmente). */
  dataset_id: string | null
  test_event_code: string | null
  ativo: boolean
  created_at: string
  updated_at: string
}

export interface MetaCapiEvent {
  id: string
  empresa_id: string
  config_id: string | null
  lead_id: string | null
  event_name: string
  event_id: string
  action_source: string
  status: MetaCapiEventStatus
  error_message: string | null
  sent_at: string | null
  created_at: string
  config?: Pick<MetaCapiConfig, 'name' | 'dataset_id'> | null
}

export interface SaveMetaCapiConfigPayload {
  config_id?: string | null
  name: string
  access_token: string | null
  test_event_code: string | null
  ativo: boolean
}

