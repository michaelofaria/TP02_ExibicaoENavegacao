const API_URL = "http://localhost:3000/lugares";
const API_FAVORITOS = "http://localhost:3000/favoritos";

/* ==========================
   CONTROLE DE SESSÃO
========================== */

function verificarUsuarioLogado() {
    const usuarioSalvo = sessionStorage.getItem("usuarioLogado");

    if (!usuarioSalvo) {
        return null;
    }

    try {
        return JSON.parse(usuarioSalvo);
    } catch (erro) {
        console.error("Erro ao recuperar sessão:", erro);
        sessionStorage.removeItem("usuarioLogado");
        return null;
    }
}

/* ==========================
   MENU DO USUÁRIO
========================== */

function renderizarMenuUsuario() {
    const areaUsuario = document.getElementById("areaUsuario");

    if (!areaUsuario) return;

    const usuario = verificarUsuarioLogado();

    if (usuario) {
        let menuAdmin = "";

        if (usuario.admin === true) {
            menuAdmin = `
                <a class="nav-link" href="cadastro_lugares.html">
                    Cadastrar lugar
                </a>
            `;
        }

        areaUsuario.innerHTML = `
            <span class="nav-link">Olá, ${usuario.nome}</span>

            <a class="nav-link" href="favoritos.html">
                Favoritos
            </a>

            ${menuAdmin}

            <a class="nav-link" href="#" id="btnSair">
                Sair
            </a>
        `;

        const btnSair = document.getElementById("btnSair");

        if (btnSair) {
            btnSair.addEventListener("click", function (event) {
                event.preventDefault();

                sessionStorage.removeItem("usuarioLogado");
                window.location.href = "index.html";
            });
        }

    } else {
        areaUsuario.innerHTML = `
            <a class="nav-link" href="login.html">
                Entrar
            </a>
        `;
    }
}

/* ==========================
   CARREGAMENTO DOS LUGARES
========================== */

async function carregarLugares() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Não foi possível carregar os lugares.");
        }

        const lugares = await response.json();

        return lugares;

    } catch (erro) {
        console.error("Erro ao carregar lugares:", erro);
        return [];
    }
}

/* ==========================
   CAROUSEL
========================== */

const carouselContainer =
    document.getElementById("carousel-container");

async function renderCarousel() {
    if (!carouselContainer) return;

    const lugares = await carregarLugares();

    const destaques = lugares.filter(
        lugar => lugar.destaque === true
    );

    carouselContainer.innerHTML = "";

    destaques.forEach((lugar, index) => {
        carouselContainer.innerHTML += `
            <div class="carousel-item ${index === 0 ? "active" : ""}">

                <img
                    src="${lugar.imagemPrincipal}"
                    class="d-block w-100 carousel-img"
                    alt="${lugar.nome}">

                <div class="carousel-caption">

                    <h3>${lugar.nome}</h3>

                    <p>${lugar.descricao}</p>

                    <a
                        href="detalhes.html?id=${lugar.id}"
                        class="btn btn-primary">
                        Ver Detalhes
                    </a>

                </div>

            </div>
        `;
    });
}

/* ==========================
   NORMALIZAÇÃO DA PESQUISA
========================== */

