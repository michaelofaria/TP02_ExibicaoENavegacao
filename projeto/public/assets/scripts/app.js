const API_URL = "http://localhost:3000/lugares";
const API_CATEGORIAS_URL = "http://localhost:3000/categorias";
const API_HISTORICOS_URL = "http://localhost:3000/lugaresHistoricos";
const API_FAVORITOS_URL = "http://localhost:3000/favoritos";

let mapaInstancia = null;
let favoritosDoUsuario = [];

/* ==========================
   CONTROLE DE SESSÃO
========================== */
function verificarUsuarioLogado() {
    const usuarioSalvo = sessionStorage.getItem("usuarioLogado");
    if (!usuarioSalvo) return null;

    try {
        return JSON.parse(usuarioSalvo);
    } catch (erro) {
        console.error("Erro ao recuperar sessão:", erro);
        sessionStorage.removeItem("usuarioLogado");
        return null;
    }
}

/* ==========================
   MENU DROPDOWN DO USUÁRIO
========================== */
function renderizarMenuUsuario() {
    const areaUsuario = document.getElementById("areaUsuario");
    if (!areaUsuario) return;

    const usuario = verificarUsuarioLogado();

    if (usuario) {
        const opcoesAdmin = usuario.admin === true
            ? `
                <li><hr class="dropdown-divider"></li>
                <li><a class="dropdown-item" href="cadastro_lugares.html">Cadastrar lugar</a></li>
                <li><a class="dropdown-item" href="cadastro_historico.html">Cadastrar lugar histórico</a></li>
              `
            : "";

        areaUsuario.classList.add("dropdown");
        areaUsuario.innerHTML = `
            <a class="nav-link dropdown-toggle fw-semibold" href="#" role="button"
               data-bs-toggle="dropdown" aria-expanded="false">
                Olá, ${usuario.nome}
            </a>
            <ul class="dropdown-menu dropdown-menu-end">
                <li>
                    <a class="dropdown-item" href="favoritos.html">
                        ★ Meus Favoritos
                    </a>
                </li>
                ${opcoesAdmin}
                <li><hr class="dropdown-divider"></li>
                <li>
                    <a class="dropdown-item text-danger" href="#" id="btnSair">
                        Sair
                    </a>
                </li>
            </ul>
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
        areaUsuario.classList.remove("dropdown");
        areaUsuario.innerHTML = `
            <a class="nav-link fw-semibold" href="login.html">Entrar</a>
        `;
    }
}

/* ==========================
   FAVORITOS DO USUÁRIO
========================== */
async function carregarFavoritosUsuario() {
    const usuario = verificarUsuarioLogado();
    if (!usuario) {
        favoritosDoUsuario = [];
        return [];
    }

    try {
        const resp = await fetch(API_FAVORITOS_URL);
        if (!resp.ok) return [];
        const todos = await resp.json();

        favoritosDoUsuario = todos.filter(
            fav => String(fav.usuarioId) === String(usuario.id)
        );
        return favoritosDoUsuario;
    } catch (erro) {
        console.error("Erro ao carregar favoritos:", erro);
        favoritosDoUsuario = [];
        return [];
    }
}

function buscarRegistroFavorito(lugarId) {
    return favoritosDoUsuario.find(
        fav => String(fav.lugarId) === String(lugarId)
    );
}

async function alternarFavorito(lugarId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const usuario = verificarUsuarioLogado();
    if (!usuario) {
        alert("Faça login para favoritar lugares em Belo Horizonte.");
        window.location.href = "login.html";
        return;
    }

    const favoritoExistente = buscarRegistroFavorito(lugarId);

    try {
        if (favoritoExistente) {
            const resp = await fetch(
                `${API_FAVORITOS_URL}/${encodeURIComponent(favoritoExistente.id)}`,
                { method: "DELETE" }
            );
            if (!resp.ok) throw new Error("Erro ao remover favorito.");
        } else {
            const resp = await fetch(API_FAVORITOS_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    usuarioId: String(usuario.id),
                    lugarId: String(lugarId)
                })
            });
            if (!resp.ok) throw new Error("Erro ao salvar favorito.");
        }

        await carregarFavoritosUsuario();

        const inputPesquisa = document.getElementById("campo-pesquisa");
        const selectCategoria = document.getElementById("filtro-categoria");
        await renderProducts(
            inputPesquisa ? inputPesquisa.value : "",
            selectCategoria ? selectCategoria.value : ""
        );
        await renderDetails();
    } catch (erro) {
        console.error("Erro ao alternar favorito:", erro);
        alert("Não foi possível atualizar seus favoritos no momento.");
    }
}

/* ==========================
   CARREGAMENTO DOS LUGARES
========================== */
async function carregarLugares() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status} ao carregar lugares.`);
        }
        return await response.json();
    } catch (erro) {
        console.error("Erro ao carregar lugares:", erro);
        return [];
    }
}

