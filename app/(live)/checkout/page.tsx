// components/checkout/CheckoutPage.tsx
"use client";

import { useCheckout } from "@/providers/CheckoutProvider";
import { useCart } from "@/providers/CartProvider";
import { Card } from "@/components/ui/card";
import { Zap, ArrowLeft, ShoppingBag } from "lucide-react";
import Link from "next/link";
import {
  CheckoutHeader,
  LoadingState,
  EmptyCartState,
  CheckoutErrorBoundary,
} from "@/components/reusables/checkout";
import {
  DeliveryMethodStep,
  ShippingAddressStep,
  PickupLocationStep,
  OrderSummaryStep,
  ConfirmationStep,
} from "@/components/reusables/checkout";
import { CHECKOUT_STEPS, CheckoutStep } from "@/types/checkout.type";

export default function CheckoutPage() {
  const { cart, buyNowItem, activeCheckoutItems, clearBuyNow, isLoading } = useCart();
  const { checkoutData, currentStep } = useCheckout();

  if (isLoading) return <LoadingState />;
  if (!activeCheckoutItems.length) return <EmptyCartState />;

  return (
    <CheckoutErrorBoundary>
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <CheckoutHeader currentStep={currentStep as CheckoutStep} />

        {/* Express Direct Purchase Notification Banner */}
        {buyNowItem && (
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border border-orange-200/90 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Zap size={16} className="fill-current" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Direct Purchase Active: Paying for <span className="text-orange-700">{buyNowItem.name}</span> only ({buyNowItem.quantity} unit{buyNowItem.quantity > 1 ? "s" : ""})
                </p>
                <p className="text-[11px] text-slate-500">
                  {cart.length > 0
                    ? `Your existing cart with ${cart.length} item${cart.length > 1 ? "s" : ""} remains safely saved.`
                    : "Fast 1-click single product checkout."}
                </p>
              </div>
            </div>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearBuyNow}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700 hover:text-orange-800 bg-white px-3 py-1.5 rounded-xl border border-orange-200 shadow-xs hover:bg-orange-50/50 transition-colors cursor-pointer shrink-0"
              >
                <ShoppingBag size={13} />
                <span>Switch to Full Cart ({cart.length})</span>
              </button>
            )}
          </div>
        )}

        <Card className="shadow-sm mt-6 p-4">
          {currentStep === CHECKOUT_STEPS.DELIVERY_METHOD && (
            <DeliveryMethodStep />
          )}

          {currentStep === CHECKOUT_STEPS.ADDRESS_PICKUP &&
            (checkoutData.deliveryMethod === "shipping" ? (
              <ShippingAddressStep />
            ) : (
              <PickupLocationStep />
            ))}

          {currentStep === CHECKOUT_STEPS.SUMMARY && <OrderSummaryStep />}

          {currentStep === CHECKOUT_STEPS.CONFIRMATION && <ConfirmationStep />}
        </Card>
      </main>
    </CheckoutErrorBoundary>
  );
}
