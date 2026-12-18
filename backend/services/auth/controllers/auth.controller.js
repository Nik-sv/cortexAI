import mongoose from "mongoose"
import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import Session from "../models/session.model.js"
import Tenant, { ensureDefaultTenant } from "../models/tenant.model.js"
import { getPermissionsForRole, PERMISSIONS } from "../config/permissions.js"
import redis, { isRedisReady } from "../../../shared/redis/redis.js"

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

const ensureUserTenantContext = async (user) => {
    const tenant = user.tenantId
        ? (await Tenant.findById(user.tenantId)) || (await ensureDefaultTenant())
        : await ensureDefaultTenant()

    let changed = false
    if (!user.tenantId) {
        user.tenantId = String(tenant._id)
        changed = true
    }

    if (!user.role) {
        const ownerExists = await User.exists({ tenantId: user.tenantId, role: "owner", _id: { $ne: user._id } })
        user.role = ownerExists ? "builder" : "owner"
        changed = true
    }

    if (!Array.isArray(user.permissions) || user.permissions.length === 0) {
        user.permissions = getPermissionsForRole(user.role)
        changed = true
    }

    if (changed) {
        await user.save()
    }
    return tenant
}

const buildSessionPayload = (user, tenant) => ({
    userId: user._id,
    tenantId: user.tenantId || (tenant ? String(tenant._id) : ""),
    tenantNumber: tenant?.tenantNumber || 1,
    tenantName: tenant?.name || "My Organisation",
    role: user.role || "owner",
    permissions: Array.isArray(user.permissions) && user.permissions.length > 0
        ? user.permissions
        : getPermissionsForRole(user.role || "owner"),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    plan: user.plan,
    credits: user.credits,
    totalCredits: user.totalCredits,
    planExpiresAt: user.planExpiresAt
})

const saveSessionStore = async (sessionId, userId, payload) => {
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000)
    await Session.findOneAndUpdate(
        { sessionId },
        { sessionId, userId: String(userId), payload, expiresAt },
        { upsert: true, new: true }
    )
    if (isRedisReady()) {
        try {
            await redis.set(`user-session-${userId}`, sessionId, "EX", SESSION_TTL_SECONDS)
            await redis.set(`session-${sessionId}`, JSON.stringify(payload), "EX", SESSION_TTL_SECONDS)
        } catch {
            // MongoDB session store remains active when Redis is unavailable
        }
    }
}

const createUserSession = async (res, user, tenant) => {
    const sessionId = crypto.randomUUID()
    const payload = buildSessionPayload(user, tenant)
    await saveSessionStore(sessionId, user._id, payload)

    res.cookie("session", sessionId, {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: SESSION_TTL_SECONDS * 1000
    })
    return payload
}

export const login = async (req, res) => {
    try {
        const { token } = req.body
        const decoded = await getAuth(app).verifyIdToken(token)
        let user = await User.findOne({
            firebaseUid: decoded.uid
        })

        if (!user) {
            const tenant = await ensureDefaultTenant()
            const ownerExists = await User.exists({ tenantId: String(tenant._id), role: "owner" })
            const role = ownerExists ? "builder" : "owner"
            user = await User.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture,
                tenantId: String(tenant._id),
                role,
                permissions: getPermissionsForRole(role)
            })
        }

        const tenant = await ensureUserTenantContext(user)
        const sessionPayload = await createUserSession(res, user, tenant)

        return res.status(200).json({ ...user.toObject(), ...sessionPayload })

    } catch (error) {
        return res.status(500).json({ message: `login error ${error}` })
    }
}

export const localLogin = async (req, res) => {
    try {
        const rawEmail = (req.body?.email || "demo@cortexai.local").trim().toLowerCase()
        const rawName = (req.body?.name || rawEmail.split("@")[0] || "Demo User").trim()
        const localUid = `local:${rawEmail}`

        let user = await User.findOne({ firebaseUid: localUid })
        if (!user) {
            const tenant = await ensureDefaultTenant()
            const ownerExists = await User.exists({ tenantId: String(tenant._id), role: "owner" })
            const role = ownerExists ? "builder" : "owner"
            user = await User.create({
                firebaseUid: localUid,
                name: rawName,
                email: rawEmail,
                avatar: "",
                tenantId: String(tenant._id),
                role,
                permissions: getPermissionsForRole(role)
            })
        } else if (req.body?.name && user.name !== rawName) {
            user.name = rawName
            await user.save()
        }

        const tenant = await ensureUserTenantContext(user)
        const sessionPayload = await createUserSession(res, user, tenant)
        return res.status(200).json({ ...user.toObject(), ...sessionPayload })
    } catch (error) {
        return res.status(500).json({ message: `local login error ${error}` })
    }
}


const extractCookie = (req, name) => {
    if (req.cookies?.[name]) return req.cookies[name]
    const raw = req.headers?.cookie || ""
    for (const part of raw.split(";")) {
        const idx = part.indexOf("=")
        if (idx === -1) continue
        const k = part.slice(0, idx).trim()
        if (k === name) return decodeURIComponent(part.slice(idx + 1).trim())
    }
    return null
}

