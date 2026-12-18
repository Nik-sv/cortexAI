import redis, { isRedisReady } from "../../../shared/redis/redis.js"

const Limits = {
    chat: 20,
    coding: 5,
    pdf: 5,
    ppt: 5,
    image: 5,
    search: 5
}

const memoryCounters = new Map()

export const checkAgentLimit = async (userId, agent) => {
    const max = Limits[agent] || Limits["chat"]
    const key = `rate:${userId}:${agent}`

    let count = 1
    let ttl = 60

    if (isRedisReady()) {
        try {
            count = await redis.incr(key)
            if (count == 1) {
                await redis.expire(key, 60)
            }
            ttl = await redis.ttl(key)
        } catch {
            count = 1
            ttl = 60
        }
    } else {
        const now = Date.now()
        const entry = memoryCounters.get(key)
        if (!entry || now > entry.expiresAt) {
            memoryCounters.set(key, { count: 1, expiresAt: now + 60000 })
            count = 1
            ttl = 60
        } else {
            entry.count += 1
            count = entry.count
            ttl = Math.max(1, Math.ceil((entry.expiresAt - now) / 1000))
        }
    }

    if (count > max) {
        const minutes = Math.floor(ttl / 60)
        const seconds = (ttl % 60)
        const time = minutes > 0 ? ` ${minutes}m : ${seconds}s` : `${seconds}s`

        const error = new Error(`Rate limit exceeded for ${agent}.`);
        error.status = 429
        error.data = {
            success: false,
            agent,
            limit: max,
            remainingTime: ttl,
            retryAfter: time,
            message: `You have reached the ${agent} limit (${max} requests/minute). Try again in ${time}.`
        }

        throw error
  
}

return {
    remaining: max - count,
    limit: max
 
}
  

   
}