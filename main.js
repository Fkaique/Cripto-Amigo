let nomes = document.getElementById('nomes')
let sorteio = document.getElementById('sorteio')
let adicionar = document.getElementById('adicionar')
let nome = document.getElementById('nome')
let feedback = document.getElementById('feedback')
let contador = document.getElementById('contador')
let botaoAbrirEditor = document.getElementById('abrir-editor')
let editorModal = document.getElementById('editor-modal')
let modalBackdrop = document.getElementById('modal-backdrop')
let botaoFecharEditor = document.getElementById('fechar-editor')
let cancelarEditor = document.getElementById('cancelar-editor')
let botaoSalvarEditor = document.getElementById('salvar-editor')
let mensagemModelo = document.getElementById('mensagem-modelo')
let previaMensagem = document.getElementById('previa-mensagem')
let listaDesafios = document.getElementById('lista-desafios')
let formDesafio = document.getElementById('form-desafio')
let novoDesafio = document.getElementById('novo-desafio')
let desafioFeedback = document.getElementById('desafio-feedback')
let inserirAmigoSecreto = document.getElementById('inserir-amigo-secreto')
let inserirDesafio = document.getElementById('inserir-desafio')
let botaoFormatoHtml = document.getElementById('formato-html')
let botaoFormatoPdf = document.getElementById('formato-pdf')
let destacarCheckbox = document.getElementById('destacar-variaveis')

const MODELO_PADRAO = 'O seu amigo secreto é (amigo secreto), e seu desafio é (desafio)'
const DESAFIOS_PADRAO = ['contrario', 'mimica', 'historia', 'desenho']
const CHAVE_MODELO = 'cripto-amigo:modelo-mensagem'
const CHAVE_DESAFIOS = 'cripto-amigo:desafios'
const CHAVE_FORMATO = 'cripto-amigo:formato'
const CHAVE_DESTAQUE = 'cripto-amigo:destacar'

function lerConfig(chave){
    try { return localStorage.getItem(chave) } catch { return null }
}
function gravarConfig(chave, valor){
    try { localStorage.setItem(chave, valor) } catch { /* sem localStorage: fica só na sessão */ }
}
function carregarModelo(){
    const salvo = lerConfig(CHAVE_MODELO)
    return typeof salvo === 'string' && salvo.trim() !== '' ? salvo : MODELO_PADRAO
}
function carregarDesafios(){
    try {
        const salvo = JSON.parse(lerConfig(CHAVE_DESAFIOS))
        if (Array.isArray(salvo)) {
            const limpos = [...new Set(salvo.map(d => String(d).trim()).filter(Boolean))]
            if (limpos.length > 0) return limpos
        }
    } catch { /* JSON inválido: usa o padrão */ }
    return [...DESAFIOS_PADRAO]
}

let modeloMensagem = carregarModelo()
let desafios = carregarDesafios()
let desafiosRascunho = [...desafios]
let formatoArquivo = lerConfig(CHAVE_FORMATO) === 'pdf' ? 'pdf' : 'html'
let formatoRascunho = formatoArquivo
let destacarVariaveis = lerConfig(CHAVE_DESTAQUE) === 'true'

// Divide o texto em trechos: texto comum, (amigo secreto) e (desafio)
function segmentosDoTexto(texto, amigoSecreto, desafio){
    const tokens = [
        ['(amigo secreto)', amigoSecreto ?? '', 'amigo'],
        ['(desafio)', desafio ?? '', 'desafio']
    ]
    const segmentos = []
    let resto = texto
    while (resto.length > 0) {
        let proximo = null
        for (const [marcador, valor, tipo] of tokens) {
            const indice = resto.indexOf(marcador)
            if (indice !== -1 && (!proximo || indice < proximo.indice)) {
                proximo = { indice, marcador, valor, tipo }
            }
        }
        if (!proximo) {
            segmentos.push({ texto: resto, tipo: 'normal' })
            break
        }
        if (proximo.indice > 0) {
            segmentos.push({ texto: resto.slice(0, proximo.indice), tipo: 'normal' })
        }
        segmentos.push({ texto: proximo.valor, tipo: proximo.tipo })
        resto = resto.slice(proximo.indice + proximo.marcador.length)
    }
    return segmentos
}

function renderizarMensagem(modelo, amigoSecreto, desafio){
    return segmentosDoTexto(modelo, amigoSecreto, desafio).map(s => s.texto).join('')
}

let nomesL = new Set()
let escolhidos = new Map()
let escoDesafios = new Map()

function atualizarContador() {
    if (!contador) return
    contador.textContent = nomesL.size === 0
        ? ''
        : `${nomesL.size} ${nomesL.size === 1 ? 'nome adicionado' : 'nomes adicionados'}`
}

function adicionarNome() {
    let valor = nome.value.trim()
    if (valor === '') {
        if (feedback) feedback.textContent = 'Digite um nome antes de adicionar.'
        nome.focus()
        return
    }
    if (nomesL.has(valor)) {
        if (feedback) feedback.textContent = `"${valor}" já foi adicionado.`
        nome.value = ''
        nome.focus()
        return
    }
    let item = document.createElement('p')
    item.className = "nome"
    item.textContent = valor
    nomesL.add(valor)
    nomes.append(item)
    nome.value = ''
    if (feedback) feedback.textContent = ''
    atualizarContador()
    nome.focus()
}

adicionar.addEventListener('click', adicionarNome)

// Atalho de teclado: Enter no campo adiciona o nome (sem recarregar a página)
nome.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault()
        adicionarNome()
    }
})

