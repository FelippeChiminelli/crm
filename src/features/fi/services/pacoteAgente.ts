import { strToU8, zipSync, type ZippableFile } from 'fflate'
import { gerarAtivacao } from './agenteService'
import { API_FI_URL, PASSOS_INSTALACAO, PLATAFORMAS_AGENTE, urlDoSetup, type PlataformaAgente, type SistemaAgente } from '../utils/agente'

const PASTA = 'AuctaAgente'
const NOME_ZIP = 'AuctaAgente.zip'
// Arquivo regular rwxr-xr-x (0o100755); só vale com a origem marcada como Unix (3). Sem o tipo
// "arquivo regular" o descompactador do macOS descarta a permissão de execução.
const ATRIBUTOS_EXECUTAVEL = { os: 3, attrs: 0o100755 << 16 }

/** Monta e baixa o pacote do vendedor: Setup do sistema escolhido + aucta-config.json com o token. */
export async function baixarPacoteAgente(sistema: SistemaAgente): Promise<void> {
  const plataforma = PLATAFORMAS_AGENTE[sistema]
  const setup = await baixarSetup(sistema, plataforma)
  const token = await gerarAtivacao()
  const config = API_FI_URL ? { token, api_url: API_FI_URL } : { token }
  const arquivoSetup: ZippableFile = plataforma.executavel ? [setup, ATRIBUTOS_EXECUTAVEL] : setup

  const zip = zipSync({
    [PASTA]: {
      [plataforma.arquivo]: arquivoSetup,
      'aucta-config.json': strToU8(JSON.stringify(config, null, 2)),
      'Como instalar.txt': strToU8(instrucoes(sistema))
    }
  })
  salvarArquivo(new Blob([zip], { type: 'application/zip' }), NOME_ZIP)
}

async function baixarSetup(sistema: SistemaAgente, plataforma: PlataformaAgente): Promise<Uint8Array> {
  const resposta = await fetch(urlDoSetup(sistema))
  const bytes = resposta.ok ? new Uint8Array(await resposta.arrayBuffer()) : new Uint8Array()
  const valido = plataforma.assinaturas.some((assinatura) => assinatura.every((byte, i) => bytes[i] === byte))
  if (!valido) throw new Error(`Instalador para ${plataforma.nome} indisponível no momento`)
  return bytes
}

function instrucoes(sistema: SistemaAgente): string {
  const quebra = sistema === 'windows' ? '\r\n' : '\n'
  return ['AUCTA AGENTE', '', ...PASSOS_INSTALACAO[sistema].map((passo, i) => `${i + 1}. ${passo}`), ''].join(quebra)
}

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
