
const API_LUGARES = "http://localhost:3000/lugares";

const formulario = document.getElementById("formLugar");
const mensagem = document.getElementById("mensagem");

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
   CADASTRAR LUGAR
========================== */

const administrador = verificarAdministrador();

if (formulario) {
    formulario.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!administrador) {
            return;
        }

        if (!mensagem) return;

        const nome = document.getElementById("nome").value.trim();
        const imagemPrincipal = document.getElementById("imagemPrincipal").value.trim();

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

        const latitude = latitudeValor === ""
            ? null
            : Number(latitudeValor);

        const longitude = longitudeValor === ""
            ? null
            : Number(longitudeValor);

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
            const resposta = await fetch(API_LUGARES, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(novoLugar)
            });

            if (!resposta.ok) {
                throw new Error("Não foi possível cadastrar o lugar.");
            }

            mensagem.innerHTML = `
                <div class="alert alert-success">
                    Lugar cadastrado com sucesso!
                </div>
            `;

            formulario.reset();

        } catch (erro) {
            console.error("Erro ao cadastrar lugar:", erro);

            mensagem.innerHTML = `
                <div class="alert alert-danger">
                    Ocorreu um erro ao cadastrar o lugar.
                    Verifique se o servidor está funcionando.
                </div>
            `;
        }
    });
}
