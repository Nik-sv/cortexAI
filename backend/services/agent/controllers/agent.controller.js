import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
import { recordUsage } from "../utils/usageTracker.js"


const isPlaceholderKey = (val) => !val || /^add\b/i.test(val.trim())

const hasRequiredLlmKey = (agentName) => {
    switch ((agentName || "auto").toLowerCase()) {
        case "coding":
            return !isPlaceholderKey(process.env.OPENROUTER_API_KEY)
        case "imageanalyzer":
            return !isPlaceholderKey(process.env.GOOGLE_API_KEY)
        default:
            return !isPlaceholderKey(process.env.GROQ_API_KEY)
    }
}

export const agent=async (req,res,next) => {
    const startedAt = Date.now()
    const {prompt,conversationId,agent}=req.body
    const userId=req.headers["x-user-id"]
    const tenantId=req.headers["x-tenant-id"] || "default"
    try {
        const file=req.file
        console.log("file",file)
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`,{
            conversationId,role:"user",content:prompt
        })

        let result
        if (!hasRequiredLlmKey(agent)) {
            result = {
                aiResponse: `Local mode active — received: "${prompt}".\n\nTo enable live AI responses for the **${agent || "auto"}** agent, replace the placeholder API key in \`backend/services/agent/.env\` (such as \`GROQ_API_KEY\`, \`GOOGLE_API_KEY\`, or \`OPENROUTER_API_KEY\`) and restart the agent service.`,
                images: [],
                artifacts: []
            }
        } else {
            result=await graph.invoke({
                prompt,conversationId,agent,userId,file
            })
        }
        console.log("result",result)
       await addMessage(conversationId,"user",prompt)
        await addMessage(conversationId,"assistant",result.aiResponse)
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`,{
            conversationId,role:"assistant",content:result?.aiResponse,images:result?.images,artifacts:result?.artifacts
        })
        await recordUsage({
            tenantId,
            userId,
            targetType: "agent",
            targetId: result?.agent || agent || "auto",
            targetName: result?.agent || agent || "auto",
            providerKey: (agent || "auto").toLowerCase(),
            durationMs: Date.now() - startedAt,
            status: "success"
        })
        return res.status(200).json({
            answer:result?.aiResponse,
            images:result?.images,
            artifacts:result?.artifacts
        })
       
    } catch (error) {
       await recordUsage({
           tenantId,
           userId,
           targetType: "agent",
           targetId: agent || "auto",
           targetName: agent || "auto",
           providerKey: (agent || "auto").toLowerCase(),
           durationMs: Date.now() - startedAt,
           status: "failed",
           error: error?.message || String(error)
       })
       next(error)
    }
}

export const getAdminAgentConfig = async (req, res) => {
    try {
        const integrations = {
            groq: !isPlaceholderKey(process.env.GROQ_API_KEY),
            google: !isPlaceholderKey(process.env.GOOGLE_API_KEY),
            openrouter: !isPlaceholderKey(process.env.OPENROUTER_API_KEY),
            tavily: !isPlaceholderKey(process.env.TAVILY_API_KEY),
            s3: !isPlaceholderKey(process.env.AWS_ACCESS_KEY_ID) && !isPlaceholderKey(process.env.AWS_SECRET_KEY) && !isPlaceholderKey(process.env.AWS_BUCKET_NAME),
            qdrant: !isPlaceholderKey(process.env.QDRANT_API_KEY) && !isPlaceholderKey(process.env.QDRANT_URL)
        }

        const agents = [
            { id: "chat", name: "Neural Chat", provider: "Groq", model: "openai/gpt-oss-120b", rateLimit: 20, creditCost: 1, ready: integrations.groq },
            { id: "search", name: "Web Intelligence", provider: "Groq + Tavily", model: "openai/gpt-oss-120b", rateLimit: 5, creditCost: 5, ready: integrations.groq && integrations.tavily },
            { id: "coding", name: "Code Architect", provider: "OpenRouter", model: "deepseek/deepseek-chat", rateLimit: 5, creditCost: 10, ready: integrations.openrouter },
            { id: "imageAnalyzer", name: "Vision Analyzer", provider: "Google GenAI", model: "gemini-3.5-flash-lite", rateLimit: 5, creditCost: 10, ready: integrations.google },
            { id: "pdf", name: "PDF Synthesizer", provider: "Groq + Qdrant", model: "gemini-embedding-001", rateLimit: 5, creditCost: 10, ready: integrations.groq },
            { id: "ppt", name: "Deck Generator", provider: "Groq + PptxGen", model: "openai/gpt-oss-120b", rateLimit: 5, creditCost: 10, ready: integrations.groq }
        ]

        return res.status(200).json({ integrations, agents })
    } catch (error) {
        return res.status(500).json({ message: `admin agent config error ${error}` })
    }
}