function sortear(){
    escolhidos.clear()
    escoDesafios.clear()

    let arrayNomes = Array.from(nomesL)
    let arraySorteado = [...arrayNomes] // Cópia para embaralhar

    // Embaralha os nomes
    for (let i = arraySorteado.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [arraySorteado[i], arraySorteado[j]] = [arraySorteado[j], arraySorteado[i]]
    }

    // Garante que ninguém tira a si mesmo
    let valido = false
    let tentativas = 0
    while (!valido) {
        valido = true
        for (let i = 0; i < arrayNomes.length; i++) {
            if (arrayNomes[i] === arraySorteado[i]) {
                valido = false
                break
            }
        }
        if (!valido) {
            tentativas++
            if (tentativas > 1000) {
                // Último recurso: rotação garante que ninguém tira a si mesmo
                arraySorteado = arrayNomes.map((_, i) => arrayNomes[(i + 1) % arrayNomes.length])
                valido = true
                break
            }
            for (let i = arraySorteado.length - 1; i > 0; i--) {
                let j = Math.floor(Math.random() * (i + 1));
                [arraySorteado[i], arraySorteado[j]] = [arraySorteado[j], arraySorteado[i]]
            }
        }
    }

    // Cria o mapa: quem dá presente para quem
    for (let i = 0; i < arrayNomes.length; i++) {
        escolhidos.set(arrayNomes[i], arraySorteado[i])
    }
    escolhidos.forEach(e=>{
        const sorteado = desafios.length > 0
            ? desafios[Math.floor(Math.random() * desafios.length)]
            : ''
        escoDesafios.set(e, sorteado)
    })

    console.log(escolhidos)
    console.log(escoDesafios)
}

function gerar_links(){
    let arrayNomes = Array.from(nomesL)
    const divButtons = document.getElementById("buttons")
    divButtons.replaceChildren()

    const baixarTodos = document.createElement('button')
    baixarTodos.type = 'button'
    baixarTodos.id = 'baixar-todos'
    baixarTodos.className = "button download-all"
    baixarTodos.textContent = `Baixar todos (${arrayNomes.length} arquivos .${formatoArquivo})`
    baixarTodos.onclick = ()=> downloadAllArchives();
    divButtons.appendChild(baixarTodos);

    for(let i = 0; i < arrayNomes.length; i++){
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = `${arrayNomes[i]}`
        button.className = "button"
        button.onclick = ()=> downloadArchive(arrayNomes[i]);
        divButtons.appendChild(button);
    }
}
function conteudoDoArquivo(index){
    const amigoSecreto = escolhidos.get(index) ?? ''
    const desafio = escoDesafios.get(amigoSecreto) ?? ''
    return renderizarMensagem(modeloMensagem, amigoSecreto, desafio)
}

// Ícone oficial embutido (criptoicon.svg): usado no arquivo HTML baixado,
// que precisa ser autossuficiente (sem depender de arquivo externo).
const CRIPTOICON_SVG = `<svg class="coin-icon" aria-hidden="true" focusable="false" version="1.1" width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
<rect x="13" y="0" width="6" height="4" fill="#000000" />
<rect x="10" y="1" width="3" height="5" fill="#000000" />
<rect x="19" y="1" width="3" height="5" fill="#000000" />
<rect x="8" y="2" width="2" height="28" fill="#000000" />
<rect x="22" y="2" width="2" height="28" fill="#000000" />
<rect x="7" y="3" width="1" height="26" fill="#000000" />
<rect x="24" y="3" width="1" height="26" fill="#000000" />
<rect x="5" y="4" width="2" height="24" fill="#000000" />
<rect x="13" y="4" width="1" height="1" fill="#000000" />
<rect x="14" y="4" width="4" height="2" fill="#FFFFFF" />
<rect x="18" y="4" width="1" height="1" fill="#000000" />
<rect x="25" y="4" width="2" height="24" fill="#000000" />
<rect x="4" y="5" width="1" height="22" fill="#000000" />
<rect x="13" y="5" width="1" height="8" fill="#FFFFFF" />
<rect x="18" y="5" width="1" height="8" fill="#FFFFFF" />
<rect x="27" y="5" width="1" height="22" fill="#000000" />
<rect x="10" y="6" width="2" height="1" fill="#000000" />
<rect x="12" y="6" width="1" height="6" fill="#FFFFFF" />
<rect x="14" y="6" width="4" height="1" fill="#000000" />
<rect x="19" y="6" width="1" height="6" fill="#FFFFFF" />
<rect x="20" y="6" width="2" height="1" fill="#000000" />
<rect x="3" y="7" width="1" height="18" fill="#000000" />
<rect x="10" y="7" width="1" height="11" fill="#000000" />
<rect x="11" y="7" width="1" height="4" fill="#FFFFFF" />
<rect x="14" y="7" width="1" height="2" fill="#000000" />
<rect x="15" y="7" width="2" height="3" fill="#FFFFFF" />
<rect x="17" y="7" width="1" height="3" fill="#000000" />
<rect x="20" y="7" width="1" height="4" fill="#FFFFFF" />
<rect x="21" y="7" width="1" height="11" fill="#000000" />
<rect x="28" y="7" width="1" height="18" fill="#000000" />
<rect x="2" y="8" width="1" height="16" fill="#000000" />
<rect x="29" y="8" width="1" height="16" fill="#000000" />
<rect x="14" y="9" width="1" height="15" fill="#FFFFFF" />
<rect x="1" y="10" width="1" height="12" fill="#000000" />
<rect x="15" y="10" width="1" height="14" fill="#FFFFFF" />
<rect x="16" y="10" width="1" height="2" fill="#000000" />
<rect x="17" y="10" width="1" height="14" fill="#FFFFFF" />
<rect x="30" y="10" width="1" height="12" fill="#000000" />
<rect x="11" y="11" width="1" height="5" fill="#000000" />
<rect x="20" y="11" width="1" height="5" fill="#000000" />
<rect x="12" y="12" width="1" height="3" fill="#000000" />
<rect x="16" y="12" width="1" height="1" fill="#FFFFFF" />
<rect x="19" y="12" width="1" height="3" fill="#000000" />
<rect x="0" y="13" width="1" height="6" fill="#000000" />
<rect x="13" y="13" width="1" height="1" fill="#000000" />
<rect x="16" y="13" width="1" height="1" fill="#000000" />
<rect x="18" y="13" width="1" height="1" fill="#000000" />
<rect x="31" y="13" width="1" height="6" fill="#000000" />
<rect x="13" y="14" width="1" height="10" fill="#FFFFFF" />
<rect x="16" y="14" width="1" height="10" fill="#FFFFFF" />
<rect x="18" y="14" width="1" height="10" fill="#FFFFFF" />
<rect x="12" y="15" width="1" height="9" fill="#FFFFFF" />
<rect x="19" y="15" width="1" height="9" fill="#FFFFFF" />
<rect x="11" y="16" width="1" height="8" fill="#FFFFFF" />
<rect x="20" y="16" width="1" height="8" fill="#FFFFFF" />
<rect x="10" y="18" width="1" height="6" fill="#FFFFFF" />
<rect x="21" y="18" width="1" height="6" fill="#FFFFFF" />
<rect x="10" y="24" width="12" height="7" fill="#000000" />
<rect x="13" y="31" width="6" height="1" fill="#000000" />
</svg>`

