import express from "express"
import { createOrder, getAdminBillingStats, verifyPayment } from "../controllers/billing.controller.js"
const router=express.Router()
router.post("/create",createOrder)
router.post("/verify",verifyPayment)
router.get("/admin/stats",getAdminBillingStats)

export default router