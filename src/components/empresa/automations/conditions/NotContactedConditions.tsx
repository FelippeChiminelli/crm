import { ScheduleWindowCondition } from './ScheduleWindowCondition'
import { useAutomationEditor } from '../editor/AutomationEditorContext'

/** Condições do gatilho lead_not_contacted (vendedor não iniciou a conversa no prazo). */
export function NotContactedConditions() {
  const { form, setForm } = useAutomationEditor()
  if (form.event_type !== 'lead_not_contacted') return null

  const update = (patch: Record<string, unknown>) =>
    setForm(prev => ({ ...prev, condition: { ...prev.condition, ...patch } }))
  const parseInteger = (value: string) => (value === '' ? undefined : Math.floor(Number(value)))

  return (
    <div className="md:col-span-3">
      <h4 className="text-sm font-medium text-gray-900 mb-2">Prazo para o primeiro contato</h4>
      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 mb-3 text-sm text-amber-700 space-y-1">
        <p>O prazo começa quando o rodízio entrega o lead. Mensagem ou ligação da loja registrada no CRM conta como contato; mensagem da IA não conta.</p>
        <p>Se o vendedor tem número próprio, vale o que sai do número dele. Em número compartilhado, vale o contato de qualquer pessoa.</p>
        <p>Se a troca não for possível, os administradores recebem um aviso. Só valem leads distribuídos depois que a automação foi salva ou ligada pela última vez.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2">
          <label htmlFor="wait-minutes" className="block text-sm text-gray-700 mb-1">Prazo (minutos)</label>
          <input
            id="wait-minutes"
            type="number"
            min={5}
            step={5}
            className="border rounded px-3 py-2 w-full"
            value={form.condition.wait_minutes ?? ''}
            onChange={e => update({ wait_minutes: parseInteger(e.target.value) })}
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="max-swaps" className="block text-sm text-gray-700 mb-1">Máximo de trocas por lead</label>
          <input
            id="max-swaps"
            type="number"
            min={1}
            max={10}
            className="border rounded px-3 py-2 w-full"
            value={form.condition.max_swaps ?? ''}
            onChange={e => update({ max_swaps: parseInteger(e.target.value) })}
          />
          <p className="text-xs text-gray-500 mt-1">Depois disso o lead fica com o último vendedor e os administradores são avisados.</p>
        </div>
        <ScheduleWindowCondition
          required={{
            title: 'Horário de atendimento da loja',
            help: 'O prazo só corre nestes dias e horários. Lead que chega à noite começa a contar na abertura.',
          }}
          value={form.condition.schedule_window}
          onChange={schedule => update({ schedule_window: schedule })}
        />
      </div>
    </div>
  )
}
