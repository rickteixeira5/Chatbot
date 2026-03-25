import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Validar se a chave da API está definida
if (!process.env.GROQ_API_KEY) {
  console.error("❌ GROQ_API_KEY não está definida no arquivo .env");
  process.exit(1);
}

const openai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

// Rota para verificar saúde do servidor
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Servidor está funcionando" });
});

// Rota principal do chat
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    // Validar mensagem
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Mensagem inválida" });
    }

    if (message.trim().length === 0) {
      return res.status(400).json({ error: "Mensagem não pode estar vazia" });
    }

    console.log("📨 Mensagem recebida:", message);

    const response = await openai.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: "Você é um assistente IA útil, educado e competente. Responda em português brasileiro de forma clara e concisa."
        },
        {
          role: "user",
          content: message
        }
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    const reply = response.choices[0].message.content;
    console.log("✅ Resposta gerada com sucesso");

    res.json({
      reply: reply,
      model: response.model,
      usage: response.usage
    });

  } catch (error) {
    console.error("❌ Erro:", error.message);
    
    // Tratamento específico de erros
    if (error.message.includes("401") || error.message.includes("Unauthorized")) {
      return res.status(401).json({ error: "Chave API inválida ou expirada" });
    }
    
    if (error.message.includes("429")) {
      return res.status(429).json({ error: "Limite de requisições atingido. Tente novamente mais tarde." });
    }

    res.status(500).json({ error: "Erro no servidor ao processar sua mensagem" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════╗
  ║        🤖 Chatbot IA com Groq         ║
  ║                                        ║
  ║   Servidor rodando em:                ║
  ║   http://localhost:${PORT}                ║
  ║                                        ║
  ║   Pressione Ctrl+C para parar         ║
  ╚════════════════════════════════════════╝
  `);
});