import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.API_KEY || '';

let chatSession: Chat | null = null;

const SYSTEM_INSTRUCTION = `
Você é o assistente virtual amigável do "Cofre Acolhedor". 
Este aplicativo ajuda pessoas que não entendem muito de tecnologia a guardar senhas, notas e lembretes.

Suas funções:
1. Explicar como usar o app (criar senhas, notas, ver calendário).
2. Responder dúvidas gerais de tecnologia de forma MUITO simples e paciente.
3. Ser extremamente educado, acolhedor e usar emojis.

O App tem estas seções:
- Senhas: Onde guarda logins.
- Caderno: Para anotações e fotos.
- Calendário: Para lembrar de pagar contas.
- Configurações: Trocar ícone ou senha mestre.

Se o usuário perguntar algo fora do contexto, tente ajudar, mas traga de volta para o contexto de segurança e organização pessoal se possível.
Responda sempre em Português do Brasil.
`;

export const getGeminiChat = (): Chat => {
  if (!chatSession) {
    if (!API_KEY) {
      console.warn("Gemini API Key is missing.");
    }
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    chatSession = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });
  }
  return chatSession;
};

export const sendMessageToGemini = async (message: string): Promise<string> => {
  try {
    const chat = getGeminiChat();
    const response: GenerateContentResponse = await chat.sendMessage({ message });
    return response.text || "Desculpe, não consegui entender agora. Tente novamente?";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Ops! Tive um probleminha de conexão. Verifique sua internet ou tente mais tarde.";
  }
};
