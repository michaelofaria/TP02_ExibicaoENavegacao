const API_HISTORICOS = "http://localhost:3000/lugaresHistoricos";
const API_CATEGORIAS = "http://localhost:3000/categorias";
const LIMITE_PAYLOAD_BYTES = 102400;

const CATEGORIAS_PADRAO = [
    "Turismo Cultural",
    "Gastronomia e Cultura",
    "Patrimônio Cultural",
    "Esporte e Entretenimento",
    "Natureza e Lazer",
    "Artesanato e Cultura",
    "Natureza e Turismo"
];

const formulario = document.getElementById("formHistorico");
const mensagem = document.getElementById("mensagem");
const listaHistoricos = document.getElementById("listaHistoricos");
const selectCategoria = document.getElementById("categoria");
const selectPrincipalHistorico = document.getElementById("imagemPrincipalHistorico");
const btnSubmitHistorico = document.getElementById("btnSubmitHistorico");

const inputImagemAntiga = document.getElementById("imagemAntiga");
const inputImagemAtual = document.getElementById("imagemAtual");
const previewImagemAntiga = document.getElementById("previewImagemAntiga");
const previewImagemAtual = document.getElementById("previewImagemAtual");

let historicoEditando = null;
let imagemAntigaBase64 = "";
let imagemAtualBase64 = "";
let imagemAntigaEdicao = "";
let imagemAtualEdicao = "";

/* ==========================
   VERIFICAR ADMINISTRADOR
========================== */
function verificarAdministrador() {
    const usuarioSalvo = sessionStorage.getItem("usuarioLogado");

    if (!usuarioSalvo) {
        alert("Faça login para acessar esta página.");
        window.location.href = "login.html";
        return null;
    }

    try {
        const usuario = JSON.parse(usuarioSalvo);

        if (usuario.admin !== true) {
            alert("Acesso permitido somente para administradores.");
            window.location.href = "index.html";
            return null;
        }

        return usuario;
    } catch (erro) {
        console.error("Erro ao verificar usuário:", erro);
        sessionStorage.removeItem("usuarioLogado");
        window.location.href = "login.html";
        return null;
    }
}

/* ==========================
   MENU DROPDOWN DO USUÁRIO
========================== */
function renderizarMenuHistorico(usuario) {
    const areaUsuario = document.getElementById("areaUsuarioHistorico");
    if (!areaUsuario || !usuario) return;

    areaUsuario.innerHTML = `
        <a class="nav-link dropdown-toggle fw-semibold" href="#" role="button"
           data-bs-toggle="dropdown" aria-expanded="false">
            Olá, ${usuario.nome}
        </a>
        <ul class="dropdown-menu dropdown-menu-end">
            <li><a class="dropdown-item" href="favoritos.html">★ Meus Favoritos</a></li>
            <li><a class="dropdown-item" href="cadastro_lugares.html">Cadastrar lugar</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item text-danger" href="#" id="btnSairMenu">Sair</a></li>
        </ul>
    `;

    document.getElementById("btnSairMenu")?.addEventListener("click", function (event) {
        event.preventDefault();
        sessionStorage.removeItem("usuarioLogado");
        window.location.href = "index.html";
    });
}

/* ==========================
   COMPRESSÃO E PRÉ-VISUALIZAÇÃO
========================== */
function comprimirDataUrl(dataUrl, maxLargura = 320, qualidade = 0.4) {
    return new Promise((resolve, reject) => {
        if (!dataUrl || !String(dataUrl).startsWith("data:image")) {
            resolve(dataUrl || "");
            return;
        }

        const img = new Image();

        img.onload = function () {
            let largura = img.width;
            let altura = img.height;

            if (largura > maxLargura) {
                altura = Math.round((altura * maxLargura) / largura);
                largura = maxLargura;
            }

            const canvas = document.createElement("canvas");
            canvas.width = largura;
            canvas.height = altura;

            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, largura, altura);

            resolve(canvas.toDataURL("image/jpeg", qualidade));
        };

        img.onerror = function () {
            reject(new Error("Não foi possível processar a imagem selecionada."));
        };

        img.src = dataUrl;
    });
}

function lerArquivoComprimido(file, maxLargura = 320, qualidade = 0.4) {
    return new Promise((resolve, reject) => {
        if (!file) {
            reject(new Error("Nenhum arquivo selecionado."));
            return;
        }

        const reader = new FileReader();

        reader.onload = async function (eventoReader) {
            try {
                const comprimida = await comprimirDataUrl(
                    eventoReader.target.result,
                    maxLargura,
                    qualidade
                );
                resolve(comprimida);
            } catch (erro) {
                reject(erro);
            }
        };

        reader.onerror = function () {
            reject(new Error("Erro ao ler o arquivo de imagem."));
        };

        reader.readAsDataURL(file);
    });
}

function atualizarPreview(imgElement, src) {
    if (!imgElement) return;
    if (src) {
        imgElement.src = src;
        imgElement.classList.remove("d-none");
    } else {
        imgElement.src = "";
        imgElement.classList.add("d-none");
    }
}