export const logOut = async (req, res) => {
    try {
        const sessionId = extractCookie(req, "session")
        if (sessionId) {
            await Session.deleteOne({ sessionId }).catch(() => {})
            if (isRedisReady()) {
                await redis.del(`session-${sessionId}`).catch(() => {})
            }
        }

        res.clearCookie("session")
        return res.status(200).json({ message: "logout successfully" })
    } catch (error) {
        return res.status(500).json({ message: `logout error ${error}` })
    }
}

export const getSessionById = async (req, res) => {
    try {
        const { sessionId } = req.params
        if (!sessionId) {
            return res.status(400).json({ message: "sessionId required" })
        }
        const sessionDoc = await Session.findOne({
            sessionId,
            expiresAt: { $gt: new Date() }
        }).lean()
        if (!sessionDoc) {
            return res.status(404).json({ message: "session not found" })
        }
        return res.status(200).json(sessionDoc.payload)
    } catch (error) {
        return res.status(500).json({ message: `get session error ${error}` })
    }
}


export const updateUserPayment = async (req, res) => {
    try {
        const { plan, credits, userId } = req.body
        const user = await User.findById(userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        user.plan = plan
        user.credits += credits
        user.totalCredits += credits
        user.planExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        await user.save()

        await syncUserSession(user)

        return res.status(200).json({ success: true })

    } catch (error) {
        return res.status(500).json({ message: `update user payment error ${error}` })
    }
}


export const getGuestContext = async (req, res) => {
    try {
        const tenant = await ensureDefaultTenant()
        return res.status(200).json({
            userId: "guest-workspace",
            tenantId: String(tenant._id),
            tenantNumber: tenant.tenantNumber || 1,
            tenantName: tenant.name || "My Organisation",
            role: "owner",
            permissions: [...PERMISSIONS],
            name: "Guest Workspace",
            email: "guest@cortexai.local",
            avatar: "",
            plan: "pro",
            credits: 9999,
            totalCredits: 9999,
            isGuest: true,
        })
    } catch (error) {
        return res.status(500).json({ message: `guest context error ${error}` })
    }
}

export const deductCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(200).json({ success: true, credits: 9999, guest: true })
        }
        
        const COST = {

            chat: 1,

            search: 5,

            coding: 10,

            pdf: 10,

            ppt: 10,

            vision: 10

        };

        const user=await User.findById(userId)

        if(!user){
            return res.status(400).json({message:"user not found"})
        }

       const requiredCredits=COST[agent] || 1
        if(user.credits<requiredCredits){
         return res.status(400).json({message:"Not enough credits."})
        }
        user.credits-=requiredCredits
        await user.save()

        await syncUserSession(user)

        return res.status(200).json({ success: true ,credits:user.credits})
    } catch (error) {
 return res.status(500).json({ message: `deduct credits error ${error}` })
    }
}

export const syncUserSession = async (user) => {
    const tenant = user.tenantId ? await Tenant.findById(user.tenantId).lean() : null
    const payload = buildSessionPayload(user, tenant)
    await Session.updateMany(
        { userId: String(user._id), expiresAt: { $gt: new Date() } },
        { $set: { payload } }
    ).catch(() => {})
    if (!isRedisReady()) return
    try {
        const sessionId = await redis.get(`user-session-${user?._id}`)
        if (!sessionId) return
        await redis.set(`session-${sessionId}`, JSON.stringify(payload), "EX", SESSION_TTL_SECONDS)
    } catch {
        // ignore Redis cache failure when offline
    }
}

export const getAdminUsers = async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 }).limit(100).lean()
        const planBreakdown = users.reduce((acc, u) => {
            const p = u.plan || "free"
            acc[p] = (acc[p] || 0) + 1
            return acc
        }, {})
        return res.status(200).json({
            totalUsers: users.length,
            planBreakdown,
            users
        })
    } catch (error) {
        return res.status(500).json({ message: `admin users error ${error}` })
    }
}

export const updateAdminUser = async (req, res) => {
    try {
        const { id } = req.params
        const { plan, credits, creditDelta } = req.body
        const user = await User.findById(id)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        if (typeof plan === "string" && ["free", "starter", "pro"].includes(plan)) {
            user.plan = plan
        }
        if (typeof creditDelta === "number" && Number.isFinite(creditDelta)) {
            user.credits = Math.max(0, (user.credits || 0) + creditDelta)
            if (creditDelta > 0) {
                user.totalCredits = (user.totalCredits || 0) + creditDelta
            }
        } else if (typeof credits === "number" && Number.isFinite(credits)) {
            user.credits = Math.max(0, credits)
            if (credits > (user.totalCredits || 0)) {
                user.totalCredits = credits
            }
        }
        await user.save()
        await syncUserSession(user)
        return res.status(200).json(user)
    } catch (error) {
        return res.status(500).json({ message: `update admin user error ${error}` })
    }
}