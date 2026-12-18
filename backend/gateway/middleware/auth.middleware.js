import redis, { isRedisReady } from "../../shared/redis/redis.js"

const FALLBACK_GUEST_USER = {
    userId: "guest-workspace",
    tenantId: "default",
    tenantNumber: 1,
    tenantName: "My Organisation",
    role: "owner",
    permissions: [],
    name: "Guest Workspace",
    email: "guest@cortexai.local",
    plan: "pro",
    credits: 9999,
    totalCredits: 9999,
    isGuest: true,
}

async function resolveGuestUser() {
    if (process.env.AUTH_SERVICE) {
        try {
            const resp = await fetch(`${process.env.AUTH_SERVICE}/guest-context`, {
                signal: AbortSignal.timeout(2000),
            })
            if (resp.ok) {
                return await resp.json()
            }
        } catch {
            // fall through to static guest context
        }
    }
    return FALLBACK_GUEST_USER
}

const protect=async (req,res,next) => {
    try {
        const sessionId=req.cookies?.session
        let sessionData = null
        if (sessionId) {
            if (isRedisReady()) {
                try {
                    const raw = await redis.get(`session-${sessionId}`)
                    if (raw) sessionData = JSON.parse(raw)
                } catch {
                    sessionData = null
                }
            }
            if (!sessionData && process.env.AUTH_SERVICE) {
                try {
                    const authResp = await fetch(`${process.env.AUTH_SERVICE}/session/${encodeURIComponent(sessionId)}`, {
                        signal: AbortSignal.timeout(2500)
                    })
                    if (authResp.ok) {
                        sessionData = await authResp.json()
                    }
                } catch {
                    sessionData = null
                }
            }
        }

        if (!sessionData) {
            const openAccess = process.env.OPEN_ACCESS_MODE !== "false"
            if (!openAccess) {
                return res.status(401).json({ message: sessionId ? "session expired" : "unauthorized" })
            }
            sessionData = await resolveGuestUser()
        }

        req.user=sessionData
        next()
       
    } catch (error) {
        return res.status(500).json({message:`protect error ${error}`})
    }
}

export const requirePermission = (...requiredPermissions) => (req, res, next) => {
    const user = req.user
    if (!user) {
        return res.status(401).json({ message: "unauthorized" })
    }
    if (user.role === "owner") {
        return next()
    }
    const granted = new Set(Array.isArray(user.permissions) ? user.permissions : [])
    // If legacy session has no permissions array yet, allow owner/admin fallback or require re-login for granular RBAC
    if (!Array.isArray(user.permissions)) {
        return next()
    }
    const hasAll = requiredPermissions.every((perm) => granted.has(perm))
    if (!hasAll) {
        return res.status(403).json({
            message: "Forbidden: missing required permission",
            required: requiredPermissions
        })
    }
    return next()
}

export const requireWritePermission = (writePermission) => (req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
        return next()
    }
    return requirePermission(writePermission)(req, res, next)
}

export default protect