if (inputImagemAntiga) {
    inputImagemAntiga.addEventListener("change", async function () {
        const arquivo = this.files[0];
        if (!arquivo) {
            imagemAntigaBase64 = "";
            atualizarPreview(previewImagemAntiga, imagemAntigaEdicao);
            return;
        }

        try {
            imagemAntigaBase64 = await lerArquivoComprimido(arquivo, 320, 0.4);
            atualizarPreview(previewImagemAntiga, imagemAntigaBase64);
        } catch (erro) {
            console.error(erro);
        }
    });
}

if (inputImagemAtual) {
    inputImagemAtual.addEventListener("change", async function () {
        const arquivo = this.files[0];
        if (!arquivo) {
            imagemAtualBase64 = "";
            atualizarPreview(previewImagemAtual, imagemAtualEdicao);
            return;
        }

        try {
            imagemAtualBase64 = await lerArquivoComprimido(arquivo, 320, 0.4);
            atualizarPreview(previewImagemAtual, imagemAtualBase64);
        } catch (erro) {
            console.error(erro);
        }
    });
}

/* ==========================
   CARREGAR CATEGORIAS DO JSON
========================== */
async function carregarCategorias() {
    if (!selectCategoria) return;

    let categorias = [];

    try {
        const resposta = await fetch(API_CATEGORIAS);
        if (resposta.ok) {
            const dados = await resposta.json();
            categorias = Array.isArray(dados) ? dados : (dados.categorias || []);
        }
    } catch (erro) {
        console.warn("Usando categorias padrão locais:", erro);
    }

    if (!categorias.length) {
        categorias = CATEGORIAS_PADRAO;
    }

    selectCategoria.innerHTML = '<option value="">Selecione uma categoria</option>';

    categorias.forEach(cat => {
        const nomeCategoria = typeof cat === "string" ? cat : cat.nome;
        if (!nomeCategoria) return;

        const option = document.createElement("option");
        option.value = nomeCategoria;
        option.textContent = nomeCategoria;
        selectCategoria.appendChild(option);
    });
}

/* ==========================
   CADASTRAR / EDITAR HISTÓRICO
========================== */
const administrador = verificarAdministrador();

if (formulario) {
    formulario.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!administrador || !mensagem) return;

        const nome = document.getElementById("nome").value.trim();
        const categoria = document.getElementById("categoria").value.trim();
        const bairro = document.getElementById("bairro").value.trim();
        const endereco = document.getElementById("endereco").value.trim();
        const anoInauguracao = document.getElementById("anoInauguracao").value.trim();
        const periodoHistorico = document.getElementById("periodoHistorico").value.trim();
        const descricao = document.getElementById("descricao").value.trim();
        const contextoHistorico = document.getElementById("contextoHistorico").value.trim();
        const patrimonio = document.getElementById("patrimonio").value.trim();
        const escolhaPrincipal = selectPrincipalHistorico ? selectPrincipalHistorico.value : "antiga";

        let antigaFinal = imagemAntigaBase64 || imagemAntigaEdicao;
        let atualFinal = imagemAtualBase64 || imagemAtualEdicao;

        if (
            !nome || !categoria || !bairro || !endereco ||
            !anoInauguracao || !periodoHistorico || !descricao ||
            !contextoHistorico || !patrimonio ||
            !antigaFinal || !atualFinal
        ) {
            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    Preencha todos os campos obrigatórios e envie as fotos de Ontem e Hoje.
                </div>
            `;
            return;
        }

        const montarPayload = (imgAntiga, imgAtual) => ({
            nome,
            categoria,
            bairro,
            endereco,
            anoInauguracao,
            periodoHistorico,
            descricao,
            contextoHistorico,
            patrimonio,
            imagemAntiga: imgAntiga,
            imagemAtual: imgAtual,
            imagemPrincipal: escolhaPrincipal === "atual" ? imgAtual : imgAntiga
        });

        let payloadHistorico = montarPayload(antigaFinal, atualFinal);
        let corpoJson = JSON.stringify(payloadHistorico);
        let tamanhoBytes = new Blob([corpoJson]).size;

        if (tamanhoBytes > LIMITE_PAYLOAD_BYTES) {
            antigaFinal = await comprimirDataUrl(antigaFinal, 240, 0.3);
            atualFinal = await comprimirDataUrl(atualFinal, 240, 0.3);
            payloadHistorico = montarPayload(antigaFinal, atualFinal);
            corpoJson = JSON.stringify(payloadHistorico);
            tamanhoBytes = new Blob([corpoJson]).size;
        }

        if (tamanhoBytes > LIMITE_PAYLOAD_BYTES) {
            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    As imagens ocupam ${(tamanhoBytes / 1024).toFixed(1)} KB (limite: ${(LIMITE_PAYLOAD_BYTES / 1024).toFixed(0)} KB). Escolha imagens menores.
                </div>
            `;
            return;
        }

        if (btnSubmitHistorico) btnSubmitHistorico.disabled = true;

        try {
            const url = historicoEditando
                ? `${API_HISTORICOS}/${encodeURIComponent(historicoEditando)}`
                : API_HISTORICOS;
            const metodo = historicoEditando ? "PUT" : "POST";

            const resposta = await fetch(url, {
                method: metodo,
                headers: { "Content-Type": "application/json" },
                body: corpoJson
            });

            if (!resposta.ok) {
                const corpoErro = await resposta.text().catch(() => "");
                throw new Error(`HTTP ${resposta.status} (${resposta.statusText}) ${corpoErro}`);
            }

            mensagem.innerHTML = `
                <div class="alert alert-success">
                    ${historicoEditando
                        ? "Lugar histórico atualizado com sucesso!"
                        : "Lugar histórico cadastrado com sucesso!"}
                </div>
            `;

            formulario.reset();
            historicoEditando = null;
            imagemAntigaBase64 = "";
            imagemAtualBase64 = "";
            imagemAntigaEdicao = "";
            imagemAtualEdicao = "";

            if (selectPrincipalHistorico) selectPrincipalHistorico.value = "antiga";
            atualizarPreview(previewImagemAntiga, "");
            atualizarPreview(previewImagemAtual, "");

            if (btnSubmitHistorico) {
                btnSubmitHistorico.textContent = "Cadastrar lugar histórico";
            }

            await carregarHistoricos();
        } catch (erro) {
            console.error("Erro ao salvar lugar histórico:", erro);
            mensagem.innerHTML = `
                <div class="alert alert-danger">
                    <strong>Não foi possível salvar o lugar histórico:</strong> ${erro.message || "Verifique se o JSON Server está rodando em http://localhost:3000."}
                </div>
            `;
        } finally {
            if (btnSubmitHistorico) btnSubmitHistorico.disabled = false;
        }
    });
}

