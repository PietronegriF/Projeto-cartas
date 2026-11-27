// Super Trunfo — todos os dados (cartas, atributos e imagens) vêm do cartas.json

let dados = { verso: "", atributos: [], cartas: [] };

let monteJogador = [];
let monteComputador = [];
let monteEmpate = [];

let vez = "jogador";          // quem escolhe o atributo da rodada
let rodada = null;            // { cartaJogador, cartaComputador, atributo, vencedor, motivo }
let fimDeJogo = false;

async function carregarCartas() {
    try {
        const resposta = await fetch("./cartas.json");

        if (!resposta.ok) {
            throw new Error("Erro ao carregar o JSON.");
        }

        dados = await resposta.json();

        iniciarJogo();
    } catch (erro) {
        console.error(erro);

        document.getElementById("vez").textContent =
            "Não foi possível carregar as cartas.";
    }
}

function embaralhar(lista) {
    const copia = lista.slice();

    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }

    return copia;
}

function iniciarJogo() {
    const baralho = embaralhar(dados.cartas);
    const metade = Math.floor(baralho.length / 2);

    monteJogador = baralho.slice(0, metade);
    monteComputador = baralho.slice(metade, metade * 2);
    monteEmpate = [];

    vez = "jogador";
    rodada = null;
    fimDeJogo = false;

    novaRodada();
}

function nomeAtributo(chave) {
    const atributo = dados.atributos.find(function (a) {
        return a.chave === chave;
    });

    return atributo ? atributo.nome : chave;
}

function criarImagem(carta) {
    const imagem = document.createElement("img");
    imagem.src = carta.imagem;
    imagem.alt = carta.nome;

    // Se o caminho do JSON estiver errado, mostra um aviso em vez de imagem quebrada
    imagem.addEventListener("error", function () {
        imagem.removeAttribute("src");
        imagem.alt = "Imagem não encontrada: " + carta.imagem;
    });

    return imagem;
}

// Monta a carta. Se "podeEscolher" for true, os atributos viram botões.
function criarCarta(carta, podeEscolher, classeResultado) {
    const div = document.createElement("div");
    div.className = "carta " + (classeResultado || "");

    if (carta.superTrunfo) {
        div.innerHTML += '<span class="etiqueta">SUPER TRUNFO</span> ';
    }

    if (carta.classeA) {
        div.innerHTML += '<span class="etiqueta classeA">CLASSE A</span>';
    }

    const titulo = document.createElement("h2");
    titulo.textContent = carta.nome;

    div.appendChild(titulo);
    div.appendChild(criarImagem(carta));

    dados.atributos.forEach(function (atributo) {
        const elemento = document.createElement(podeEscolher ? "button" : "div");

        elemento.className = "atributo";
        elemento.innerHTML =
            "<span>" + atributo.nome + "</span><strong>" + carta[atributo.chave] + "</strong>";

        if (rodada && rodada.atributo === atributo.chave) {
            elemento.classList.add("escolhido");
        }

        if (podeEscolher) {
            elemento.addEventListener("click", function () {
                escolherAtributo(atributo.chave);
            });
        }

        div.appendChild(elemento);
    });

    return div;
}

function criarVerso() {
    const div = document.createElement("div");
    div.className = "carta verso";

    const imagem = document.createElement("img");
    imagem.src = dados.verso;
    imagem.alt = "Carta virada";

    div.appendChild(imagem);

    return div;
}

function atualizarContadores() {
    document.getElementById("qtdJogador").textContent =
        monteJogador.length + (rodada ? 1 : 0);
    document.getElementById("qtdComputador").textContent =
        monteComputador.length + (rodada ? 1 : 0);
    document.getElementById("qtdEmpate").textContent = monteEmpate.length;
}

function desenhar() {
    const slotJogador = document.getElementById("cartaJogador");
    const slotComputador = document.getElementById("cartaComputador");

    slotJogador.innerHTML = "";
    slotComputador.innerHTML = "";

    atualizarContadores();

    if (fimDeJogo) {
        return;
    }

    if (!rodada) {
        return;
    }

    const resolvida = rodada.atributo !== null;

    const classeJogador = !resolvida ? "" :
        rodada.vencedor === "jogador" ? "vencedora" :
        rodada.vencedor === "computador" ? "perdedora" : "empate";

    const classeComputador = !resolvida ? "" :
        rodada.vencedor === "computador" ? "vencedora" :
        rodada.vencedor === "jogador" ? "perdedora" : "empate";

    const podeEscolher = !resolvida && vez === "jogador";

    slotJogador.appendChild(
        criarCarta(rodada.cartaJogador, podeEscolher, classeJogador)
    );

    // A carta do computador só é revelada depois que o atributo é escolhido
    if (resolvida) {
        slotComputador.appendChild(
            criarCarta(rodada.cartaComputador, false, classeComputador)
        );
    } else {
        slotComputador.appendChild(criarVerso());
    }
}

