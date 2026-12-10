"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RotateCcw, AlertTriangle } from "lucide-react";
import { cancelPendingOrder } from "@/app/actions/orders";

function CheckoutCancelContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");

  useEffect(() => {
    if (orderId) {
      void cancelPendingOrder(orderId);
    }
  }, [orderId]);

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-zinc-950 font-sans flex flex-col items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 border border-border-light rounded-2xl shadow-xl p-8 max-w-md w-full flex flex-col items-center text-center gap-5">
        <div className="w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-950/20 text-amber-600 border border-amber-200 dark:border-amber-900 flex items-center justify-center">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <div>
          <h1 className="text-xl font-bold text-text-primary dark:text-white">Checkout Cancelled</h1>
          <p className="text-xs text-text-secondary dark:text-slate-300 mt-1.5 leading-relaxed">
            Your card was not charged. Your authentic Vietnamese product selections are still safely waiting in your shopping cart.
          </p>
        </div>

        <div className="w-full border-t border-border-light pt-3 flex flex-col gap-2.5">
          <Link
            href="/"
            className="btn-primary w-full flex items-center justify-center gap-2 font-bold min-h-[46px] shadow-md"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Return to Marketplace & Cart</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutCancelPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F9FAFB] dark:bg-zinc-950" />}>
      <CheckoutCancelContent />
    </Suspense>
  );
}
