
const API_URL = "http://localhost:3000/usuarios";

const formulario = document.getElementById("formLogin");
const mensagem = document.getElementById("mensagem");

if (formulario) {
    formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Recupera os dados informados no formulário
    const login = document.getElementById("login").value.trim();
    const senha = document.getElementById("senha").value;
    
    if (!login || !senha) {
    mensagem.textContent = "Informe seu usuário e sua senha.";
    return;
    }

    try {
        // Consulta os usuários cadastrados
        const resposta = await fetch(API_URL);

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar os usuários.");
        }

        const usuarios = await resposta.json();

        // Procura um usuário com login e senha correspondentes
        const usuarioEncontrado = usuarios.find(usuario =>
            usuario.login.toLowerCase() === login.toLowerCase() &&
            usuario.senha === senha
        );

        // Verifica se o usuário foi encontrado
        if (!usuarioEncontrado) {
            mensagem.textContent = "Usuário ou senha incorretos.";
            return;
        }

        // Armazena os dados da sessão
        const sessao = {
            id: usuarioEncontrado.id,
            nome: usuarioEncontrado.nome,
            login: usuarioEncontrado.login,
            email: usuarioEncontrado.email,
            admin: usuarioEncontrado.admin
        };

        sessionStorage.setItem("usuarioLogado", JSON.stringify(sessao));

        mensagem.textContent = "Login realizado com sucesso!";

        // Redireciona para a página inicial
        setTimeout(() => {
            window.location.href = "index.html";
        }, 1000);

    } catch (erro) {
        console.error("Erro no login:", erro);

        mensagem.textContent =
            "Não foi possível realizar o login. Verifique se o servidor está funcionando.";
    }

})
};