// Bitmap 32x32 do criptoicon (# preto, W branco, . transparente) p/ desenhar no PDF.
const CRIPTOICON_PIXELS = [
    '.............######.............',
    '..........############..........',
    '........################........',
    '.......##################.......',
    '.....#########WWWW#########.....',
    '....#########WWWWWW#########....',
    '....########WW####WW########....',
    '...########WWW#WW#WWW########...',
    '..#########WWW#WW#WWW#########..',
    '..#########WWWWWW#WWW#########..',
    '.##########WWWWW#WWWW##########.',
    '.###########WWWW#WWW###########.',
    '.############WWWWWW############.',
    '##############WW#W##############',
    '#############WWWWWW#############',
    '############WWWWWWWW############',
    '###########WWWWWWWWWW###########',
    '###########WWWWWWWWWW###########',
    '##########WWWWWWWWWWWW##########',
    '.#########WWWWWWWWWWWW#########.',
    '.#########WWWWWWWWWWWW#########.',
    '.#########WWWWWWWWWWWW#########.',
    '..########WWWWWWWWWWWW########..',
    '..########WWWWWWWWWWWW########..',
    '...##########################...',
    '....########################....',
    '....########################....',
    '.....######################.....',
    '.......##################.......',
    '........################........',
    '..........############..........',
    '.............######.............',
]

function escaparHTML(texto){
    return texto
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;')
}

