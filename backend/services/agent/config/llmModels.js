import dotenv from "dotenv"
dotenv.config()
import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai"
import { ChatOpenRouter } from "@langchain/openrouter";
import Provider from "../models/provider.model.js";
import { decryptSecret } from "../utils/secretCrypto.js";
import { OpenAICompatibleChatModel, OpenAICompatibleEmbeddings } from "../utils/openaiCompatModel.js";

let _groq = null;
let _gemini = null;
let _openrouter = null;

function getDefaultGroq() {
    if (!_groq) _groq = new ChatGroq({ model: "openai/gpt-oss-120b" });
    return _groq;
}

function getDefaultGemini() {
    if (!_gemini) _gemini = new ChatGoogleGenerativeAI({ model: "gemini-3.5-flash-lite" });
    return _gemini;
}

function getDefaultOpenRouter() {
    if (!_openrouter) {
        _openrouter = new ChatOpenRouter({
            model: "deepseek/deepseek-chat",
            temperature: 0,
            maxTokens: 2500
        });
    }
    return _openrouter;
}

export const getModel=async (agent)=>{
    switch (agent) {
        case "chat":
        case "groq":
            return getDefaultGroq();
        case "search" :    
           return getDefaultGroq();
        case "coding":
        case "openrouter":
           return getDefaultOpenRouter(); 
        case "imageAnalyzer":
        case "gemini":
           return getDefaultGemini();   
    
        default:
            return getDefaultGroq();
    }
}

export function instantiateChatFromProvider(provider, requestedModelName) {
    const apiKey = decryptSecret(provider.apiKeyEncrypted);
    const activeChatModel =
        requestedModelName ||
        provider.models?.find((m) => m.type === "chat" && m.enabled !== false)?.key ||
        provider.models?.[0]?.key;

    switch (provider.protocol) {
        case "groq":
            return new ChatGroq({
                apiKey: apiKey || process.env.GROQ_API_KEY,
                model: activeChatModel || "openai/gpt-oss-120b",
            });
        case "google":
            return new ChatGoogleGenerativeAI({
                apiKey: apiKey || process.env.GOOGLE_API_KEY,
                model: activeChatModel || "gemini-3.5-flash-lite",
            });
        case "openrouter":
            return new ChatOpenRouter({
                apiKey: apiKey || process.env.OPENROUTER_API_KEY,
                model: activeChatModel || "deepseek/deepseek-chat",
                temperature: 0,
                maxTokens: 2500,
            });
        case "ollama":
        case "openai":
            return new OpenAICompatibleChatModel({
                baseUrl: provider.baseUrl || "http://localhost:11434/v1",
                apiKey,
                model: activeChatModel || "llama3.1",
            });
        default:
            throw new Error(`Unsupported provider protocol: ${provider.protocol}`);
    }
}

export function instantiateEmbeddingFromProvider(provider, requestedModelName) {
    const apiKey = decryptSecret(provider.apiKeyEncrypted);
    const activeEmbedModel =
        requestedModelName ||
        provider.models?.find((m) => m.type === "embedding" && m.enabled !== false)?.key;

    if (provider.protocol === "google") {
        return new GoogleGenerativeAIEmbeddings({
            apiKey: apiKey || process.env.GOOGLE_API_KEY,
            model: activeEmbedModel || "gemini-embedding-001",
        });
    }

    if (provider.protocol === "ollama" || provider.protocol === "openai") {
        return new OpenAICompatibleEmbeddings({
            baseUrl: provider.baseUrl || "http://localhost:11434/v1",
            apiKey,
            model: activeEmbedModel || "nomic-embed-text",
        });
    }

    throw new Error(`Provider protocol "${provider.protocol}" does not support embeddings`);
}

export async function resolveModel({ tenantId = "default", providerKey, modelName, fallbackAgent = "chat" } = {}) {
    if (providerKey) {
        const provider = await Provider.findOne({ tenantId, key: String(providerKey).toLowerCase() }).lean();
        if (provider) {
            return {
                llm: instantiateChatFromProvider(provider, modelName),
                provider,
                modelName: modelName || provider.models?.find((m) => m.type === "chat")?.key || "",
            };
        }
    }

    const defaultProvider = await Provider.findOne({ tenantId, isDefault: true }).lean();
    if (defaultProvider && (defaultProvider.apiKeyEncrypted || defaultProvider.protocol === "ollama")) {
        try {
            return {
                llm: instantiateChatFromProvider(defaultProvider, modelName),
                provider: defaultProvider,
                modelName: modelName || defaultProvider.models?.find((m) => m.type === "chat")?.key || "",
            };
        } catch {
            // Fall back to static env-configured model below
        }
    }

    const llm = await getModel(fallbackAgent);
    return {
        llm,
        provider: null,
        modelName: modelName || fallbackAgent,
    };
}
