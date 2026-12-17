import { formatCurrency } from '../../utils/validation'

export interface DadosFichaVeiculo {
  titulo_veiculo?: string
  modelo_veiculo?: string
  marca_veiculo?: string
  ano_veiculo?: number
  ano_fabric_veiculo?: number
  color_veiculo?: string
  combustivel_veiculo?: string
  cambio_veiculo?: string
  quilometragem_veiculo?: number
  price_veiculo?: number
  promotion_price?: number
  accessories_veiculo?: string
  plate_veiculo?: string
}

function textoPreenchido(valor?: string): string | undefined {
  const limpo = valor?.trim()
  return limpo || undefined
}

function formatarAno(fabricacao?: number, modelo?: number): string | undefined {
  if (fabricacao && modelo) return `${fabricacao}/${modelo}`
  if (modelo) return String(modelo)
  if (fabricacao) return String(fabricacao)
  return undefined
}

export function montarMensagemVeiculo(veiculo: DadosFichaVeiculo): string {
  // A placa entra no tipo para ser ignorada: a ficha comercial não leva esse dado.
  const marca = textoPreenchido(veiculo.marca_veiculo)
  const modelo = textoPreenchido(veiculo.modelo_veiculo)
  const titulo = textoPreenchido(veiculo.titulo_veiculo) || [marca, modelo].filter(Boolean).join(' ')
  const ano = formatarAno(veiculo.ano_fabric_veiculo, veiculo.ano_veiculo)
  const cor = textoPreenchido(veiculo.color_veiculo)
  const combustivel = textoPreenchido(veiculo.combustivel_veiculo)
  const cambio = textoPreenchido(veiculo.cambio_veiculo)
  const acessorios = textoPreenchido(veiculo.accessories_veiculo)

  const linhas: string[] = []
  if (titulo) linhas.push(titulo)
  if (marca) linhas.push(`Marca: ${marca}`)
  if (modelo) linhas.push(`Modelo: ${modelo}`)
  if (ano) linhas.push(`Ano: ${ano}`)
  if (cor) linhas.push(`Cor: ${cor}`)
  if (combustivel) linhas.push(`Combustível: ${combustivel}`)
  if (cambio) linhas.push(`Câmbio: ${cambio}`)
  if (veiculo.quilometragem_veiculo != null) {
    linhas.push(`Quilometragem: ${veiculo.quilometragem_veiculo.toLocaleString('pt-BR')} km`)
  }
  if (veiculo.price_veiculo != null && veiculo.price_veiculo > 0) {
    linhas.push(`Preço: ${formatCurrency(veiculo.price_veiculo)}`)
  }
  if (veiculo.promotion_price != null && veiculo.promotion_price > 0) {
    linhas.push(`Preço promocional: ${formatCurrency(veiculo.promotion_price)}`)
  }
  if (acessorios) linhas.push(`Acessórios: ${acessorios}`)

  return linhas.join('\n')
}
