// Identidade de cada banco na tela, pelo código de compensação (fi_bancos.codigo).
// Logos oficiais em /public/bancos; sem logo, a tela mostra a sigla na cor do banco.

export interface CampoExtra {
  chave: string
  rotulo: string
  placeholder?: string
  somenteNumeros?: boolean
}

export interface BancoVisual {
  cor: string
  sigla: string
  logo?: string
  // Dados de acesso que o portal pede além de usuário e senha.
  camposExtras?: CampoExtra[]
}

const BANCOS: Record<string, BancoVisual> = {
  '655': { cor: '#2b3de0', sigla: 'BV', logo: '/bancos/655.svg' },
  '341': { cor: '#ec7000', sigla: 'IT', logo: '/bancos/341.svg' },
  '033': { cor: '#ec0000', sigla: 'SA', logo: '/bancos/033.svg' },
  '623': { cor: '#3c3c3c', sigla: 'PAN', logo: '/bancos/623.svg' },
  '342': { cor: '#65a30d', sigla: 'CR', logo: '/bancos/342.svg' },
  '336': { cor: '#242424', sigla: 'C6', logo: '/bancos/336.svg' },
  '237': { cor: '#cc092f', sigla: 'BRA', logo: '/bancos/237.svg' },
  '613': { cor: '#1f2f55', sigla: 'OM', logo: '/bancos/613.png' },
  '378': { cor: '#006837', sigla: 'BBC', logo: '/bancos/378.svg' },
  '707': {
    cor: '#0d1b3e',
    sigla: 'D',
    logo: '/bancos/707.png',
    camposExtras: [
      { chave: 'codigo_promotora', rotulo: 'Código da promotora', placeholder: 'Só números', somenteNumeros: true },
      { chave: 'codigo_loja', rotulo: 'Código da loja', placeholder: 'Só números', somenteNumeros: true },
      { chave: 'codigo_vendedor', rotulo: 'Código do vendedor', placeholder: 'Só números', somenteNumeros: true },
      { chave: 'codigo_operador', rotulo: 'Código do operador', placeholder: 'Só números', somenteNumeros: true }
    ]
  },
  '393': {
    cor: '#0a1f46',
    sigla: 'VW',
    logo: '/bancos/393.png',
    camposExtras: [{ chave: 'codigo_vendedor', rotulo: 'Código do vendedor', placeholder: 'Só números', somenteNumeros: true }]
  },
  '422': { cor: '#000030', sigla: 'SF', logo: '/bancos/422.svg' }
}

const PADRAO: BancoVisual = { cor: '#6b7280', sigla: '?' }

export function visualDoBanco(codigo: string, nome?: string): BancoVisual {
  return BANCOS[codigo] ?? { ...PADRAO, sigla: (nome ?? codigo).slice(0, 2).toUpperCase() }
}
