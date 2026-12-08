const API_LUGARES = "http://localhost:3000/lugares";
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

const formulario = document.getElementById("formLugar");
const mensagem = document.getElementById("mensagem");
const listaLugares = document.getElementById("listaLugares");
const selectCategoria = document.getElementById("categoria");
const btnSubmitLugar = document.getElementById("btnSubmitLugar");
const selectPrincipalIndex = document.getElementById("imagemPrincipalIndex");

const inputsFoto = [
    document.getElementById("foto1"),
    document.getElementById("foto2"),
    document.getElementById("foto3"),
    document.getElementById("foto4")
];

const previewsFoto = [
    document.getElementById("previewFoto1"),
    document.getElementById("previewFoto2"),
    document.getElementById("previewFoto3"),
    document.getElementById("previewFoto4")
];

let lugarEditando = null;
let fotosNovasBase64 = ["", "", "", ""];
let fotosExistentesEdicao = ["", "", "", ""];
let titulosExistentesEdicao = ["", "", "", ""];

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
   ENCERRAR SESSÃO
========================== */
const btnSair = document.getElementById("btnSair");

if (btnSair) {
    btnSair.addEventListener("click", function (event) {
        event.preventDefault();
        sessionStorage.removeItem("usuarioLogado");
        window.location.href = "index.html";
    });
}

/* ==========================
   COMPRESSÃO E PRÉ-VISUALIZAÇÃO (4 FOTOS)
========================== */
function comprimirDataUrl(dataUrl, maxLargura = 240, qualidade = 0.32) {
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
            reject(new Error("Não foi possível processar uma das imagens selecionadas."));
        };

        img.src = dataUrl;
    });
}

