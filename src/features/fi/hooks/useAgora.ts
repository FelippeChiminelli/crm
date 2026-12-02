import { useEffect, useState } from 'react'

/** Relógio que avança a cada segundo enquanto `ativo`; usado pelos contadores de tempo. */
export function useAgora(ativo: boolean): number {
  const [agora, setAgora] = useState(() => Date.now())

  useEffect(() => {
    setAgora(Date.now())
    if (!ativo) return
    const id = window.setInterval(() => setAgora(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [ativo])

  return agora
}
