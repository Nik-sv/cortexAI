import { CheckCircle2, CreditCard, Sparkles, Wallet } from "lucide-react";

export default function BillingTab({ billing, planBreakdown = {} }) {
  const plans = billing?.plans || [];
  const payments = billing?.payments || [];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const subscribers = planBreakdown[plan.id] || 0;
          return (
            <div
              key={plan.id}
              className="bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium uppercase tracking-wider text-deep-teal">
                  {plan.name} Tier
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11.5px] font-medium bg-surface-subtle text-ink-secondary">
                  {subscribers} users
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-headline text-[30px] font-medium text-ink-primary">
                  ₹{plan.amount}
                </span>
                <span className="text-[12.5px] text-ink-secondary">
                  / {plan.validity} days
                </span>
              </div>
              <div className="text-[13px] text-ink-secondary flex items-center gap-1.5">
                <Sparkles size={13} className="text-warm-bronze" />
                {plan.credits} credits included
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-deep-teal-container text-deep-teal flex items-center justify-center">
            <Wallet size={18} />
          </div>
          <div>
            <div className="text-[12px] font-medium text-ink-secondary">
              Gross Revenue
            </div>
            <div className="font-headline text-[24px] font-medium text-ink-primary">
              ₹{(billing?.totalRevenue || 0).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-trend-up-container text-trend-up flex items-center justify-center">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div className="text-[12px] font-medium text-ink-secondary">
              Paid Orders
            </div>
            <div className="font-headline text-[24px] font-medium text-ink-primary">
              {billing?.completedPayments || 0} / {billing?.totalPayments || 0}
            </div>
          </div>
        </div>

        <div className="bg-surface-card border border-border-subtle rounded-xl p-5 shadow-[0_1px_2px_rgba(26,26,26,0.03)] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-warm-bronze-container text-warm-bronze flex items-center justify-center">
            <CreditCard size={18} />
          </div>
          <div>
            <div className="text-[12px] font-medium text-ink-secondary">
              Razorpay Gateway
            </div>
            <div className="font-mono text-[13px] font-medium text-ink-primary mt-0.5">
              {billing?.razorpayConfigured ? "Live keys active" : "Sandbox placeholder"}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <h3 className="text-[16px] font-semibold text-ink-primary mb-3">
          Payment Ledger
        </h3>
        {payments.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-ink-secondary border border-dashed border-border-subtle rounded-lg">
            No Razorpay payment orders recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border-subtle text-[12px] text-ink-secondary">
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Credits</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="py-2.5 pr-4 font-mono text-ink-primary">
                      {p.orderId}
                    </td>
                    <td className="py-2.5 pr-4 capitalize text-ink-primary">
                      {p.plan}
                    </td>
                    <td className="py-2.5 pr-4 text-ink-primary">₹{p.amount}</td>
                    <td className="py-2.5 pr-4 font-mono text-warm-bronze">
                      +{p.credits}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11.5px] font-medium capitalize ${
                          p.status === "paid"
                            ? "bg-trend-up-container text-on-trend-up-container"
                            : "bg-warm-bronze-container text-on-warm-bronze-container"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