function lerArquivoComprimido(file, maxLargura = 240, qualidade = 0.32) {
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

inputsFoto.forEach((input, idx) => {
    if (!input) return;
    input.addEventListener("change", async function () {
        const arquivo = this.files[0];
        if (!arquivo) {
            fotosNovasBase64[idx] = "";
            atualizarPreview(previewsFoto[idx], fotosExistentesEdicao[idx]);
            return;
        }

        try {
            fotosNovasBase64[idx] = await lerArquivoComprimido(arquivo, 240, 0.32);
            atualizarPreview(previewsFoto[idx], fotosNovasBase64[idx]);
        } catch (erro) {
            console.error(erro);
            if (mensagem) {
                mensagem.innerHTML = `
                    <div class="alert alert-warning">${erro.message}</div>
                `;
            }
        }
    });
});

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
   MONTAR PAYLOAD E CHECAR TAMANHO
========================== */
function montarPayloadLugar(dadosForm, fotosArray, indicePrincipal) {
    const imagemPrincipalFinal = fotosArray[indicePrincipal] || fotosArray[0];

    return {
        ...dadosForm,
        imagemPrincipal: imagemPrincipalFinal,
        fotos: fotosArray.map((img, i) => {
            const tituloBase = titulosExistentesEdicao[i] || `${dadosForm.nome} - Foto ${i + 1}`;
            const tituloFinal = i === indicePrincipal
                ? (tituloBase.includes("(Principal)") ? tituloBase : `${dadosForm.nome} (Principal)`)
                : tituloBase.replace(" (Principal)", "");

            return {
                id: i + 1,
                titulo: tituloFinal,
                imagem: img
            };
        })
    };
}

/* ==========================
   CADASTRAR / EDITAR LUGAR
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
        const descricao = document.getElementById("descricao").value.trim();
        const conteudo = document.getElementById("conteudo").value.trim();
        const visitacao = document.getElementById("visitacao").value;
        const melhorPeriodo = document.getElementById("melhorPeriodo").value.trim();
        const patrimonio = document.getElementById("patrimonio").value.trim();
        const curiosidade = document.getElementById("curiosidade").value.trim();
        const latitudeValor = document.getElementById("latitude").value.trim();
        const longitudeValor = document.getElementById("longitude").value.trim();
        const destaque = document.getElementById("destaque").checked;

        let fotosFinais = [0, 1, 2, 3].map(
            i => fotosNovasBase64[i] || fotosExistentesEdicao[i] || ""
        );
        const todasAsQuatroPresentes = fotosFinais.every(img => Boolean(img));

        if (
            !nome || !categoria || !bairro || !endereco ||
            !descricao || !conteudo || !visitacao ||
            !melhorPeriodo || !patrimonio || !curiosidade
        ) {
            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    Preencha todos os campos obrigatórios.
                </div>
            `;
            return;
        }

        if (!todasAsQuatroPresentes) {
            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    É obrigatório enviar as 4 imagens do lugar (Imagem 1, Imagem 2, Imagem 3 e Imagem 4).
                </div>
            `;
            return;
        }

        const latitude = latitudeValor === "" ? null : Number(latitudeValor);
        const longitude = longitudeValor === "" ? null : Number(longitudeValor);

        if (
            (latitudeValor !== "" && !Number.isFinite(latitude)) ||
            (longitudeValor !== "" && !Number.isFinite(longitude))
        ) {
            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    Informe valores válidos para latitude e longitude.
                </div>
            `;
            return;
        }

        const dadosBase = {
            nome,
            categoria,
            bairro,
            endereco,
            descricao,
            conteudo,
            visitacao,
            melhorPeriodo,
            patrimonio,
            curiosidade,
            latitude,
            longitude,
            destaque
        };

        const indicePrincipal = Number(selectPrincipalIndex ? selectPrincipalIndex.value : 0);
        let payloadLugar = montarPayloadLugar(dadosBase, fotosFinais, indicePrincipal);
        let corpoJson = JSON.stringify(payloadLugar);
        let tamanhoBytes = new Blob([corpoJson]).size;

        // Se passar de 100 KB, tenta comprimir mais forte antes de enviar
        if (tamanhoBytes > LIMITE_PAYLOAD_BYTES) {
            fotosFinais = await Promise.all(
                fotosFinais.map(img => comprimirDataUrl(img, 200, 0.25))
            );
            payloadLugar = montarPayloadLugar(dadosBase, fotosFinais, indicePrincipal);
            corpoJson = JSON.stringify(payloadLugar);
            tamanhoBytes = new Blob([corpoJson]).size;
        }

        if (tamanhoBytes > LIMITE_PAYLOAD_BYTES) {
            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    Mesmo comprimidas, as 4 imagens ocupam ${(tamanhoBytes / 1024).toFixed(1)} KB (limite do servidor: ${(LIMITE_PAYLOAD_BYTES / 1024).toFixed(0)} KB). Tente imagens mais simples ou menores.
                </div>
            `;
            return;
        }

        if (btnSubmitLugar) btnSubmitLugar.disabled = true;

        try {
            const url = lugarEditando
                ? `${API_LUGARES}/${encodeURIComponent(lugarEditando)}`
                : API_LUGARES;
            const metodo = lugarEditando ? "PUT" : "POST";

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
                    ${lugarEditando ? "Lugar atualizado com sucesso!" : "Lugar cadastrado com sucesso!"}
                </div>
            `;

            formulario.reset();
            lugarEditando = null;
            fotosNovasBase64 = ["", "", "", ""];
            fotosExistentesEdicao = ["", "", "", ""];
            titulosExistentesEdicao = ["", "", "", ""];
            previewsFoto.forEach(p => atualizarPreview(p, ""));
            if (selectPrincipalIndex) selectPrincipalIndex.value = "0";
            if (btnSubmitLugar) btnSubmitLugar.textContent = "Cadastrar lugar";

            await carregarLugares();
        } catch (erro) {
            console.error("Erro detalhado ao salvar lugar:", erro);
            mensagem.innerHTML = `
                <div class="alert alert-danger">
                    <strong>Não foi possível salvar o lugar:</strong> ${erro.message || "Verifique se o JSON Server está rodando em http://localhost:3000."}
                </div>
            `;
        } finally {
            if (btnSubmitLugar) btnSubmitLugar.disabled = false;
        }
    });
}

/* ==========================
   LISTAR LUGARES
========================== */
async function carregarLugares() {
    if (!listaLugares) return;

    try {
        const response = await fetch(API_LUGARES);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const lugares = await response.json();
        listaLugares.innerHTML = "";

        lugares.forEach(lugar => {
            listaLugares.innerHTML += `
                <tr>
                    <td>${lugar.nome}</td>
                    <td>${lugar.categoria}</td>
                    <td>${lugar.bairro}</td>
                    <td>
                        <a href="detalhes.html?id=${lugar.id}" class="btn btn-outline-primary btn-sm me-1">
                            Ver
                        </a>
                        <button class="btn btn-warning btn-sm me-1" onclick="editarLugar('${lugar.id}')">
                            Editar
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="excluirLugar('${lugar.id}')">
                            Excluir
                        </button>
                    </td>
                </tr>
            `;
        });
    } catch (erro) {
        console.error("Erro ao carregar lugares:", erro);
    }
}

/* ==========================
   EXCLUIR LUGAR
========================== */
async function excluirLugar(id) {
    if (!confirm("Deseja realmente excluir este lugar?")) return;

    try {
        const resposta = await fetch(`${API_LUGARES}/${encodeURIComponent(id)}`, { method: "DELETE" });
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        await carregarLugares();
    } catch (erro) {
        console.error("Erro ao excluir:", erro);
    }
}

/* ==========================
   EDITAR LUGAR
========================== */
async function editarLugar(id) {
    try {
        const response = await fetch(`${API_LUGARES}/${encodeURIComponent(id)}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const lugar = await response.json();

        lugarEditando = String(lugar.id ?? id);
        fotosNovasBase64 = ["", "", "", ""];

        const fotosObjs = Array.isArray(lugar.fotos) ? lugar.fotos : [];
        titulosExistentesEdicao = [0, 1, 2, 3].map(i => fotosObjs[i]?.titulo || "");
        fotosExistentesEdicao = [0, 1, 2, 3].map(
            i => fotosObjs[i]?.imagem || fotosObjs[i] || (i === 0 ? (lugar.imagemPrincipal || "") : "")
        );

        const idxPrincipal = fotosExistentesEdicao.findIndex(
            img => img && img === lugar.imagemPrincipal
        );
        if (selectPrincipalIndex) {
            selectPrincipalIndex.value = idxPrincipal >= 0 ? String(idxPrincipal) : "0";
        }

        document.getElementById("nome").value = lugar.nome || "";
        document.getElementById("categoria").value = lugar.categoria || "";
        document.getElementById("bairro").value = lugar.bairro || "";
        document.getElementById("endereco").value = lugar.endereco || "";
        document.getElementById("descricao").value = lugar.descricao || "";
        document.getElementById("conteudo").value = lugar.conteudo || "";
        document.getElementById("visitacao").value = lugar.visitacao || "";
        document.getElementById("melhorPeriodo").value = lugar.melhorPeriodo || "";
        document.getElementById("patrimonio").value = lugar.patrimonio || "";
        document.getElementById("curiosidade").value = lugar.curiosidade || "";
        document.getElementById("latitude").value = lugar.latitude ?? "";
        document.getElementById("longitude").value = lugar.longitude ?? "";
        document.getElementById("destaque").checked = Boolean(lugar.destaque);

        inputsFoto.forEach((inp, i) => {
            if (inp) inp.value = "";
            atualizarPreview(previewsFoto[i], fotosExistentesEdicao[i]);
        });

        if (btnSubmitLugar) btnSubmitLugar.textContent = "Salvar alterações";

        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (erro) {
        console.error("Erro ao editar:", erro);
        if (mensagem) {
            mensagem.innerHTML = `
                <div class="alert alert-danger">
                    Erro ao carregar dados para edição: ${erro.message}
                </div>
            `;
        }
    }
}

/* ==========================
   INICIALIZAÇÃO
========================== */
carregarCategorias();
carregarLugares();