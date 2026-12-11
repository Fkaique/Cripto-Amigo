let nomes = document.getElementById('nomes')
let sorteio = document.getElementById('sorteio')
let adicionar = document.getElementById('adicionar')
let nome = document.getElementById('nome')
let feedback = document.getElementById('feedback')
let contador = document.getElementById('contador')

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
    let desafios = ['contrario', 'mimica', 'historia','desenho']
    escolhidos.forEach(e=>{
        let randomizando = Math.floor(Math.random() * desafios.length)
        escoDesafios.set(e,desafios[randomizando])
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
    baixarTodos.textContent = `Baixar todos (${arrayNomes.length} arquivos .txt)`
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
    return `🍫 Seu Amigo Doce é: ${escolhidos.get(index)}!\n\n🎁 Atenção: o valor do presente deve ser de, no mínimo, R$ 20,00 e, no máximo, R$ 30,00.\n\nCapriche na escolha e prepare um docinho especial! 🎄❤️`
}

function baixarBlob(blob, nomeArquivo){
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = nomeArquivo
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}

function downloadArchive(index){
    baixarBlob(new Blob([conteudoDoArquivo(index)]), `${index}.txt`)
}

// ---------- "Baixar todos": gera um .zip com um .txt por pessoa ----------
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

function nomeArquivoZip(nomeParticipante, usados){
    let base = nomeParticipante
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '-')
        .replace(/[. ]+$/, '')
        .trim()
    if (base === '') base = 'participante'
    base = [...base].slice(0, 80).join('')

    let candidato = `${base}.txt`
    let numero = 2
    while (usados.has(candidato.toLocaleLowerCase('pt-BR'))) {
        candidato = `${base} (${numero}).txt`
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
        nome: nomeArquivoZip(nomeParticipante, usados),
        conteudo: conteudoDoArquivo(nomeParticipante)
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
