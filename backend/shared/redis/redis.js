import Redis from "ioredis"

const redis = new Redis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
    enableOfflineQueue: false,
    connectTimeout: 1000,
    maxRetriesPerRequest: 1,
    retryStrategy(times) {
        return Math.min(times * 1000, 15000)
    }
})

let lastErrorLogAt = 0

redis.on("connect", () => {
    console.log("redis connected")
})

redis.on("error", (err) => {
    const now = Date.now()
    if (now - lastErrorLogAt > 15000) {
        lastErrorLogAt = now
        console.log("redis error", err?.message || err)
    }
})

export const isRedisReady = () => redis.status === "ready"

export default redis
