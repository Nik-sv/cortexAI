import express from "express"
import dotenv from "dotenv"
import proxy from "express-http-proxy"
dotenv.config()
import cors from "cors"
import cookieParser from "cookie-parser"
import { getCurrentUser } from "./controllers/user.controller.js"
import { getAdminOverview } from "./controllers/admin.controller.js"
import protect, { requirePermission, requireWritePermission } from "./middleware/auth.middleware.js"
import { proxyWithHeader } from "./utils/proxyWithHeader.js"
import morgan from "morgan"
const port =process.env.PORT

const app=express()
const allowedOrigins = new Set(
    [process.env.FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"].filter(Boolean)
)
app.use(cors({
    origin:(origin, cb)=>{
        if(!origin || allowedOrigins.has(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)){
            return cb(null, true)
        }
        return cb(null, false)
    },
    credentials:true
}))
app.use(morgan("dev"))
app.use(cookieParser())
app.use((req,res,next)=>{
    delete req.headers.expect
    next()
})
app.use("/api/auth",proxy(process.env.AUTH_SERVICE))
app.use("/api/files",proxy(process.env.AGENT_SERVICE,{
    proxyReqPathResolver:(req)=>`/files${req.url}`
}))
app.use("/api/chat",protect,proxyWithHeader(process.env.CHAT_SERVICE))
app.use("/api/agent",protect,proxyWithHeader(process.env.AGENT_SERVICE))
app.use("/api/billing",protect,proxyWithHeader(process.env.BILLING_SERVICE))
app.get("/api/admin/overview",protect,getAdminOverview)
app.use("/api/admin/users",protect,proxyWithHeader(process.env.AUTH_SERVICE,"/admin/users"))
app.use("/api/studio/tenant",protect,requirePermission("AIStudio.View"),requireWritePermission("AIStudio.Tenant.Manage"),proxyWithHeader(process.env.AUTH_SERVICE,"/tenant"))
app.use("/api/studio/accounts",protect,requirePermission("AIStudio.Users.View"),requireWritePermission("AIStudio.Users.AssignRole"),proxyWithHeader(process.env.AUTH_SERVICE,"/accounts"))
app.use("/api/studio/providers",protect,requirePermission("AIStudio.Provider.View"),requireWritePermission("AIStudio.Provider.Manage"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/providers"))
app.use("/api/studio/dashboard",protect,requirePermission("AIStudio.View"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/dashboard"))
app.use("/api/studio/analytics",protect,requirePermission("AIStudio.Usage.View"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/analytics"))
app.use("/api/studio/usage-logs",protect,requirePermission("AIStudio.Usage.View"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/usage-logs"))
app.use("/api/studio/knowledge-bases",protect,requirePermission("AIStudio.Knowledge.View"),requireWritePermission("AIStudio.Knowledge.Edit"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/knowledge-bases"))
app.use("/api/studio/jobs",protect,requirePermission("AIStudio.Monitor.View"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/jobs"))
app.use("/api/studio/templates",protect,requirePermission("AIStudio.View"),requireWritePermission("AIStudio.Agent.Edit"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/templates"))
app.use("/api/studio/tools",protect,requirePermission("AIStudio.Tool.View"),requireWritePermission("AIStudio.Tool.Manage"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/tools"))
app.post("/api/studio/chatbots/:id/publish",protect,requirePermission("AIStudio.Chatbot.Publish"))
app.use("/api/studio/chatbots",protect,requirePermission("AIStudio.Chatbot.View"),requireWritePermission("AIStudio.Chatbot.Edit"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/chatbots"))
app.post("/api/studio/agents/:id/publish",protect,requirePermission("AIStudio.Agent.Publish"))
app.use("/api/studio/agents",protect,requirePermission("AIStudio.Agent.View"),requireWritePermission("AIStudio.Agent.Edit"),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/agents"))
app.use("/api/studio/versions",protect,requirePermission("AIStudio.View"),(req,res,next)=>req.path.endsWith("/run")?next():requireWritePermission("AIStudio.Agent.Publish")(req,res,next),proxyWithHeader(process.env.AGENT_SERVICE,"/studio/versions"))
app.get("/api/me",protect,getCurrentUser)
app.get("/",(req,res)=>{
    res.json({message:"hello from gateway v5"})
})

app.listen(port,()=>{
    console.log(`gateway started at ${port}`)
})
