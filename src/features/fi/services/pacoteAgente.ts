import { strToU8, zipSync } from 'fflate'
import { gerarAtivacao } from './agenteService'
import { API_FI_URL, PASSOS_INSTALACAO, URL_SETUP_WINDOWS } from '../utils/agente'

const PASTA = 'AuctaAgente'
const NOME_ZIP = 'AuctaAgente.zip'

/** Monta e baixa o pacote do vendedor: Setup + aucta-config.json com o token de ativação. */
export async function baixarPacoteAgente(): Promise<void> {
  const setup = await baixarSetup()
  const token = await gerarAtivacao()
  const config = API_FI_URL ? { token, api_url: API_FI_URL } : { token }

  const zip = zipSync({
    [PASTA]: {
      'AuctaAgente-Setup.exe': setup,
      'aucta-config.json': strToU8(JSON.stringify(config, null, 2)),
      'Como instalar.txt': strToU8(instrucoes())
    }
  })
  salvarArquivo(new Blob([zip], { type: 'application/zip' }), NOME_ZIP)
}

async function baixarSetup(): Promise<Uint8Array> {
  const resposta = await fetch(URL_SETUP_WINDOWS)
  const bytes = resposta.ok ? new Uint8Array(await resposta.arrayBuffer()) : new Uint8Array()
  // Executáveis do Windows começam com "MZ"; sem isso o servidor devolveu outra coisa (ex.: index.html).
  if (bytes[0] !== 0x4d || bytes[1] !== 0x5a) throw new Error('Instalador indisponível no momento')
  return bytes
}

const instrucoes = () =>
  ['AUCTA AGENTE', '', ...PASSOS_INSTALACAO.map((passo, i) => `${i + 1}. ${passo}`), ''].join('\r\n')

function salvarArquivo(blob: Blob, nome: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
