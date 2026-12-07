const API_LUGARES = "http://localhost:3000/lugares";

const formulario = document.getElementById("formLugar");
const mensagem = document.getElementById("mensagem");

const listaLugares = document.getElementById("listaLugares");

let lugarEditando = null;

/* ==========================
   VERIFICAR ADMINISTRADOR
========================== */

function verificarAdministrador() {

    const usuarioSalvo =
        sessionStorage.getItem("usuarioLogado");

    if (!usuarioSalvo) {

        alert(
            "Faça login para acessar esta página."
        );

        window.location.href =
            "login.html";

        return null;

    }

    try {

        const usuario =
            JSON.parse(usuarioSalvo);

        if (usuario.admin !== true) {

            alert(
                "Acesso permitido somente para administradores."
            );

            window.location.href =
                "index.html";

            return null;

        }

        return usuario;

    } catch (erro) {

        console.error(
            "Erro ao verificar usuário:",
            erro
        );

        sessionStorage.removeItem(
            "usuarioLogado"
        );

        window.location.href =
            "login.html";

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
   CADASTRAR / EDITAR LUGAR
========================== */

const administrador = verificarAdministrador();

if (formulario) {

    formulario.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!administrador) {
            return;
        }

        if (!mensagem) return;

        const nome =
            document.getElementById("nome")
                .value.trim();

        const imagemPrincipal =
            document.getElementById("imagemPrincipal")
                .value.trim();

        const categoria =
            document.getElementById("categoria")
                .value.trim();

        const bairro =
            document.getElementById("bairro")
                .value.trim();

        const endereco =
            document.getElementById("endereco")
                .value.trim();

        const descricao =
            document.getElementById("descricao")
                .value.trim();

        const conteudo =
            document.getElementById("conteudo")
                .value.trim();

        const visitacao =
            document.getElementById("visitacao")
                .value;

        const melhorPeriodo =
            document.getElementById("melhorPeriodo")
                .value.trim();

        const patrimonio =
            document.getElementById("patrimonio")
                .value.trim();

        const curiosidade =
            document.getElementById("curiosidade")
                .value.trim();

        const latitudeValor =
            document.getElementById("latitude")
                .value.trim();

        const longitudeValor =
            document.getElementById("longitude")
                .value.trim();

        const destaque =
            document.getElementById("destaque")
                .checked;

        /* ==========================
           VALIDAR CAMPOS
        ========================== */

        if (
            !nome ||
            !categoria ||
            !bairro ||
            !endereco ||
            !descricao ||
            !conteudo ||
            !imagemPrincipal ||
            !visitacao ||
            !melhorPeriodo ||
            !patrimonio ||
            !curiosidade
        ) {

            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    Preencha todos os campos obrigatórios.
                </div>
            `;

            return;

        }

        const latitude =

            latitudeValor === ""

                ? null

                : Number(latitudeValor);

        const longitude =

            longitudeValor === ""

                ? null

                : Number(longitudeValor);

        if (

            (latitudeValor !== "" &&
                !Number.isFinite(latitude))

            ||

            (longitudeValor !== "" &&
                !Number.isFinite(longitude))

        ) {

            mensagem.innerHTML = `
                <div class="alert alert-warning">
                    Informe valores válidos para latitude e longitude.
            </div>
            `;

            return;

        }
    
/* ==========================
   MONTAR OBJETO DO LUGAR
========================== */

const novoLugar = {

    nome: nome,
    categoria: categoria,
    bairro: bairro,
    endereco: endereco,
    descricao: descricao,
    conteudo: conteudo,
    imagemPrincipal: imagemPrincipal,

    fotos: [
        {
            id: 1,
            titulo: nome,
            imagem: imagemPrincipal
        }
    ],

    visitacao: visitacao,
    melhorPeriodo: melhorPeriodo,
    patrimonio: patrimonio,
    curiosidade: curiosidade,
    latitude: latitude,
    longitude: longitude,
    destaque: destaque

};

/* ==========================
   ENVIAR PARA O JSON SERVER
========================== */

try {

    const url = lugarEditando
        ? `${API_LUGARES}/${lugarEditando}`
        : API_LUGARES;

    const metodo =
        lugarEditando
            ? "PUT"
            : "POST";

    const resposta = await fetch(url, {

        method: metodo,

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(novoLugar)

    });

    if (!resposta.ok) {

        throw new Error(
            "Não foi possível salvar o lugar."
        );

    }

    mensagem.innerHTML = `
        <div class="alert alert-success">
            ${
                lugarEditando
                    ? "Lugar atualizado com sucesso!"
                    : "Lugar cadastrado com sucesso!"
            }
        </div>
    `;

    formulario.reset();

    lugarEditando = null;

    carregarLugares();

} catch (erro) {

    console.error(
        "Erro ao salvar lugar:",
        erro
    );

    mensagem.innerHTML = `
        <div class="alert alert-danger">
            Ocorreu um erro ao salvar o lugar.
        </div>
    `;

}

    });

}

/* ==========================
   LISTAR LUGARES
========================== */

async function carregarLugares() {

    if (!listaLugares) return;

    try {

        const response =
            await fetch(API_LUGARES);

        const lugares =
            await response.json();

        listaLugares.innerHTML = "";

        lugares.forEach(lugar => {

            listaLugares.innerHTML += `
                <tr>

                    <td>
                        ${lugar.nome}
                    </td>

                    <td>
                        ${lugar.categoria}
                    </td>

                    <td>
                        ${lugar.bairro}
                    </td>

                    <td>

                        <button
                            class="btn btn-warning btn-sm me-2"
                            onclick="editarLugar('${lugar.id}')">

                            Editar

                        </button>

                        <button
                            class="btn btn-danger btn-sm"
                            onclick="excluirLugar('${lugar.id}')">

                            Excluir

                        </button>

                    </td>

                </tr>
            `;

        });

    } catch (erro) {

        console.error(
            "Erro ao carregar lugares:",
            erro
        );

    }

}

/* ==========================
   EXCLUIR LUGAR
========================== */

async function excluirLugar(id) {

    const confirmar = confirm(
        "Deseja realmente excluir este lugar?"
    );

    if (!confirmar) return;

    try {

        await fetch(
            `${API_LUGARES}/${id}`,
            {
                method: "DELETE"
            }
        );

        carregarLugares();

    } catch (erro) {

        console.error(
            "Erro ao excluir:",
            erro
        );

    }

}

/* ==========================
   EDITAR LUGAR
========================== */

async function editarLugar(id) {

    try {

        const response =
            await fetch(
                `${API_LUGARES}/${id}`
            );

        const lugar =
            await response.json();

        lugarEditando = id;

        document.getElementById("nome").value =
            lugar.nome;

        document.getElementById("categoria").value =
            lugar.categoria;

        document.getElementById("bairro").value =
            lugar.bairro;

        document.getElementById("endereco").value =
            lugar.endereco;

        document.getElementById("descricao").value =
            lugar.descricao;

        document.getElementById("conteudo").value =
            lugar.conteudo;

        document.getElementById("imagemPrincipal").value =
            lugar.imagemPrincipal;

        document.getElementById("visitacao").value =
            lugar.visitacao;

        document.getElementById("melhorPeriodo").value =
            lugar.melhorPeriodo;

        document.getElementById("patrimonio").value =
            lugar.patrimonio;

        document.getElementById("curiosidade").value =
            lugar.curiosidade;

        document.getElementById("latitude").value =
            lugar.latitude;

        document.getElementById("longitude").value =
            lugar.longitude;

        document.getElementById("destaque").checked =
            lugar.destaque;

        window.scrollTo({

            top: 0,

            behavior: "smooth"

        });

    } catch (erro) {

        console.error(
            "Erro ao editar:",
            erro
        );

    }

}

/* ==========================
   INICIALIZAÇÃO
========================== */

carregarLugares();