/* ==========================
   LISTAR LUGARES HISTÓRICOS
========================== */
async function carregarHistoricos() {
    if (!listaHistoricos) return;

    try {
        const response = await fetch(API_HISTORICOS);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const historicos = await response.json();
        listaHistoricos.innerHTML = "";

        if (!historicos.length) {
            listaHistoricos.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted">
                        Nenhum lugar histórico cadastrado até o momento.
                    </td>
                </tr>
            `;
            return;
        }

        historicos.forEach(item => {
            listaHistoricos.innerHTML += `
                <tr>
                    <td>${item.nome}</td>
                    <td>${item.anoInauguracao}</td>
                    <td>${item.categoria}</td>
                    <td>${item.bairro}</td>
                    <td>
                        <button class="btn btn-warning btn-sm me-1" onclick="editarHistorico('${item.id}')">
                            Editar
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="excluirHistorico('${item.id}')">
                            Excluir
                        </button>
                    </td>
                </tr>
            `;
        });
    } catch (erro) {
        console.error("Erro ao carregar lugares históricos:", erro);
    }
}

/* ==========================
   EXCLUIR LUGAR HISTÓRICO
========================== */
async function excluirHistorico(id) {
    if (!confirm("Deseja realmente excluir este lugar histórico?")) return;

    try {
        const resposta = await fetch(`${API_HISTORICOS}/${encodeURIComponent(id)}`, { method: "DELETE" });
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        await carregarHistoricos();
    } catch (erro) {
        console.error("Erro ao excluir:", erro);
    }
}

/* ==========================
   EDITAR LUGAR HISTÓRICO
========================== */
async function editarHistorico(id) {
    try {
        const response = await fetch(`${API_HISTORICOS}/${encodeURIComponent(id)}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const item = await response.json();

        historicoEditando = String(item.id ?? id);
        imagemAntigaBase64 = "";
        imagemAtualBase64 = "";
        imagemAntigaEdicao = item.imagemAntiga || "";
        imagemAtualEdicao = item.imagemAtual || "";

        document.getElementById("nome").value = item.nome || "";
        document.getElementById("categoria").value = item.categoria || "";
        document.getElementById("bairro").value = item.bairro || "";
        document.getElementById("endereco").value = item.endereco || "";
        document.getElementById("anoInauguracao").value = item.anoInauguracao || "";
        document.getElementById("periodoHistorico").value = item.periodoHistorico || "";
        document.getElementById("descricao").value = item.descricao || "";
        document.getElementById("contextoHistorico").value = item.contextoHistorico || "";
        document.getElementById("patrimonio").value = item.patrimonio || "";

        if (selectPrincipalHistorico) {
            selectPrincipalHistorico.value =
                item.imagemPrincipal && item.imagemPrincipal === item.imagemAtual ? "atual" : "antiga";
        }

        if (inputImagemAntiga) inputImagemAntiga.value = "";
        if (inputImagemAtual) inputImagemAtual.value = "";

        atualizarPreview(previewImagemAntiga, imagemAntigaEdicao);
        atualizarPreview(previewImagemAtual, imagemAtualEdicao);

        if (btnSubmitHistorico) {
            btnSubmitHistorico.textContent = "Salvar alterações";
        }

        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (erro) {
        console.error("Erro ao editar lugar histórico:", erro);
    }
}

/* ==========================
   INICIALIZAÇÃO
========================== */
if (administrador) {
    renderizarMenuHistorico(administrador);
}
carregarCategorias();
carregarHistoricos();