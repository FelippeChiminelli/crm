import { formatCurrency } from '../../../utils/validation'

interface CampoMoedaProps {
  id?: string
  valor: number | null
  onChange: (valor: number | null) => void
  className?: string
  placeholder?: string
}

/** Digitação em centavos: "759000" vira R$ 7.590,00. */
export function CampoMoeda({ id, valor, onChange, className, placeholder = 'R$ 0,00' }: CampoMoedaProps) {
  return (
    <input
      id={id}
      inputMode="numeric"
      className={className}
      placeholder={placeholder}
      value={valor === null ? '' : formatCurrency(valor)}
      onChange={(e) => {
        const digitos = e.target.value.replace(/\D/g, '').slice(0, 12)
        onChange(digitos ? Number(digitos) / 100 : null)
      }}
    />
  )
}