function normalizarTexto(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

/* ==========================
   CARDS DOS LUGARES
========================== */

const productList =
    document.getElementById("product-list");

async function renderProducts(termoPesquisa = "") {
    if (!productList) return;

    const lugares = await carregarLugares();

    productList.innerHTML = "";

    const termo = normalizarTexto(termoPesquisa);

    const lugaresFiltrados = lugares.filter(lugar => {
        return (
            normalizarTexto(lugar.nome).includes(termo) ||
            normalizarTexto(lugar.categoria).includes(termo) ||
            normalizarTexto(lugar.bairro).includes(termo)
        );
    });

    if (lugaresFiltrados.length === 0) {
        productList.innerHTML = `
            <div class="col-12">
                <div class="alert alert-warning text-center">
                    Nenhum lugar encontrado.
                </div>
            </div>
        `;
        return;
    }

    lugaresFiltrados.forEach(lugar => {
        productList.innerHTML += `
            <div class="col-md-6 col-lg-4">
                <div class="card h-100 shadow">

                    <img
                        src="${lugar.imagemPrincipal}"
                        class="card-img-top"
                        alt="${lugar.nome}">

                    <div class="card-body">
                        <h5 class="card-title">${lugar.nome}</h5>

                        <p class="card-text">${lugar.descricao}</p>

                        <p>
                            <strong>Categoria:</strong>
                            ${lugar.categoria}
                        </p>

                        <p>
                            <strong>Bairro:</strong>
                            ${lugar.bairro}
                        </p>
                    </div>

                    <div class="card-footer bg-white border-0">
                        <a
                            href="detalhes.html?id=${lugar.id}"
                            class="btn btn-primary w-100">
                            Ver Detalhes
                        </a>
                    </div>

                </div>
            </div>
        `;
    });
}

/* ==========================
   PÁGINA DE DETALHES
========================== */

async function renderDetails() {
    const detalhes =
        document.getElementById("product-details");

    const galeria =
        document.getElementById("galeria-fotos");

    if (!detalhes || !galeria) return;

    const parametros = new URLSearchParams(
        window.location.search
    );

    const id = parametros.get("id");

    if (!id) {
        detalhes.innerHTML = `
            <div class="alert alert-danger">
                Nenhum lugar foi informado.
            </div>
        `;
        return;
    }

    const lugares = await carregarLugares();

    const lugar = lugares.find(
        item => String(item.id) === String(id)
    );

    if (!lugar) {
        detalhes.innerHTML = `
            <div class="alert alert-danger">
                Local não encontrado.
            </div>
        `;
        return;
    }

    const subtitulo =
        document.getElementById("subtitulo-detalhe");

    if (subtitulo) {
        subtitulo.textContent = lugar.categoria;
    }

    const tituloDetalhe =
        document.getElementById("titulo-detalhe");

    if (tituloDetalhe) {
        tituloDetalhe.textContent = lugar.nome;
    }

    detalhes.innerHTML = `
        <div class="card shadow">

            <div class="row g-0">

                <div class="col-md-5">

                    <img
                        src="${lugar.imagemPrincipal}"
                        class="img-fluid rounded-start"
                        alt="${lugar.nome}">

                </div>

                <div class="col-md-7">

                    <div class="card-body">

                        <h1 class="card-title">
                            ${lugar.nome}
                        </h1>

                        <p>
                            <strong>Categoria:</strong>
                            ${lugar.categoria}
                        </p>

                        <p>
                            <strong>Bairro:</strong>
                            ${lugar.bairro}
                        </p>

                        <p>
                            <strong>Endereço:</strong>
                            ${lugar.endereco}
                        </p>

                        <p>
                            <strong>Nível de Visitação:</strong>
                            ${lugar.visitacao}
                        </p>

                        <p>
                            <strong>Melhor Período para Visitar:</strong>
                            ${lugar.melhorPeriodo}
                        </p>

                        <p>
                            <strong>Patrimônio Cultural:</strong>
                            ${lugar.patrimonio}
                        </p>

                        <p>
                            <strong>Curiosidade:</strong>
                            ${lugar.curiosidade}
                        </p>

                        <p>
                            <strong>Descrição Completa:</strong>
                            ${lugar.conteudo}
                        </p>

                        <div class="mt-4">

                            <button
                                id="btnFavorito"
                                class="btn btn-outline-danger">
                                Adicionar aos favoritos
                            </button>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    `;

    configurarBotaoFavorito(lugar);

    // Galeria de fotos
    galeria.innerHTML = "";

    if (Array.isArray(lugar.fotos)) {
        lugar.fotos.forEach(foto => {
            galeria.innerHTML += `
                <div class="col-md-4">

                    <div class="card h-100 shadow">

                        <img
                            src="${foto.imagem}"
                            class="card-img-top"
                            alt="${foto.titulo || lugar.nome}">

                        <div class="card-body text-center">

                            <h5>
                                ${foto.titulo || ""}
                            </h5>

                        </div>

                    </div>

                </div>
            `;
        });
    }
}

/* ==========================
   CONTROLE DE FAVORITOS
========================== */

async function configurarBotaoFavorito(lugar) {
    const botao = document.getElementById("btnFavorito");

    if (!botao) return;

    const usuario = verificarUsuarioLogado();

    if (!usuario) {
        botao.textContent = "Entre para favoritar";
    }

    async function consultarFavorito() {
        if (!usuario) return null;

        const resposta = await fetch(API_FAVORITOS);

        if (!resposta.ok) {
            throw new Error("Erro ao consultar favoritos.");
        }

        const favoritos = await resposta.json();

        return favoritos.find(favorito =>
            String(favorito.usuarioId) === String(usuario.id) &&
            String(favorito.lugarId) === String(lugar.id)
        );
    }

    try {
        let favoritoExistente = await consultarFavorito();

        if (favoritoExistente) {
            botao.textContent = "Remover dos favoritos";
            botao.classList.replace(
                "btn-outline-danger",
                "btn-danger"
            );
        }

        botao.addEventListener("click", async function () {
            if (!usuario) {
                alert("Faça login para adicionar lugares aos favoritos.");
                window.location.href = "login.html";
                return;
            }

            try {
                favoritoExistente = await consultarFavorito();

                if (favoritoExistente) {
                    const resposta = await fetch(
                        `${API_FAVORITOS}/${favoritoExistente.id}`,
                        { method: "DELETE" }
                    );

                    if (!resposta.ok) {
                        throw new Error("Não foi possível remover o favorito.");
                    }

                    botao.textContent = "Adicionar aos favoritos";
                    botao.classList.replace(
                        "btn-danger",
                        "btn-outline-danger"
                    );

                    alert("Lugar removido dos favoritos!");

                } else {
                    const resposta = await fetch(API_FAVORITOS, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            usuarioId: String(usuario.id),
                            lugarId: String(lugar.id)
                        })
                    });

                    if (!resposta.ok) {
                        throw new Error("Não foi possível adicionar o favorito.");
                    }

                    botao.textContent = "Remover dos favoritos";
                    botao.classList.replace(
                        "btn-outline-danger",
                        "btn-danger"
                    );

                    alert("Lugar adicionado aos favoritos!");
                }

            } catch (erro) {
                console.error("Erro ao atualizar favorito:", erro);
                alert("Não foi possível atualizar seus favoritos.");
            }
        });

    } catch (erro) {
        console.error("Erro ao consultar favoritos:", erro);
    }
}