function novaRodada() {
    document.getElementById("proxima").hidden = true;
    document.getElementById("resultado").textContent = "";

    rodada = {
        cartaJogador: monteJogador.shift(),
        cartaComputador: monteComputador.shift(),
        atributo: null,
        vencedor: null,
        motivo: ""
    };

    desenhar();

    if (vez === "jogador") {
        document.getElementById("vez").textContent =
            "Sua vez! Escolha um atributo da sua carta.";
    } else {
        document.getElementById("vez").textContent =
            "Vez do computador! Ele está escolhendo um atributo...";

        // O bot escolhe um atributo aleatório
        setTimeout(function () {
            const sorteio = Math.floor(Math.random() * dados.atributos.length);
            escolherAtributo(dados.atributos[sorteio].chave);
        }, 1500);
    }
}

// Regra do Super Trunfo: vence tudo, exceto a carta de Classe A
function compararCartas(a, b, chave) {
    if (a.superTrunfo && b.classeA) {
        return { vencedor: "computador", motivo: "A carta Classe A vence o Super Trunfo!" };
    }
    if (b.superTrunfo && a.classeA) {
        return { vencedor: "jogador", motivo: "A carta Classe A vence o Super Trunfo!" };
    }
    if (a.superTrunfo) {
        return { vencedor: "jogador", motivo: "Super Trunfo vence qualquer carta!" };
    }
    if (b.superTrunfo) {
        return { vencedor: "computador", motivo: "Super Trunfo vence qualquer carta!" };
    }

    if (a[chave] > b[chave]) {
        return { vencedor: "jogador", motivo: "" };
    }
    if (a[chave] < b[chave]) {
        return { vencedor: "computador", motivo: "" };
    }

    return { vencedor: "empate", motivo: "" };
}

function escolherAtributo(chave) {
    if (!rodada || rodada.atributo !== null || fimDeJogo) {
        return;
    }

    const quemEscolheu = vez;
    const resultado = compararCartas(rodada.cartaJogador, rodada.cartaComputador, chave);

    rodada.atributo = chave;
    rodada.vencedor = resultado.vencedor;
    rodada.motivo = resultado.motivo;

    let mensagem =
        (quemEscolheu === "jogador" ? "Você escolheu " : "O computador escolheu ") +
        nomeAtributo(chave) + ".\n" +
        rodada.cartaJogador.nome + ": " + rodada.cartaJogador[chave] + "  x  " +
        rodada.cartaComputador.nome + ": " + rodada.cartaComputador[chave] + "\n";

    if (rodada.motivo) {
        mensagem += rodada.motivo + "\n";
    }

    if (resultado.vencedor === "jogador") {
        mensagem += "Você venceu a rodada!";
    } else if (resultado.vencedor === "computador") {
        mensagem += "O computador venceu a rodada!";
    } else {
        mensagem += "Empate! As cartas vão para o monte de empate.";
    }

    document.getElementById("resultado").textContent = mensagem;
    document.getElementById("vez").textContent =
        "Atributo da rodada: " + nomeAtributo(chave);

    desenhar();

    document.getElementById("proxima").hidden = false;
}

function proximaRodada() {
    if (!rodada || rodada.atributo === null) {
        return;
    }

    const jogadas = [rodada.cartaJogador, rodada.cartaComputador];

    if (rodada.vencedor === "jogador") {
        monteJogador.push(...jogadas, ...monteEmpate);
        monteEmpate = [];
        vez = "jogador";
    } else if (rodada.vencedor === "computador") {
        monteComputador.push(...jogadas, ...monteEmpate);
        monteEmpate = [];
        vez = "computador";
    } else {
        // Empate: quem escolheu continua escolhendo
        monteEmpate.push(...jogadas);
    }

    rodada = null;

    if (monteJogador.length === 0 || monteComputador.length === 0) {
        terminarJogo();
        return;
    }

    novaRodada();
}

function terminarJogo() {
    fimDeJogo = true;

    document.getElementById("proxima").hidden = true;
    desenhar();

    let mensagem;

    if (monteJogador.length === 0 && monteComputador.length === 0) {
        mensagem = "Fim de jogo: empate geral!";
    } else if (monteComputador.length === 0) {
        mensagem = "Parabéns! Você ficou com todas as cartas e venceu o jogo!";
    } else {
        mensagem = "O computador ficou com todas as cartas. Você perdeu!";
    }

    document.getElementById("vez").textContent = "Fim de jogo";
    document.getElementById("resultado").textContent =
        mensagem + "\nClique em Reiniciar para jogar de novo.";
}

document.getElementById("proxima").addEventListener("click", proximaRodada);
document.getElementById("reiniciar").addEventListener("click", iniciarJogo);

carregarCartas();
