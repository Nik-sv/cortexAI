import axios from "axios"
import { PLANS } from "../config/Plans.js"
import razorpay from "../config/razorpay.js"
import Payment from "../models/payment.model.js"
import crypto from "crypto"
export const createOrder = async (req, res) => {
    try {
        const { plan } = req.body
        const userId = req.headers["x-user-id"]
        const selectedPlan = PLANS[plan]

        if (!selectedPlan) {
            return res.status(404).json({ message: "plan not found" })
        }

        const order = await razorpay.orders.create({
            amount: selectedPlan.amount * 100,
            currency: "INR",
            receipt: `receipt-${Date.now()}`
        })

        await Payment.create({
            userId,
            orderId: order.id,
            amount: selectedPlan.amount,
            credits: selectedPlan.credits,
            plan: selectedPlan.id,
            currency: order.currency,
            status: "created"
        })

        return res.status(200).json({ order, plan: selectedPlan })



    } catch (error) {
        return res.status(500).json({ message: `create order error ${error}` })
    }
}


export const verifyPayment = async (req,res) => {
    try {
        const {razorpay_order_id, razorpay_payment_id,razorpay_signature} = req.body

        const generateSignature=crypto
                               .createHmac("sha256",process.env.RAZORPAY_KEY_SECRET)
                               .update(`${razorpay_order_id}|${razorpay_payment_id}`)
                               .digest("hex")

 if(generateSignature !== razorpay_signature){
    return res.status(400).json({message:"Payment Verification Failed"})
 }

 const payment=await Payment.findOne({orderId:razorpay_order_id})

 if(!payment){
    return res.status(404).json({message:"Payment Not Found"})
 }

 payment.status="paid"
 payment.paymentId=razorpay_payment_id
 await payment.save()

 const {data}=await axios.post(`${process.env.AUTH_SERVICE}/update-plan`,{userId:payment.userId,plan:payment.plan,credits:payment.credits})
 console.log(data)

 return res.status(200).json({message:"Payment Verified"})

    } catch (error) {
 return res.status(500).json({message:`verify payment error ${error}`})
    }
}

const isPlaceholder = (val) => !val || /^add\b/i.test(val.trim())

export const getAdminBillingStats = async (req, res) => {
    try {
        const payments = await Payment.find().sort({ createdAt: -1 }).limit(50).lean()
        const paidPayments = payments.filter((p) => p.status === "paid")
        const totalRevenue = paidPayments.reduce((sum, p) => sum + (p.amount || 0), 0)
        return res.status(200).json({
            plans: Object.values(PLANS),
            payments,
            totalPayments: payments.length,
            completedPayments: paidPayments.length,
            totalRevenue,
            razorpayConfigured: !isPlaceholder(process.env.RAZORPAY_KEY_ID) && !isPlaceholder(process.env.RAZORPAY_KEY_SECRET)
        })
    } catch (error) {
        return res.status(500).json({ message: `admin billing stats error ${error}` })
    }
}