// Arquivo .html autossuficiente (CSS embutido): abre bonito em qualquer navegador do celular,
// sem depender de internet. Todo o texto é escapado antes de virar parágrafo.
function htmlDoArquivo(index){
    const amigoSecreto = escolhidos.get(index) ?? ''
    const desafio = escoDesafios.get(amigoSecreto) ?? ''
    const paragrafos = modeloMensagem
        .split(/\n\s*\n/)
        .map(paragrafoModelo => {
            const conteudo = segmentosDoTexto(paragrafoModelo, amigoSecreto, desafio)
                .map(segmento => {
                    const escapado = escaparHTML(segmento.texto)
                    if (destacarVariaveis && segmento.tipo === 'amigo') {
                        return `<strong class="destaque-amigo">${escapado}</strong>`
                    }
                    if (destacarVariaveis && segmento.tipo === 'desafio') {
                        return `<strong class="destaque-desafio">${escapado}</strong>`
                    }
                    return escapado
                })
                .join('')
                .replaceAll('\n', '<br>')
            return `<p>${conteudo}</p>`
        })
        .filter(paragrafo => paragrafo !== '<p></p>')
        .join('\n')

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<title>Seu Cripto Amigo</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    padding: 24px 16px;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background: radial-gradient(600px 340px at 85% -5%, rgba(247,147,26,.16), transparent 60%), linear-gradient(180deg, #0a0f1c, #05070d);
    background-color: #05070d; color: #eef2f8;
  }
  .card {
    width: min(100%, 640px);
    background: linear-gradient(180deg, #131e33, #0d1526);
    border: 1px solid rgba(255,255,255,.09); border-radius: 22px;
    padding: 36px 32px; text-align: center;
    box-shadow: 0 24px 60px rgba(0,0,0,.45);
  }
  .coin-icon { width: 64px; height: 64px; margin-bottom: 20px; }
  strong.destaque-amigo { color: #ffb703; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  strong.destaque-desafio { color: #2ee6a8; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  p { font-size: 1.125rem; line-height: 1.7; margin: 0 0 1em; overflow-wrap: anywhere; }
  p:last-of-type { margin-bottom: 0; }
  .footer {
    margin-top: 28px; font-size: .82rem; letter-spacing: .08em;
    text-transform: uppercase; color: #93a1b8;
  }
  @media print {
    body { background: #fff; padding: 0; }
    .card { box-shadow: none; border-color: #ddd; color: #111; background: #fff; }
    .footer { color: #666; }
  }
</style>
</head>
<body>
  <main class="card">
    ${CRIPTOICON_SVG}
${paragrafos}
    <p class="footer">Cripto Amigo</p>
  </main>
</body>
</html>`
}

// ---------- PDF (gerado na mão, sem biblioteca: fontes padrão + WinAnsi) ----------
const PDF_LARGURA = 595
const PDF_ALTURA = 842
const PDF_MARGEM = 56
const PDF_FONTE = 14
const PDF_ENTRELINHA = 21

function paraWinAnsi(texto){
    const mapa = {
        0x00a0: ' ', 0x20ac: 'EUR', 0x2018: "'", 0x2019: "'", 0x201c: '"', 0x201d: '"',
        0x2013: '-', 0x2014: '-', 0x2022: '-', 0x2026: '...', 0x20bf: 'B'
    }
    let saida = ''
    for (const ch of texto.normalize('NFC')) {
        const cp = ch.codePointAt(0)
        if (mapa[cp]) saida += mapa[cp]
        else if (cp >= 32 && cp < 127) saida += ch
        else if (cp >= 160 && cp <= 255) saida += ch
        // demais símbolos/emojis são omitidos no PDF
    }
    return saida
}

const LARGURA_POR_CARACTERE = {
    ' ': 278, '!': 278, '"': 355, '#': 556, '$': 556, '%': 889, '&': 667, "'": 180,
    '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
    ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556, '@': 1015,
    '[': 278, '\\': 278, ']': 278, '^': 469, '_': 556, '`': 333,
    '{': 334, '|': 260, '}': 334, '~': 584,
    'A': 667, 'B': 667, 'C': 722, 'D': 722, 'E': 667, 'F': 611, 'G': 778, 'H': 722,
    'I': 278, 'J': 500, 'K': 667, 'L': 556, 'M': 833, 'N': 722, 'O': 778, 'P': 667,
    'Q': 778, 'R': 722, 'S': 667, 'T': 611, 'U': 722, 'V': 667, 'W': 944, 'X': 667,
    'Y': 667, 'Z': 611,
    'a': 556, 'b': 556, 'c': 500, 'd': 556, 'e': 556, 'f': 278, 'g': 556, 'h': 556,
    'i': 222, 'j': 222, 'k': 500, 'l': 222, 'm': 833, 'n': 556, 'o': 556, 'p': 556,
    'q': 556, 'r': 333, 's': 500, 't': 278, 'u': 556, 'v': 500, 'w': 722, 'x': 500,
    'y': 500, 'z': 500
}
for (let d = 0; d <= 9; d++) LARGURA_POR_CARACTERE[String(d)] = 556

function larguraCaracterePDF(ch){
    const convertido = paraWinAnsi(ch)
    if (convertido === '') return 0
    if (convertido !== ch) {
        return [...convertido].reduce((total, c) => total + larguraCaracterePDF(c), 0)
    }
    if (LARGURA_POR_CARACTERE[ch] !== undefined) return LARGURA_POR_CARACTERE[ch]
    const base = ch.normalize('NFD')[0]
    if (LARGURA_POR_CARACTERE[base] !== undefined) return LARGURA_POR_CARACTERE[base]
    return 556
}

function larguraTextoPDF(texto, negrito){
    let total = 0
    for (const ch of paraWinAnsi(texto)) total += larguraCaracterePDF(ch)
    return total * (PDF_FONTE / 1000) * (negrito ? 1.03 : 1)
}

function pdfLiteral(texto){
    let saida = ''
    for (const ch of paraWinAnsi(texto)) {
        const b = ch.codePointAt(0)
        if (b === 40 || b === 41 || b === 92) saida += '\\' + ch
        else if (b >= 32 && b <= 126) saida += ch
        else if (b <= 255) saida += '\\' + b.toString(8).padStart(3, '0')
    }
    return `(${saida})`
}

function ehDestaque(segmento){
    return destacarVariaveis && segmento.tipo !== 'normal'
}
function larguraSegmentoPDF(segmento){
    return larguraTextoPDF(segmento.texto, ehDestaque(segmento))
}

function tokensDaLinhaPDF(segmentos){
    const tokens = []
    for (const segmento of segmentos) {
        const partes = segmento.texto.match(/\S+|\s+/g) ?? []
        for (const parte of partes) {
            if (/^\s+$/.test(parte)) {
                tokens.push({ espaco: true })
                continue
            }
            const item = { texto: parte, tipo: segmento.tipo }
            const ultimo = tokens[tokens.length - 1]
            if (ultimo && !ultimo.espaco) {
                ultimo.partes.push(item)
                ultimo.largura += larguraSegmentoPDF(item)
            } else {
                tokens.push({ partes: [item], largura: larguraSegmentoPDF(item) })
            }
        }
    }
    return tokens
}

function dividirPalavraPDF(token, larguraMaxima){
    const pedacos = []
    let atual = []
    let larguraAtual = 0
    for (const parte of token.partes) {
        for (const ch of paraWinAnsi(parte.texto)) {
            const w = larguraTextoPDF(ch, ehDestaque(parte))
            if (larguraAtual + w > larguraMaxima && atual.length > 0) {
                pedacos.push(atual)
                atual = []
                larguraAtual = 0
            }
            const ultimo = atual[atual.length - 1]
            if (ultimo && ultimo.tipo === parte.tipo) ultimo.texto += ch
            else atual.push({ texto: ch, tipo: parte.tipo })
            larguraAtual += w
        }
    }
    if (atual.length > 0) pedacos.push(atual)
    return pedacos.map(partes => ({
        partes,
        largura: partes.reduce((total, p) => total + larguraSegmentoPDF(p), 0)
    }))
}

function quebrarLinhaPDF(segmentos){
    const larguraMaxima = PDF_LARGURA - 2 * PDF_MARGEM
    const linhas = []
    let atual = []
    let larguraAtual = 0
    let espacoPendente = false
    const fecharLinha = () => {
        if (atual.length > 0) linhas.push(atual)
        atual = []
        larguraAtual = 0
        espacoPendente = false
    }

    for (const token of tokensDaLinhaPDF(segmentos)) {
        if (token.espaco) {
            if (atual.length > 0) espacoPendente = true
            continue
        }
        if (token.largura > larguraMaxima) {
            fecharLinha()
            const pedacos = dividirPalavraPDF(token, larguraMaxima)
            pedacos.forEach((pedaco, i) => {
                if (i < pedacos.length - 1) linhas.push(pedaco.partes)
                else { atual = pedaco.partes; larguraAtual = pedaco.largura }
            })
            espacoPendente = false
            continue
        }
        const espaco = atual.length > 0 && espacoPendente ? larguraTextoPDF(' ', false) : 0
        if (larguraAtual + espaco + token.largura <= larguraMaxima) {
            if (espaco > 0) atual.push({ texto: ' ', tipo: 'normal' })
            atual.push(...token.partes)
            larguraAtual += espaco + token.largura
        } else {
            fecharLinha()
            atual.push(...token.partes)
            larguraAtual = token.largura
        }
        espacoPendente = false
    }
    fecharLinha()
    return linhas.length > 0 ? linhas : [[]]
}

function montarPaginasPDF(amigoSecreto, desafio){
    const paginas = []
    let pagina = []
    let y = 692
    const novaPagina = () => { paginas.push(pagina); pagina = []; y = 756 }
    const adicionarLinha = (runs) => {
        if (y < 64) novaPagina()
        pagina.push({ runs, y })
        y -= PDF_ENTRELINHA
    }

    modeloMensagem.split(/\n\s*\n/).forEach((paragrafoModelo, indiceParagrafo) => {
        if (indiceParagrafo > 0) y -= 10
        for (const linhaModelo of paragrafoModelo.split('\n')) {
            const segmentos = segmentosDoTexto(linhaModelo, amigoSecreto, desafio)
            for (const linha of quebrarLinhaPDF(segmentos)) adicionarLinha(linha)
        }
    })
    paginas.push(pagina)
    return paginas
}

function conteudoPaginaPDF(pagina, numeroPagina){
    const ops = []
    const fmt = n => Math.round(n * 100) / 100

    if (numeroPagina === 0) {
        // Ícone oficial (criptoicon) desenhado pixel a pixel sobre um azulejo claro
        const escala = 2, tamanho = 32 * escala
        const x0 = PDF_LARGURA / 2 - tamanho / 2, topo = 790
        ops.push('0.933 0.949 0.984 rg')
        ops.push(`${fmt(x0)} ${topo - tamanho} ${tamanho} ${tamanho} re f`)
        let corAtual = null
        CRIPTOICON_PIXELS.forEach((linhaPixels, py) => {
            for (let px = 0; px < linhaPixels.length; px++) {
                const pixel = linhaPixels[px]
                if (pixel === '.') continue
                const cor = pixel === '#' ? '0 0 0 rg' : '1 1 1 rg'
                if (cor !== corAtual) { ops.push(cor); corAtual = cor }
                ops.push(`${fmt(x0 + px * escala)} ${fmt(topo - (py + 1) * escala)} ${escala} ${escala} re f`)
            }
        })
    }

    for (const linha of pagina) {
        let x = (PDF_LARGURA - linha.runs.reduce((t, s) => t + larguraSegmentoPDF(s), 0)) / 2
        for (const segmento of linha.runs) {
            if (segmento.texto === '') continue
            const destaque = ehDestaque(segmento)
            const cor = destaque && segmento.tipo === 'amigo' ? '0.969 0.718 0.012'
                : destaque && segmento.tipo === 'desafio' ? '0.09 0.788 0.541'
                : '0.13 0.16 0.22'
            ops.push(`${cor} rg`)
            ops.push(`BT ${destaque ? '/F2' : '/F1'} ${PDF_FONTE} Tf 1 0 0 1 ${fmt(x)} ${linha.y} Tm ${pdfLiteral(segmento.texto)} Tj ET`)
            x += larguraSegmentoPDF(segmento)
        }
    }

    const rodape = 'CRIPTO AMIGO'
    const larguraRodape = larguraTextoPDF(rodape, false) * 9 / PDF_FONTE
    ops.push('0.55 0.6 0.68 rg')
    ops.push(`BT /F1 9 Tf 1 0 0 1 ${fmt((PDF_LARGURA - larguraRodape) / 2)} 36 Tm ${pdfLiteral(rodape)} Tj ET`)

    return ops.join('\n')
}

function montarPDFDoArquivo(index){
    const amigoSecreto = escolhidos.get(index) ?? ''
    const desafio = escoDesafios.get(amigoSecreto) ?? ''
    const paginas = montarPaginasPDF(amigoSecreto, desafio)

    const objetos = []
    const adicionarObjeto = corpo => { objetos.push(corpo); return objetos.length }
    const catalogo = adicionarObjeto('')
    const paginasObj = adicionarObjeto('')
    const fonteNormal = adicionarObjeto('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
    const fonteNegrito = adicionarObjeto('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')

    const paginaObjs = paginas.map((pagina, i) => {
        const conteudo = conteudoPaginaPDF(pagina, i)
        const conteudoObj = adicionarObjeto(`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`)
        return adicionarObjeto(`<< /Type /Page /Parent ${paginasObj} 0 R /MediaBox [0 0 ${PDF_LARGURA} ${PDF_ALTURA}] /Resources << /Font << /F1 ${fonteNormal} 0 R /F2 ${fonteNegrito} 0 R >> >> /Contents ${conteudoObj} 0 R >>`)
    })
    const infoObj = adicionarObjeto('<< /Title (Seu Cripto Amigo) /Creator (Cripto Amigo) >>')

    objetos[catalogo - 1] = `<< /Type /Catalog /Pages ${paginasObj} 0 R >>`
    objetos[paginasObj - 1] = `<< /Type /Pages /Kids [${paginaObjs.map(n => `${n} 0 R`).join(' ')}] /Count ${paginaObjs.length} >>`

    let pdf = '%PDF-1.4\n'
    const deslocamentos = [0]
    objetos.forEach((corpo, i) => {
        deslocamentos[i + 1] = pdf.length
        pdf += `${i + 1} 0 obj\n${corpo}\nendobj\n`
    })
    const inicioXref = pdf.length
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`
    for (let i = 1; i <= objetos.length; i++) {
        pdf += `${String(deslocamentos[i]).padStart(10, '0')} 00000 n \n`
    }
    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root ${catalogo} 0 R /Info ${infoObj} 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`
    return pdf
}

// ---------- Editor da mensagem (modal flutuante + menu lateral de desafios) ----------
let ultimoFoco = null

function atualizarPrevia(){
    if (!previaMensagem || !mensagemModelo) return
    let amigo = 'Fulano'
    let desafio = desafiosRascunho[0]
    if (escolhidos.size > 0) {
        const recebedor = escolhidos.values().next().value
        amigo = recebedor
        desafio = escoDesafios.get(recebedor)
    }
    const destacarNaPrevia = destacarCheckbox?.checked ?? destacarVariaveis
    if (destacarNaPrevia) {
        previaMensagem.innerHTML = segmentosDoTexto(mensagemModelo.value, amigo, desafio)
            .map(segmento => {
                const escapado = escaparHTML(segmento.texto)
                if (segmento.tipo === 'amigo') return `<strong class="destaque-amigo">${escapado}</strong>`
                if (segmento.tipo === 'desafio') return `<strong class="destaque-desafio">${escapado}</strong>`
                return escapado
            })
            .join('')
            .replaceAll('\n', '<br>')
    } else {
        previaMensagem.textContent = renderizarMensagem(mensagemModelo.value, amigo, desafio)
    }
}

function renderizarDesafios(){
    if (!listaDesafios) return
    listaDesafios.replaceChildren()
    desafiosRascunho.forEach((desafio, indice) => {
        const item = document.createElement('li')
        const rotulo = document.createElement('span')
        rotulo.textContent = desafio
        const remover = document.createElement('button')
        remover.type = 'button'
        remover.className = 'remove-desafio'
        remover.textContent = '×'
        remover.setAttribute('aria-label', `Remover desafio ${desafio}`)
        remover.addEventListener('click', () => removerDesafio(indice))
        item.appendChild(rotulo)
        item.appendChild(remover)
        listaDesafios.appendChild(item)
    })
}

function removerDesafio(indice){
    if (desafiosRascunho.length <= 1) {
        if (desafioFeedback) desafioFeedback.textContent = 'Mantenha pelo menos um desafio no sorteio.'
        return
    }
    desafiosRascunho.splice(indice, 1)
    if (desafioFeedback) desafioFeedback.textContent = ''
    renderizarDesafios()
    atualizarPrevia()
}

function adicionarDesafioAoRascunho(event){
    if (event) event.preventDefault()
    const valor = novoDesafio?.value.trim() ?? ''
    if (valor === '') {
        if (desafioFeedback) desafioFeedback.textContent = 'Digite um desafio antes de adicionar.'
        novoDesafio?.focus()
        return
    }
    const jaExiste = desafiosRascunho.some(d => d.toLowerCase() === valor.toLowerCase())
    if (jaExiste) {
        if (desafioFeedback) desafioFeedback.textContent = `"${valor}" já está na lista.`
        novoDesafio?.focus()
        return
    }
    desafiosRascunho.push(valor)
    novoDesafio.value = ''
    if (desafioFeedback) desafioFeedback.textContent = ''
    renderizarDesafios()
    atualizarPrevia()
    novoDesafio.focus()
}

function inserirNoTexto(texto){
    if (!mensagemModelo) return
    // Captura a posição antes do foco para inserir onde o cursor estava
    const inicio = typeof mensagemModelo.selectionStart === 'number'
        ? mensagemModelo.selectionStart
        : mensagemModelo.value.length
    const fim = typeof mensagemModelo.selectionEnd === 'number'
        ? mensagemModelo.selectionEnd
        : inicio
    mensagemModelo.focus({ preventScroll: true })
    mensagemModelo.value =
        mensagemModelo.value.slice(0, inicio) + texto + mensagemModelo.value.slice(fim)
    const posicao = inicio + texto.length
    try { mensagemModelo.setSelectionRange(posicao, posicao) } catch { /* seleção indisponível */ }
    atualizarPrevia()
}

function atualizarSeletorFormato(){
    if (botaoFormatoHtml) {
        botaoFormatoHtml.classList.toggle('ativo', formatoRascunho === 'html')
        botaoFormatoHtml.setAttribute('aria-pressed', String(formatoRascunho === 'html'))
    }
    if (botaoFormatoPdf) {
        botaoFormatoPdf.classList.toggle('ativo', formatoRascunho === 'pdf')
        botaoFormatoPdf.setAttribute('aria-pressed', String(formatoRascunho === 'pdf'))
    }
}

function abrirEditor(){
    if (!editorModal) return
    ultimoFoco = document.activeElement
    // Edita num rascunho: Cancelar/Esc descarta, Salvar persiste
    desafiosRascunho = [...desafios]
    if (mensagemModelo) mensagemModelo.value = modeloMensagem
    formatoRascunho = formatoArquivo
    atualizarSeletorFormato()
    if (destacarCheckbox) destacarCheckbox.checked = destacarVariaveis
    if (desafioFeedback) desafioFeedback.textContent = ''
    renderizarDesafios()
    atualizarPrevia()
    editorModal.hidden = false
    document.body?.classList.add('modal-aberto')
    // Foco no fechar (sem rolar): não esconde os botões de inserir no mobile
    if (botaoFecharEditor) botaoFecharEditor.focus({ preventScroll: true })
    else mensagemModelo?.focus({ preventScroll: true })
}

function fecharEditor(){
    if (!editorModal || editorModal.hidden) return
    editorModal.hidden = true
    document.body?.classList.remove('modal-aberto')
    const destino = ultimoFoco && document.contains?.(ultimoFoco) ? ultimoFoco : botaoAbrirEditor
    destino?.focus?.()
}

function salvarEditor(){
    const texto = mensagemModelo?.value ?? ''
    if (texto.trim() === '') {
        if (desafioFeedback) desafioFeedback.textContent = 'Escreva um texto antes de salvar.'
        mensagemModelo?.focus()
        return
    }
    if (desafiosRascunho.length === 0) {
        if (desafioFeedback) desafioFeedback.textContent = 'Adicione pelo menos um desafio.'
        return
    }
    modeloMensagem = texto
    desafios = [...desafiosRascunho]
    formatoArquivo = formatoRascunho
    destacarVariaveis = destacarCheckbox?.checked ?? destacarVariaveis
    gravarConfig(CHAVE_MODELO, modeloMensagem)
    gravarConfig(CHAVE_DESAFIOS, JSON.stringify(desafios))
    gravarConfig(CHAVE_FORMATO, formatoArquivo)
    gravarConfig(CHAVE_DESTAQUE, String(destacarVariaveis))
    fecharEditor()
    if (feedback) feedback.textContent = 'Mensagem e desafios atualizados.'
}

if (botaoAbrirEditor) botaoAbrirEditor.addEventListener('click', abrirEditor)
if (botaoFecharEditor) botaoFecharEditor.addEventListener('click', fecharEditor)
if (cancelarEditor) cancelarEditor.addEventListener('click', fecharEditor)
if (modalBackdrop) modalBackdrop.addEventListener('click', fecharEditor)
if (botaoSalvarEditor) botaoSalvarEditor.addEventListener('click', salvarEditor)
if (inserirAmigoSecreto) inserirAmigoSecreto.addEventListener('click', () => inserirNoTexto('(amigo secreto)'))
if (inserirDesafio) inserirDesafio.addEventListener('click', () => inserirNoTexto('(desafio)'))
if (formDesafio) formDesafio.addEventListener('submit', adicionarDesafioAoRascunho)
if (mensagemModelo) mensagemModelo.addEventListener('input', atualizarPrevia)
if (destacarCheckbox) destacarCheckbox.addEventListener('change', atualizarPrevia)
if (botaoFormatoHtml) botaoFormatoHtml.addEventListener('click', () => { formatoRascunho = 'html'; atualizarSeletorFormato() })
if (botaoFormatoPdf) botaoFormatoPdf.addEventListener('click', () => { formatoRascunho = 'pdf'; atualizarSeletorFormato() })

document.addEventListener('keydown', (event) => {
    if (!editorModal || editorModal.hidden) return
    if (event.key === 'Escape') {
        fecharEditor()
        return
    }
    if (event.key !== 'Tab') return
    // Mantém o foco dentro do modal
    const focaveis = [...editorModal.querySelectorAll('button, textarea, input')]
        .filter(el => !el.disabled)
    if (focaveis.length === 0) return
    const primeiro = focaveis[0]
    const ultimo = focaveis[focaveis.length - 1]
    if (event.shiftKey && document.activeElement === primeiro) {
        event.preventDefault()
        ultimo.focus()
    } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault()
        primeiro.focus()
    }
})

function baixarBlob(blob, nomeArquivo){
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = nomeArquivo
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}

function extensaoArquivo(){
    return formatoArquivo === 'pdf' ? 'pdf' : 'html'
}

function downloadArchive(index){
    if (formatoArquivo === 'pdf') {
        baixarBlob(
            new Blob([montarPDFDoArquivo(index)], { type: 'application/pdf' }),
            `${index}.pdf`
        )
    } else {
        baixarBlob(
            new Blob([htmlDoArquivo(index)], { type: 'text/html;charset=utf-8' }),
            `${index}.html`
        )
    }
}

// ---------- "Baixar todos": gera um .zip com um arquivo por pessoa (HTML ou PDF) ----------
// ZIP (método STORE, sem biblioteca externa) montado na mão,
// para funcionar também offline no PWA.
const zipEncoder = new TextEncoder()
const CRC32_TABLE = (() => {
    const table = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
        let c = n
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
        table[n] = c >>> 0
    }
    return table
})()

function crc32(bytes){
    let crc = 0xffffffff
    for (let i = 0; i < bytes.length; i++) {
        crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
    }
    return (crc ^ 0xffffffff) >>> 0
}

function montarZip(arquivos){
    const partes = []
    const diretorio = []
    let deslocamento = 0

    const agora = new Date()
    const horaDos = ((agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1)) & 0xffff
    const anoDos = Math.max(0, Math.min(127, agora.getFullYear() - 1980))
    const dataDos = (anoDos << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate()

    for (const arquivo of arquivos) {
        const dados = zipEncoder.encode(arquivo.conteudo)
        const nomeBytes = zipEncoder.encode(arquivo.nome)
        const crc = crc32(dados)

        const cabecalhoLocal = new ArrayBuffer(30)
        const local = new DataView(cabecalhoLocal)
        local.setUint32(0, 0x04034b50, true)
        local.setUint16(4, 20, true)
        local.setUint16(6, 0x0800, true) // nome em UTF-8 (acentos ok)
        local.setUint16(8, 0, true)      // método 0 = STORE
        local.setUint16(10, horaDos, true)
        local.setUint16(12, dataDos, true)
        local.setUint32(14, crc, true)
        local.setUint32(18, dados.length, true)
        local.setUint32(22, dados.length, true)
        local.setUint16(26, nomeBytes.length, true)
        partes.push(new Uint8Array(cabecalhoLocal), nomeBytes, dados)

        const cabecalhoCentral = new ArrayBuffer(46)
        const central = new DataView(cabecalhoCentral)
        central.setUint32(0, 0x02014b50, true)
        central.setUint16(4, (3 << 8) | 20, true) // feito por Unix, versão 2.0
        central.setUint16(6, 20, true)
        central.setUint16(8, 0x0800, true)
        central.setUint16(10, 0, true)
        central.setUint16(12, horaDos, true)
        central.setUint16(14, dataDos, true)
        central.setUint32(16, crc, true)
        central.setUint32(20, dados.length, true)
        central.setUint32(24, dados.length, true)
        central.setUint16(28, nomeBytes.length, true)
        central.setUint32(38, 0x81a40000, true) // arquivo regular, permissão 644
        central.setUint32(42, deslocamento, true)
        diretorio.push(new Uint8Array(cabecalhoCentral), nomeBytes)

        deslocamento += 30 + nomeBytes.length + dados.length
    }

    const inicioDiretorio = deslocamento
    const tamanhoDiretorio = diretorio.reduce((total, parte) => total + parte.length, 0)

    const fim = new ArrayBuffer(22)
    const final = new DataView(fim)
    final.setUint32(0, 0x06054b50, true)
    final.setUint16(8, arquivos.length, true)
    final.setUint16(10, arquivos.length, true)
    final.setUint32(12, tamanhoDiretorio, true)
    final.setUint32(16, inicioDiretorio, true)

    return new Blob([...partes, ...diretorio, new Uint8Array(fim)], { type: 'application/zip' })
}

function nomeArquivoDownload(nomeParticipante, usados){
    let base = nomeParticipante
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '-')
        .replace(/[. ]+$/, '')
        .trim()
    if (base === '') base = 'participante'
    base = [...base].slice(0, 80).join('')

    const extensao = extensaoArquivo()
    let candidato = `${base}.${extensao}`
    let numero = 2
    while (usados.has(candidato.toLocaleLowerCase('pt-BR'))) {
        candidato = `${base} (${numero}).${extensao}`
        numero++
    }
    usados.add(candidato.toLocaleLowerCase('pt-BR'))
    return candidato
}

function downloadAllArchives(){
    if (escolhidos.size === 0) {
        if (feedback) feedback.textContent = 'Sorteie primeiro para baixar todos os arquivos.'
        return
    }
    const usados = new Set()
    const arquivos = [...escolhidos.keys()].map((nomeParticipante) => ({
        nome: nomeArquivoDownload(nomeParticipante, usados),
        conteudo: formatoArquivo === 'pdf'
            ? montarPDFDoArquivo(nomeParticipante)
            : htmlDoArquivo(nomeParticipante)
    }))
    baixarBlob(montarZip(arquivos), 'cripto-amigo.zip')
    if (feedback) feedback.textContent = `Todos os ${arquivos.length} arquivos foram baixados em um único .zip.`
}
sorteio.addEventListener('click', ()=>{
    if (nomesL.size<=1) {
        if (feedback) feedback.textContent = 'Adicione pelo menos 2 nomes para sortear.'
        nome.focus()
        return
    }
    sortear()
    gerar_links()
    if (feedback) feedback.textContent = 'Sorteio feito! Toque no seu nome ou em "Baixar todos" para baixar os arquivos secretos.'
})

atualizarContador()

// ---------- PWA: service worker (funciona offline depois do 1º carregamento) ----------
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {})
    })
}

// ---------- PWA: botão de instalação ----------
let promptInstalacao = null
let botaoInstalar = document.getElementById('instalar')
window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    promptInstalacao = event
    if (botaoInstalar) botaoInstalar.hidden = false
})
if (botaoInstalar) {
    botaoInstalar.addEventListener('click', async () => {
        if (!promptInstalacao) return
        promptInstalacao.prompt()
        await promptInstalacao.userChoice
        promptInstalacao = null
        botaoInstalar.hidden = true
    })
}
window.addEventListener('appinstalled', () => {
    promptInstalacao = null
    if (botaoInstalar) botaoInstalar.hidden = true
})
