
const API_URL = "http://localhost:3000/usuarios";

const formulario = document.getElementById("formCadastro");
const mensagem = document.getElementById("mensagem");

if (formulario) {
    formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Recupera os valores preenchidos
    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const login = document.getElementById("login").value.trim();
    const senha = document.getElementById("senha").value;
    const confirmarSenha = document.getElementById("confirmarSenha").value;

    // Valida os campos
    if (!nome || !email || !login || !senha || !confirmarSenha) {
        mensagem.textContent = "Preencha todos os campos.";
        return;
    }

    if (senha !== confirmarSenha) {
        mensagem.textContent = "As senhas não coincidem.";
        return;
    }

    if (senha.length < 3) {
        mensagem.textContent = "A senha deve possuir pelo menos 3 caracteres.";
        return;
    }

    try {
        // Consulta os usuários cadastrados
        const resposta = await fetch(API_URL);

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar os usuários.");
        }

        const usuarios = await resposta.json();

        // Verifica se o login já existe
        const loginExiste = usuarios.some(
            usuario => usuario.login.toLowerCase() === login.toLowerCase()
        );

        if (loginExiste) {
            mensagem.textContent = "Este usuário já está cadastrado.";
            return;
        }

        // Verifica se o e-mail já existe
        const emailExiste = usuarios.some(
            usuario => usuario.email.toLowerCase() === email.toLowerCase()
        );

        if (emailExiste) {
            mensagem.textContent = "Este e-mail já está cadastrado.";
            return;
        }

        // Monta o objeto do novo usuário
        const novoUsuario = {
            nome: nome,
            email: email,
            login: login,
            senha: senha,
            admin: false
        };

        // Envia os dados para o JSON Server
        const cadastro = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(novoUsuario)
        });

        if (!cadastro.ok) {
            throw new Error("Não foi possível realizar o cadastro.");
        }

        mensagem.textContent = "Cadastro realizado com sucesso!";

        formulario.reset();

        // Redireciona para a tela de login
        setTimeout(() => {
            window.location.href = "login.html";
        }, 1500);

    } catch (erro) {
        console.error("Erro no cadastro:", erro);
        mensagem.textContent =
            "Erro ao realizar cadastro. Verifique se o servidor está funcionando.";
    }

})
};
