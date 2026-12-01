function normalizar(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function limparDadosParaPrompt(dados) {
  if (!dados || typeof dados !== "object") return {};
  const copia = { ...dados };
  if (Array.isArray(copia.categorias)) {
    copia.categorias = copia.categorias.map(({ icone, ...resto }) => resto);
  }
  return copia;
}

function gerarRespostaLocal(mensagem, dados) {
  const q = normalizar(mensagem);
  const projetos = dados?.projetos || [];
  const categorias = dados?.categorias || [];
  const experiencias = dados?.Experiencia || dados?.experiencia || [];
  const formacao = dados?.formacao || dados?.Formacao || [];

  const projetoEncontrado = projetos.find((p) => {
    const titulo = normalizar(p.titulo);
    return (
      q.includes(titulo) ||
      (q.includes("dashboard") && titulo.includes("dashboard")) ||
      (q.includes("people analytics") && titulo.includes("people analytics")) ||
      (q.includes("moeda") && titulo.includes("moeda")) ||
      (q.includes("godot") && titulo.includes("moeda")) ||
      (q.includes("matematica") && titulo.includes("matematica")) ||
      (q.includes("flutter") && titulo.includes("matematica"))
    );
  });

  if (projetoEncontrado) {
    const funcs = (projetoEncontrado.detalhes?.funcionalidades || [])
      .map((f) => `• ${f}`)
      .join("\n");
    const desc = projetoEncontrado.detalhes?.descricaoCompleta || projetoEncontrado.descricao;
    const techs = (projetoEncontrado.tecnologias || []).join(", ");
    return `${projetoEncontrado.titulo} (${projetoEncontrado.status}):\n\n${desc}\n\nTecnologias: ${techs}\n\nPrincipais entregas:\n${funcs}`;
  }

  const categoriaEncontrada = categorias.find(
    (c) => q.includes(normalizar(c.id)) || q.includes(normalizar(c.nome))
  );

  if (categoriaEncontrada && (q.includes("projeto") || q.includes("categoria") || q.includes("tem"))) {
    const filtrados = projetos.filter((p) => p.categoriaId === categoriaEncontrada.id);
    if (filtrados.length === 0) {
      return `Ainda não há projetos publicados na categoria ${categoriaEncontrada.nome}, mas você pode explorar Programação e Dados & Análises.`;
    }
    const lista = filtrados
      .map((p) => `• ${p.titulo} (${p.status}): ${p.descricao}`)
      .join("\n\n");
    return `Projetos na categoria ${categoriaEncontrada.nome}:\n\n${lista}`;
  }

  const todasTecnologias = new Set(["python", "vba", "excel", "power automate", "html", "css", "javascript", "git", "github", "sql"]);
  projetos.forEach((p) => (p.tecnologias || []).forEach((t) => todasTecnologias.add(t)));

  for (const tech of todasTecnologias) {
    const techNorm = normalizar(tech);
    if (techNorm.length >= 2 && new RegExp(`\\b${techNorm}\\b`).test(q)) {
      const projetosComTech = projetos.filter(
        (p) =>
          (p.tecnologias || []).some((t) => normalizar(t).includes(techNorm)) ||
          normalizar(p.detalhes?.descricaoCompleta || "").includes(techNorm)
      );

      if (projetosComTech.length > 0) {
        const detalhesUso = projetosComTech
          .map((p) => `• ${p.titulo}: ${p.descricao}`)
          .join("\n");
        return `Sim! Erik utiliza ${tech.toUpperCase()} na prática. No portfólio, essa tecnologia foi aplicada em:\n\n${detalhesUso}`;
      }

      if (["python", "vba", "excel", "power automate"].includes(techNorm)) {
        return `Sim! Erik utiliza ${tech.toUpperCase()} profissionalmente no Aché Laboratórios Farmacêuticos para criar automações e reduzir erros operacionais.`;
      }
    }
  }

  if (q.includes("projeto") || q.includes("portfolio")) {
    const lista = projetos
      .map((p) => `• ${p.titulo} [${p.categoriaId.toUpperCase()}] — ${p.descricao}`)
      .join("\n\n");
    return `Erik possui ${projetos.length} projetos publicados no portfólio:\n\n${lista}\n\nPergunte sobre qualquer um deles para ver as funcionalidades completas!`;
  }

  if (q.includes("forma") || q.includes("estudo") || q.includes("curso") || q.includes("faculdade") || q.includes("univesp") || q.includes("senai") || q.includes("etec")) {
    const lista = formacao
      .map((f) => `• ${f.curso} — ${f.instituicao} (${f.inicio}–${f.fim})`)
      .join("\n");
    return `Formação acadêmica e técnica de Erik Ribeiro Café:\n\n${lista}`;
  }

  if (q.includes("experi") || q.includes("trabalho") || q.includes("emprego") || q.includes("ache") || q.includes("qualidade")) {
    const lista = experiencias
      .map((e) => {
        const ativs = (e.atividades || []).slice(0, 3).map((a) => `  - ${a}`).join("\n");
        return `• ${e.cargo} na ${e.empresa}:\n${ativs}`;
      })
      .join("\n\n");
    return `Experiência profissional:\n\n${lista}`;
  }

  if (q.includes("mora") || q.includes("onde") || q.includes("local") || q.includes("cidade") || q.includes("contato")) {
    return "Erik reside em Guarulhos - SP. Para links de contato direto (LinkedIn, GitHub e e-mail), clique no botão 'Sobre mim' no canto inferior direito.";
  }

  if (q.includes("tecnologia") || q.includes("linguagem") || q.includes("ferramenta") || q.includes("domina") || q.includes("sabe")) {
    return "As principais tecnologias de Erik são:\n\n• Dados & BI: Power BI, DAX, Power Query, Modelagem Star Schema e Excel/VBA\n• Programação & Automação: Python, Power Automate, JavaScript, HTML/CSS, Dart/Flutter e Godot (GDScript)\n• Versionamento: Git e GitHub";
  }

  return "Posso responder sobre os projetos (como o Dashboard de RH & People Analytics, Aplicativo de Matemática ou Jogo 2D), tecnologias específicas (DAX, Python, Power BI, Flutter), formação ou experiência no Aché. O que você gostaria de saber?";
}

async function obterModelosDisponiveis(apiKey) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return [];

    const data = await res.json();
    const modelosValidos = (data.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          m.name.includes("gemini") &&
          !m.name.includes("embedding") &&
          !m.name.includes("vision") &&
          !m.name.includes("image") &&
          !m.name.includes("tts")
      )
      .map((m) => m.name.replace("models/", ""));

    // Prioriza modelos 'lite' e 'flash' estáveis (menor latência e menos fila 503)
    const lite = modelosValidos.filter((n) => n.includes("lite"));
    const flashEstaveis = modelosValidos.filter((n) => n.includes("flash") && !n.includes("lite") && !n.includes("3.8") && !n.includes("3.7"));
    const flashNovos = modelosValidos.filter((n) => n.includes("3.7") || n.includes("3.8")).reverse();

    return [...new Set([...lite, ...flashEstaveis, ...flashNovos])].slice(0, 3);
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ erro: 'Método não permitido' });
  }

  const { mensagem, dadosPortfolio } = req.body || {};
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return res.status(200).json({
      resposta: gerarRespostaLocal(mensagem, dadosPortfolio)
    });
  }

  const dadosLimpos = limparDadosParaPrompt(dadosPortfolio);

  const promptSystem = `Você é o assistente virtual do portfólio de Erik Ribeiro Café.
Responda em português de forma natural, amigável e concisa (máximo 2 parágrafos curtos ou até 5 tópicos objetivos, sem textos longos).
Baseie suas respostas estritamente nos dados abaixo:
${JSON.stringify(dadosLimpos)}

Pergunta do usuário: ${mensagem}`;

  const modelos = await obterModelosDisponiveis(apiKey);

  for (const modelo of modelos) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          signal: AbortSignal.timeout(8000),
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
      console.warn(`Timeout ou falha no modelo ${modelo}:`, erro.message);
    }
  }

  return res.status(200).json({
    resposta: gerarRespostaLocal(mensagem, dadosPortfolio)
  });
}