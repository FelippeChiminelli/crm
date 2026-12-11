import { EnvelopeIcon } from '@heroicons/react/24/outline'
import type { DadosCarbank } from '../utils/carbank'
import { Bloco, classeCampo, classeRotulo } from './layout/Pagina'

interface CamposCarbankProps {
  dados: DadosCarbank
  onChange: (dados: DadosCarbank) => void
}

/** Só aparece com o Carbank marcado: os outros bancos não pedem e-mail nem quilometragem. */
export function CamposCarbank({ dados, onChange }: CamposCarbankProps) {
  return (
    <Bloco icone={EnvelopeIcon} titulo="Dados pedidos pelo Carbank" descricao="O Carbank exige e-mail do cliente e quilometragem do carro.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="fi-email" className={classeRotulo}>E-mail do cliente <span className="text-red-500">*</span></label>
          <input
            id="fi-email"
            type="email"
            className={classeCampo}
            value={dados.email}
            onChange={(e) => onChange({ ...dados, email: e.target.value })}
            placeholder="cliente@email.com"
          />
        </div>
        <div>
          <label htmlFor="fi-km" className={classeRotulo}>Quilometragem <span className="text-red-500">*</span></label>
          <input
            id="fi-km"
            inputMode="numeric"
            className={classeCampo}
            value={dados.quilometragem}
            onChange={(e) => onChange({ ...dados, quilometragem: e.target.value.replace(/\D/g, '').slice(0, 7) })}
            placeholder="Ex.: 30000"
          />
        </div>
      </div>
    </Bloco>
  )
}