/* ==========================
   CARREGAR FILTRO DE CATEGORIAS
========================== */
async function carregarFiltroCategorias() {
    const selectFiltro = document.getElementById("filtro-categoria");
    if (!selectFiltro) return;

    const padrao = [
        "Turismo Cultural",
        "Gastronomia e Cultura",
        "Patrimônio Cultural",
        "Esporte e Entretenimento",
        "Natureza e Lazer",
        "Artesanato e Cultura",
        "Natureza e Turismo"
    ];

    let categorias = padrao;

    try {
        const resp = await fetch(API_CATEGORIAS_URL);
        if (resp.ok) {
            const dados = await resp.json();
            if (Array.isArray(dados) && dados.length > 0) {
                categorias = dados;
            }
        }
    } catch (e) {
        console.warn("Usando categorias padrão no filtro:", e);
    }

    selectFiltro.innerHTML = '<option value="">Todas as categorias</option>';
    categorias.forEach(cat => {
        const nome = typeof cat === "string" ? cat : cat.nome;
        if (!nome) return;
        const opt = document.createElement("option");
        opt.value = nome;
        opt.textContent = nome;
        selectFiltro.appendChild(opt);
    });
}

/* ==========================
   CAROUSEL
========================== */
async function renderCarousel() {
    const carouselContainer = document.getElementById("carousel-container");
    if (!carouselContainer) return;

    const lugares = await carregarLugares();
    const destaques = lugares.filter(lugar => lugar.destaque === true);

    carouselContainer.innerHTML = "";

    destaques.forEach((lugar, index) => {
        carouselContainer.innerHTML += `
            <div class="carousel-item ${index === 0 ? "active" : ""}">
                <img src="${lugar.imagemPrincipal}" class="d-block w-100 carousel-img" alt="${lugar.nome}">
                <div class="carousel-caption">
                    <h3>${lugar.nome}</h3>
                    <p>${lugar.descricao}</p>
                    <a href="detalhes.html?id=${lugar.id}" class="btn btn-primary">Ver Detalhes</a>
                </div>
            </div>
        `;
    });
}

/* ==========================
   NORMALIZAÇÃO E FILTRO
========================== */
function normalizarTexto(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

async function renderProducts(termoPesquisa = "", categoriaSelecionada = "") {
    const productList = document.getElementById("product-list");
    if (!productList) return;

    const lugares = await carregarLugares();
    productList.innerHTML = "";

    const termo = normalizarTexto(termoPesquisa);
    const categoria = normalizarTexto(categoriaSelecionada);

    const lugaresFiltrados = lugares.filter(lugar => {
        const correspondePesquisa =
            normalizarTexto(lugar.nome).includes(termo) ||
            normalizarTexto(lugar.categoria).includes(termo) ||
            normalizarTexto(lugar.bairro).includes(termo) ||
            normalizarTexto(lugar.descricao).includes(termo);

        const correspondeCategoria =
            categoria === "" || normalizarTexto(lugar.categoria) === categoria;

        return correspondePesquisa && correspondeCategoria;
    });

    if (lugaresFiltrados.length === 0) {
        productList.innerHTML = `
            <div class="col-12">
                <div class="alert alert-warning text-center">
                    Nenhum lugar encontrado com os filtros atuais.
                </div>
            </div>
        `;
        return;
    }

    lugaresFiltrados.forEach(lugar => {
        const isFavorito = Boolean(buscarRegistroFavorito(lugar.id));

        productList.innerHTML += `
            <div class="col-md-6 col-lg-4">
                <div class="card h-100 shadow">
                    <div class="card-img-wrapper">
                        <img src="${lugar.imagemPrincipal}" class="card-img-top" alt="${lugar.nome}">
                        <button
                            type="button"
                            class="btn-favorito-card ${isFavorito ? "favoritado" : ""}"
                            title="${isFavorito ? "Remover dos favoritos" : "Adicionar aos favoritos"}"
                            aria-label="${isFavorito ? "Remover dos favoritos" : "Adicionar aos favoritos"}"
                            onclick="alternarFavorito('${lugar.id}', event)">
                            ${isFavorito ? "★" : "☆"}
                        </button>
                    </div>
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge-categoria mb-0">${lugar.categoria}</span>
                            ${isFavorito ? '<span class="small fw-semibold text-warning">★ Favorito</span>' : ""}
                        </div>
                        <h5 class="card-title">${lugar.nome}</h5>
                        <p class="card-text">${lugar.descricao}</p>
                        <p class="mb-0"><strong>Bairro:</strong> ${lugar.bairro}</p>
                    </div>
                    <div class="card-footer border-0">
                        <a href="detalhes.html?id=${lugar.id}" class="btn btn-primary w-100">
                            Ver Detalhes
                        </a>
                    </div>
                </div>
            </div>
        `;
    });
}

function configurarEventosPesquisa() {
    const inputPesquisa = document.getElementById("campo-pesquisa");
    const btnPesquisa = document.getElementById("btn-pesquisa");
    const selectCategoria = document.getElementById("filtro-categoria");

    if (!inputPesquisa && !selectCategoria) return;

    const executarFiltro = () => {
        const termo = inputPesquisa ? inputPesquisa.value : "";
        const cat = selectCategoria ? selectCategoria.value : "";
        renderProducts(termo, cat);
    };

    if (btnPesquisa) btnPesquisa.addEventListener("click", executarFiltro);

    if (inputPesquisa) {
        inputPesquisa.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                executarFiltro();
            }
        });
        inputPesquisa.addEventListener("input", executarFiltro);
    }

    if (selectCategoria) selectCategoria.addEventListener("change", executarFiltro);
}

