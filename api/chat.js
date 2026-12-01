function gerarRespostaLocal(mensagem, dados) {
  const texto = (mensagem || "").toLowerCase();
  const projetos = dados?.projetos || [];
  const experiencias = dados?.Experiencia || dados?.experiencia || [];
  const formacao = dados?.formacao || dados?.Formacao || [];
  const sobre = dados?.sobre || dados?.perfil || {};

  if (texto.includes("projeto") || texto.includes("portfólio") || texto.includes("portfolio")) {
    if (projetos.length === 0) {
      return "O portfólio conta com projetos nas áreas de Programação e Dados & Análises. Clique nos cards da tela inicial para explorar os detalhes e repositórios.";
    }
    const lista = projetos
      .map((p) => `• ${p.titulo} (${p.tags || p.categoriaId})`)
      .join("\n");
    return `Aqui estão os principais projetos cadastrados no portfólio de Erik:\n\n${lista}\n\nVocê pode clicar nas categorias na tela principal para ver os detalhes e links de cada um.`;
  }

  if (texto.includes("forma") || texto.includes("estudo") || texto.includes("curso") || texto.includes("faculdade")) {
    if (Array.isArray(formacao) && formacao.length > 0) {
      const lista = formacao
        .map((f) => `• ${f.curso || f.titulo} — ${f.instituicao || ""}`)
        .join("\n");
      return `Formação acadêmica de Erik Ribeiro Café:\n\n${lista}`;
    }
    return "Você pode conferir todos os detalhes da formação acadêmica e certificações clicando no botão 'Sobre mim' no canto inferior direito.";
  }

  if (texto.includes("experi") || texto.includes("trabalho") || texto.includes("emprego") || texto.includes("aché")) {
    if (Array.isArray(experiencias) && experiencias.length > 0) {
      const lista = experiencias
        .map((e) => `• ${e.cargo} na ${e.empresa}`)
        .join("\n");
      return `Experiência profissional de Erik:\n\n${lista}`;
    }
  }

  if (texto.includes("mora") || texto.includes("onde") || texto.includes("local") || texto.includes("cidade")) {
    return sobre.localizacao
      ? `Erik reside em ${sobre.localizacao}.`
      : "Erik está localizado em Guarulhos - SP. Para formas de contato, clique no botão 'Sobre mim' no rodapé da página.";
  }

  if (texto.includes("tecnologia") || texto.includes("linguagem") || texto.includes("ferramenta") || texto.includes("power bi") || texto.includes("python")) {
    return "Erik atua com desenvolvimento e análise de dados utilizando tecnologias como Python, Power BI (DAX e Power Query), Excel/VBA, JavaScript, HTML/CSS e Git/GitHub.";
  }

  return "Olá! Posso te ajudar a explorar os projetos de Programação e Dados & Análises, além da formação e experiências de Erik Ribeiro Café. Clique em uma das sugestões abaixo ou acesse 'Sobre mim' para contato direto.";
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ erro: 'Método não permitido' });
  }

  const { mensagem, dadosPortfolio } = req.body || {};
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(200).json({
      resposta: gerarRespostaLocal(mensagem, dadosPortfolio)
    });
  }

  const promptSystem = `Você é o assistente virtual do portfólio de Erik Ribeiro Café.
Responda de forma clara, amigável e objetiva em português (máximo de 3 parágrafos curtos).
Baseie suas respostas estritamente nos dados do portfólio abaixo:
${JSON.stringify(dadosPortfolio || {})}

Pergunta do usuário: ${mensagem}`;

  const modelos = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash'
  ];

  for (const modelo of modelos) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey.trim()}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: promptSystem }]
              }
            ]
          })
        }
      );

      if (!response.ok) {
        console.warn(`Modelo ${modelo} indisponível (status ${response.status}). Tentando próximo...`);
        continue;
      }

      const data = await response.json();
      const textoResposta = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (textoResposta) {
        return res.status(200).json({ resposta: textoResposta });
      }
    } catch (erro) {
      console.warn(`Falha de rede no modelo ${modelo}:`, erro.message);
    }
  }

  // Se todos os modelos estiverem indisponíveis, responde usando os dados locais sem exibir erro ao visitante
  return res.status(200).json({
    resposta: gerarRespostaLocal(mensagem, dadosPortfolio)
  });
}