
const API_FAVORITOS = "http://localhost:3000/favoritos";
const API_LUGARES = "http://localhost:3000/lugares";

const listaFavoritos = document.getElementById("lista-favoritos");
const mensagem = document.getElementById("mensagem");

/* ==========================
   VERIFICAR SESSÃO
========================== */

function verificarUsuario() {
    const usuarioSalvo = sessionStorage.getItem("usuarioLogado");

    if (!usuarioSalvo) {
        window.location.href = "login.html";
        return null;
    }

    try {
        return JSON.parse(usuarioSalvo);
    } catch (erro) {
        console.error("Erro ao recuperar usuário:", erro);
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
    btnSair.addEventListener("click", (event) => {
        event.preventDefault();

        sessionStorage.removeItem("usuarioLogado");
        window.location.href = "index.html";
    });
}

/* ==========================
   REMOVER FAVORITO
========================== */

async function removerFavorito(id) {
    try {
        const resposta = await fetch(`${API_FAVORITOS}/${id}`, {
            method: "DELETE"
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível remover o favorito.");
        }

        const usuario = verificarUsuario();

        if (usuario) {
            await carregarFavoritos(usuario);
        }

    } catch (erro) {
        console.error("Erro ao remover favorito:", erro);

        if (mensagem) {
            mensagem.textContent = "Não foi possível remover o favorito.";
        }
    }
}

/* ==========================
   CARREGAR FAVORITOS
========================== */

async function carregarFavoritos(usuario) {
    if (!listaFavoritos || !mensagem) return;

    try {
        mensagem.textContent = "Carregando seus favoritos...";
        listaFavoritos.innerHTML = "";

        const [respostaFavoritos, respostaLugares] = await Promise.all([
            fetch(API_FAVORITOS),
            fetch(API_LUGARES)
        ]);

        if (!respostaFavoritos.ok || !respostaLugares.ok) {
            throw new Error("Não foi possível carregar os dados.");
        }

        const favoritos = await respostaFavoritos.json();
        const lugares = await respostaLugares.json();

        const favoritosUsuario = favoritos.filter(
            favorito => String(favorito.usuarioId) === String(usuario.id)
        );

        const lugaresFavoritos = favoritosUsuario
            .map(favorito => {
                const lugar = lugares.find(
                    item => String(item.id) === String(favorito.lugarId)
                );

                if (!lugar) return null;

                return {
                    favoritoId: favorito.id,
                    lugar: lugar
                };
            })
            .filter(item => item !== null);

        if (lugaresFavoritos.length === 0) {
            mensagem.textContent = "Você ainda não possui lugares favoritos.";
            return;
        }

        mensagem.textContent = "";

        lugaresFavoritos.forEach(item => {
            const lugar = item.lugar;

            const card = document.createElement("div");
            card.className = "col-md-6 col-lg-4";

            card.innerHTML = `
                <div class="card h-100 shadow">

                    <img
                        src="${lugar.imagemPrincipal}"
                        class="card-img-top"
                        alt="${lugar.nome}">

                    <div class="card-body">

                        <h5 class="card-title">
                            ${lugar.nome}
                        </h5>

                        <p class="card-text">
                            ${lugar.descricao}
                        </p>

                        <p>
                            <strong>Bairro:</strong>
                            ${lugar.bairro}
                        </p>

                        <a
                            href="detalhes.html?id=${lugar.id}"
                            class="btn btn-primary w-100 mb-2">
                            Ver detalhes
                        </a>

                        <button
                            class="btn btn-outline-danger w-100 btn-remover-favorito">
                            Remover dos favoritos
                        </button>

                    </div>
                </div>
            `;

            const botaoRemover = card.querySelector(
                ".btn-remover-favorito"
            );

            botaoRemover.addEventListener("click", () => {
                removerFavorito(item.favoritoId);
            });

            listaFavoritos.appendChild(card);
        });

    } catch (erro) {
        console.error("Erro ao carregar favoritos:", erro);

        mensagem.textContent =
            "Erro ao carregar favoritos. Verifique se o servidor está funcionando.";
    }
}

/* ==========================
   INICIALIZAÇÃO
========================== */

const usuarioLogado = verificarUsuario();

if (usuarioLogado) {
    carregarFavoritos(usuarioLogado);
}