/* ==========================
   MAPA TURÍSTICO (LEAFLET)
========================== */
async function renderMapaTuristico() {
    const mapaEl = document.getElementById("mapa-turistico");
    if (!mapaEl || typeof L === "undefined") return;

    try {
        if (mapaInstancia) {
            mapaInstancia.remove();
            mapaInstancia = null;
        }

        mapaInstancia = L.map("mapa-turistico").setView([-19.9167, -43.9345], 12);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors"
        }).addTo(mapaInstancia);

        const lugares = await carregarLugares();

        lugares.forEach(lugar => {
            const lat = Number(lugar.latitude);
            const lng = Number(lugar.longitude);

            if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
                L.marker([lat, lng])
                    .addTo(mapaInstancia)
                    .bindPopup(`
                        <strong>${lugar.nome}</strong><br>
                        <span>${lugar.categoria} • ${lugar.bairro}</span><br>
                        <a href="detalhes.html?id=${lugar.id}">Ver detalhes</a>
                    `);
            }
        });

        setTimeout(() => {
            if (mapaInstancia) mapaInstancia.invalidateSize();
        }, 200);
    } catch (erro) {
        console.error("Erro ao renderizar o mapa turístico:", erro);
    }
}

/* ==========================
   LUGARES HISTÓRICOS (ONTEM E HOJE)
========================== */
async function renderLugaresHistoricos() {
    const containerHistorico = document.getElementById("lista-ontem-hoje");
    if (!containerHistorico) return;

    try {
        const resposta = await fetch(API_HISTORICOS_URL);
        if (!resposta.ok) return;

        const historicos = await resposta.json();
        containerHistorico.innerHTML = "";

        historicos.forEach(item => {
            containerHistorico.innerHTML += `
                <div class="col-md-6">
                    <div class="card h-100 shadow-sm">
                        <div class="row g-0">
                            <div class="col-6">
                                <img src="${item.imagemAntiga}" class="w-100" alt="${item.nome} - Ontem">
                            </div>
                            <div class="col-6">
                                <img src="${item.imagemAtual}" class="w-100" alt="${item.nome} - Hoje">
                            </div>
                        </div>
                        <div class="card-body">
                            <span class="badge-categoria">${item.categoria} • ${item.anoInauguracao || ""}</span>
                            <h5 class="card-title mt-1">${item.nome}</h5>
                            <p class="card-text">${item.descricao}</p>
                            <p class="small text-muted mb-0"><strong>Marco:</strong> ${item.periodoHistorico || ""}</p>
                        </div>
                    </div>
                </div>
            `;
        });
    } catch (erro) {
        console.warn("Lugares históricos adicionais não carregados:", erro);
    }
}

