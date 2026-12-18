import express from "express"
import { deductCredits, getAdminUsers, getGuestContext, getSessionById, localLogin, login, logOut, updateAdminUser, updateUserPayment } from "../controllers/auth.controller.js"
import { addAllowedDomain, deleteAllowedDomain, getCurrentTenant, listTenantAccounts, updateAccountRole, updateAllowedDomain, updateCurrentTenant } from "../controllers/tenant.controller.js"

const router=express.Router()

router.post("/login",login)
router.post("/local-login",localLogin)
router.get("/logout",logOut)
router.get("/session/:sessionId",getSessionById)
router.get("/guest-context",getGuestContext)
router.post("/update-plan",updateUserPayment)
router.post("/deduct-credits",deductCredits)
router.get("/admin/users",getAdminUsers)
router.patch("/admin/users/:id",updateAdminUser)
router.get("/tenant/current",getCurrentTenant)
router.patch("/tenant/current",updateCurrentTenant)
router.post("/tenant/domains",addAllowedDomain)
router.patch("/tenant/domains/:domainId",updateAllowedDomain)
router.delete("/tenant/domains/:domainId",deleteAllowedDomain)
router.get("/accounts",listTenantAccounts)
router.patch("/accounts/:id/role",updateAccountRole)
export default router