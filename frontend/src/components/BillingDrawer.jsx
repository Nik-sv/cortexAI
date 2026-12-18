import { AnimatePresence, motion } from "motion/react";
import { Crown, X } from "lucide-react";
import { useSelector } from "react-redux";
import { createOrder } from "../features/createOrder";
import { verifyPayment } from "../features/verifyPayment";

export default function BillingDrawer({ open, onClose }) {
  const { userData } = useSelector((state) => state.user);

  const handleUpgrade = async (plan) => {
    try {
      const data = await createOrder(plan);
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data?.order?.amount,
        currency: data?.order?.currency,
        name: "Cairn AI",
        description: `${data?.plan?.name} Plan`,
        order_id: data?.order?.id,
        handler: async (response) => {
          await verifyPayment(response);
        },
        theme: { color: "#135E5B" },
      };
      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.35 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.22 }}
            className="fixed right-0 top-0 z-50 h-screen w-[380px] max-w-full bg-surface-card border-l border-border-hairline shadow-xl flex flex-col"
          >
            <div className="flex items-center justify-between p-5 border-b border-border-hairline">
              <div>
                <h2 className="font-headline text-[22px] font-medium text-ink-primary">
                  Plans &amp; Credits
                </h2>
                <p className="text-[13px] text-ink-secondary">
                  Manage workspace compute allocation
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-surface-subtle hover:bg-border-hairline/60 flex items-center justify-center text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5">
              <div className="rounded-xl bg-alabaster border border-border-hairline p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[12px] text-ink-secondary">Current Plan</p>
                    <h3 className="font-headline text-[22px] font-medium text-ink-primary capitalize">
                      {userData?.plan || "free"}
                    </h3>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-warm-bronze-container text-on-warm-bronze-container flex items-center justify-center">
                    <Crown size={17} />
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-[12px] font-mono text-ink-secondary mb-1.5">
                    <span>Available Credits</span>
                    <span>
                      {userData?.credits || 0} / {userData?.totalCredits || 100}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className="h-full bg-deep-teal transition-all duration-500 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          ((userData?.credits || 0) / (userData?.totalCredits || 100)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 flex-1 overflow-auto space-y-3.5">
              <div className="rounded-xl border border-border-hairline bg-surface-card p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-ink-primary">
                    Starter Plan
                  </h3>
                  <span className="text-[11px] font-medium bg-surface-subtle text-ink-secondary px-2 py-0.5 rounded-full">
                    500 Credits
                  </span>
                </div>
                <p className="font-headline text-[26px] font-medium text-deep-teal mt-2">
                  ₹199
                </p>
                <button
                  type="button"
                  onClick={() => handleUpgrade("starter")}
                  className="mt-3 w-full rounded-lg bg-ink-primary text-surface-card py-2 text-[13px] font-medium hover:opacity-90 cursor-pointer"
                >
                  Upgrade to Starter
                </button>
              </div>

              <div className="rounded-xl border border-deep-teal/35 bg-deep-teal-container/40 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-ink-primary">
                    Pro Plan
                  </h3>
                  <span className="text-[11px] font-medium bg-warm-bronze-container text-on-warm-bronze-container px-2 py-0.5 rounded-full">
                    1000 Credits
                  </span>
                </div>
                <p className="font-headline text-[26px] font-medium text-deep-teal mt-2">
                  ₹499
                </p>
                <button
                  type="button"
                  onClick={() => handleUpgrade("pro")}
                  className="mt-3 w-full rounded-lg bg-deep-teal text-white py-2 text-[13px] font-medium hover:opacity-90 cursor-pointer"
                >
                  Upgrade to Pro
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