/* ==========================
   CONFIGURAR PESQUISA
========================== */

function configurarPesquisa() {
    const campoPesquisa =
        document.getElementById("campo-pesquisa");

    const btnPesquisa =
        document.getElementById("btn-pesquisa");

    if (!campoPesquisa || !btnPesquisa) return;

    btnPesquisa.addEventListener("click", () => {
        renderProducts(campoPesquisa.value);
    });

    campoPesquisa.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            renderProducts(campoPesquisa.value);
        }
    });
}

/* ==========================
   MAPA TURÍSTICO
========================== */

async function renderMapa() {

    const containerMapa =
        document.getElementById("mapa-turistico");

    if (!containerMapa) return;

    if (typeof L === "undefined") {
        console.error("Leaflet não foi carregado.");
        return;
    }

    const lugares = await carregarLugares();

    const mapa = L.map("mapa-turistico").setView(
        [-19.9208, -43.9378],
        12
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap"
        }
    ).addTo(mapa);

    lugares.forEach(lugar => {

        if (
            lugar.latitude != null &&
            lugar.longitude != null
        ) {

            const marcador = L.marker([
                lugar.latitude,
                lugar.longitude
            ]).addTo(mapa);

            marcador.bindPopup(`
                <strong>${lugar.nome}</strong>
                <br>
                ${lugar.categoria}
                <br><br>
                <a href="detalhes.html?id=${lugar.id}">
                    Ver detalhes
                </a>
            `);

        }

    });

    // Corrige a dimensão inicial do mapa
    requestAnimationFrame(() => {
        mapa.invalidateSize();
    });

    setTimeout(() => {
        mapa.invalidateSize();
    }, 500);

    // Observa alterações reais no tamanho do espaço do mapa
    const observadorMapa = new ResizeObserver(() => {
        requestAnimationFrame(() => {
            mapa.invalidateSize({ pan: false });
        });
    });

    observadorMapa.observe(containerMapa);

    // Atualiza após mudanças no tamanho da janela
    window.addEventListener("resize", () => {
        setTimeout(() => {
            mapa.invalidateSize({ pan: false });
        }, 200);
    });

}




/* ==========================
   EXECUÇÃO
========================== */

renderizarMenuUsuario();
renderCarousel();
renderProducts();
renderDetails();
configurarPesquisa();
renderMapa();