/* ==========================
   PÁGINA DE DETALHES
========================== */
async function renderDetails() {
    const detalhes = document.getElementById("product-details");
    const galeria = document.getElementById("galeria-fotos");

    if (!detalhes) return;

    const parametros = new URLSearchParams(window.location.search);
    const id = parametros.get("id");

    if (!id) {
        detalhes.innerHTML = `<div class="alert alert-danger">Nenhum lugar foi informado.</div>`;
        return;
    }

    const lugares = await carregarLugares();
    const lugar = lugares.find(item => String(item.id) === String(id));

    if (!lugar) {
        detalhes.innerHTML = `<div class="alert alert-danger">Local não encontrado.</div>`;
        return;
    }

    const isFavorito = Boolean(buscarRegistroFavorito(lugar.id));

    const subtitulo = document.getElementById("subtitulo-detalhe");
    const tituloDetalhe = document.getElementById("titulo-detalhe");
    if (subtitulo) subtitulo.textContent = lugar.categoria;
    if (tituloDetalhe) tituloDetalhe.textContent = lugar.nome;

    const fotoPrincipalObj = Array.isArray(lugar.fotos)
        ? lugar.fotos.find(f => f.imagem === lugar.imagemPrincipal)
        : null;
    const tituloImagemPrincipal = fotoPrincipalObj?.titulo || `${lugar.nome} (Imagem Principal)`;

    detalhes.innerHTML = `
        <div class="card shadow">
            <div class="row g-0">
                <div class="col-md-5 d-flex flex-column">
                    <div class="p-2 bg-light border-bottom text-center fw-semibold">
                        ${tituloImagemPrincipal}
                    </div>
                    <img src="${lugar.imagemPrincipal}" class="img-fluid h-100" alt="${tituloImagemPrincipal}">
                </div>
                <div class="col-md-7">
                    <div class="card-body p-4">
                        <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                            <span class="badge-categoria mb-0">${lugar.categoria}</span>
                            <button
                                type="button"
                                class="btn ${isFavorito ? "btn-warning" : "btn-outline-primary"} btn-sm fw-semibold"
                                onclick="alternarFavorito('${lugar.id}', event)">
                                ${isFavorito ? "★ Favoritado (Remover)" : "☆ Favoritar este lugar"}
                            </button>
                        </div>

                        <h1 class="card-title">${lugar.nome}</h1>
                        <p><strong>Bairro:</strong> ${lugar.bairro}</p>
                        <p><strong>Endereço:</strong> ${lugar.endereco}</p>
                        <p><strong>Nível de Visitação:</strong> ${lugar.visitacao}</p>
                        <p><strong>Melhor Período para Visitar:</strong> ${lugar.melhorPeriodo}</p>
                        <p><strong>Patrimônio Cultural:</strong> ${lugar.patrimonio}</p>
                        <p><strong>Curiosidade:</strong> ${lugar.curiosidade}</p>
                        <p class="mb-0"><strong>Descrição Completa:</strong> ${lugar.conteudo}</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    if (galeria) {
        galeria.innerHTML = "";
        const fotos = Array.isArray(lugar.fotos) && lugar.fotos.length > 0
            ? lugar.fotos
            : [{ titulo: `${lugar.nome} (Imagem Principal)`, imagem: lugar.imagemPrincipal }];

        fotos.forEach((foto, index) => {
            const tituloFoto = foto.titulo || `Foto ${index + 1} - ${lugar.nome}`;
            galeria.innerHTML += `
                <div class="col-md-6 col-lg-3">
                    <div class="card h-100 shadow-sm">
                        <div class="card-header bg-transparent fw-bold text-center">
                            ${tituloFoto}
                        </div>
                        <img src="${foto.imagem}" class="card-img-top" alt="${tituloFoto}">
                        <div class="card-body text-center py-2">
                            <p class="card-text small fw-semibold mb-0">${tituloFoto}</p>
                        </div>
                    </div>
                </div>
            `;
        });
    }
}

/* ==========================
   INICIALIZAÇÃO
========================== */
document.addEventListener("DOMContentLoaded", async () => {
    renderizarMenuUsuario();
    await carregarFavoritosUsuario();
    await carregarFiltroCategorias();
    configurarEventosPesquisa();
    await renderCarousel();
    await renderProducts();
    await renderLugaresHistoricos();
    await renderMapaTuristico();
    await renderDetails();
});