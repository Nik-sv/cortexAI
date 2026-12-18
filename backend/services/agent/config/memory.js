import redis, { isRedisReady } from "../../../shared/redis/redis.js"
import { getMessages } from "../utils/getMessages.js"

const memoryFallback = new Map()

export const getMemory = async (conversationId) => {
    const key = `messages-${conversationId}`
    if (isRedisReady()) {
        try {
            const cached = await redis.get(key)
            if (cached) {
                return JSON.parse(cached)
            }
            const messages = await getMessages(conversationId)
            await redis.set(key, JSON.stringify(messages), "EX", 24 * 60 * 60)
            return messages
        } catch {
            // fall through to memory/chat fallback
        }
    }

    if (memoryFallback.has(key)) {
        return memoryFallback.get(key)
    }
    const messages = await getMessages(conversationId)
    memoryFallback.set(key, messages)
    return messages
}

export const addMessage = async (conversationId, role, content) => {
    const key = `messages-${conversationId}`
    let messages = []

    if (isRedisReady()) {
        try {
            const rawMessages = await redis.get(key)
            messages = rawMessages ? JSON.parse(rawMessages) : []
            messages.push({ role, content })
            if (messages.length > 20) messages.shift()
            await redis.set(key, JSON.stringify(messages))
            return
        } catch {
            // fall through
        }
    }

    messages = [...(memoryFallback.get(key) || [])]
    messages.push({ role, content })
    if (messages.length > 20) messages.shift()
    memoryFallback.set(key, messages)
}
