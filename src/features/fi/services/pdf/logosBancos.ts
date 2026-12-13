import { visualDoBanco } from '../../utils/bancosVisual'

/** Código do banco → PNG em data URL, pronto para o pdfmake. */
export type LogosPdf = Record<string, string>

const ALTURA_PX = 160

/** Converte as logos de /public/bancos (SVG ou PNG) em PNG; banco sem logo ou com falha fica só com o nome. */
export async function carregarLogos(codigos: string[]): Promise<LogosPdf> {
  const unicos = [...new Set(codigos)]
  const pares = await Promise.all(
    unicos.map(async (codigo) => {
      const caminho = visualDoBanco(codigo).logo
      return [codigo, caminho ? await paraPng(caminho).catch(() => null) : null] as const
    })
  )
  return Object.fromEntries(pares.filter((par): par is readonly [string, string] => par[1] !== null))
}

function paraPng(caminho: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const imagem = new Image()
    imagem.onload = () => {
      const proporcao = imagem.naturalWidth && imagem.naturalHeight ? imagem.naturalWidth / imagem.naturalHeight : 1
      const canvas = document.createElement('canvas')
      canvas.height = ALTURA_PX
      canvas.width = Math.round(ALTURA_PX * proporcao)
      const contexto = canvas.getContext('2d')
      if (!contexto) return reject(new Error('Canvas indisponível'))
      contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/png'))
    }
    imagem.onerror = () => reject(new Error(`Logo não carregou: ${caminho}`))
    imagem.src = caminho
  })
}
