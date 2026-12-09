// components/cart/CartPage.tsx
"use client";

import { Button } from "@/components/ui/button";
import { useCart } from "@/providers/CartProvider";
import { CartItem } from "./CartItem";
import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { EmptyCartState } from "../checkout/EmptyState";

export function CartPage() {
  const {
    cart,
    clearBuyNow,
    subtotal,
    subtotalWithoutPoints,
    totalItems,
    totalCartPoints,
    accountQualifyingPoints,
    globalCartPointsConfig,
    isLoading,
    error,
  } = useCart();
  const totalStackedPoints = Math.round((totalCartPoints + accountQualifyingPoints) * 100) / 100;
  const targetThreshold =
    globalCartPointsConfig?.enabled && globalCartPointsConfig.pointsThreshold > 0
      ? globalCartPointsConfig.pointsThreshold
      : cart.reduce((minT, it) => {
          const t = Number(it.pointsThreshold) || 0;
          if (t <= 0) return minT;
          return minT === 0 ? t : Math.min(minT, t);
        }, 0);
  const targetDiscountPct =
    globalCartPointsConfig?.enabled && globalCartPointsConfig.pointsThreshold > 0
      ? globalCartPointsConfig.discountPercentage
      : cart.reduce((maxD, it) => Math.max(maxD, Number(it.pointsDiscountPercentage) || 0), 0);
  const pointsRemaining =
    targetThreshold > 0
      ? Math.max(0, Math.round((targetThreshold - totalStackedPoints) * 100) / 100)
      : 0;
  const progressPct =
    targetThreshold > 0 ? Math.min(100, Math.round((totalStackedPoints / targetThreshold) * 100)) : 0;
  const pointsSavings = Math.max(0, subtotalWithoutPoints - subtotal);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p>Loading your cart...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-red-500">
        <p>{error}</p>
        <Button variant="outline" className="mt-4">
          Try Again
        </Button>
      </div>
    );
  }

  if (cart.length === 0) {
    return <EmptyCartState />;
  }

  return (
    <div className="container py-8">
      <div className="flex items-center gap-2 mb-8">
        <ShoppingCart className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Your Cart ({totalItems})</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {cart.map((item) => (
            <CartItem key={item.cartItemId} item={item} />
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="border rounded-lg p-6 sticky top-4">
            <h2 className="text-lg font-medium mb-4">Order Summary</h2>
            <div className="space-y-4">
              {(totalCartPoints > 0 || accountQualifyingPoints > 0 || targetThreshold > 0) && (
                <div className="space-y-2 text-xs bg-amber-50 p-3.5 rounded-xl border border-amber-200 text-amber-900">
                  <div className="flex items-center justify-between font-bold">
                    <span>Cart Points Progress</span>
                    <span className="font-mono text-sm text-amber-800">
                      {totalStackedPoints.toFixed(1)}
                      {targetThreshold > 0 ? ` / ${targetThreshold} pts` : " pts"}
                    </span>
                  </div>

                  {targetThreshold > 0 && (
                    <div className="w-full h-2 bg-amber-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          pointsRemaining === 0 ? "bg-emerald-600" : "bg-orange-600"
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}

                  {accountQualifyingPoints > 0 && (
                    <p className="text-[11px] font-medium text-amber-800/90">
                      This cart: +{totalCartPoints.toFixed(1)} pts • Points Bank: {accountQualifyingPoints.toFixed(1)} pts
                    </p>
                  )}

                  {targetThreshold > 0 && (
                    <p className="text-[11px] font-bold pt-0.5">
                      {pointsRemaining === 0 ? (
                        <span className="text-emerald-700">
                          {targetDiscountPct > 0
                            ? `${targetDiscountPct}% Points Discount Active!`
                            : "Points threshold reached — discount applied!"}
                        </span>
                      ) : (
                        <span className="text-indigo-800">
                          You need {pointsRemaining.toFixed(1)} more{" "}
                          {pointsRemaining === 1 ? "point" : "points"} to unlock{" "}
                          {targetDiscountPct > 0 ? `${targetDiscountPct}% off` : "your discount"}!
                        </span>
                      )}
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-between items-baseline">
                <span>Subtotal</span>
                <div className="flex items-baseline gap-2">
                  {pointsSavings > 0 && (
                    <span className="text-xs text-slate-400 line-through font-normal">
                      ₦{subtotalWithoutPoints.toLocaleString()}
                    </span>
                  )}
                  <span className="font-bold text-slate-900">₦{subtotal.toLocaleString()}</span>
                </div>
              </div>

              {pointsSavings > 0 && (
                <div className="flex justify-between text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                  <span>Points Discount Savings</span>
                  <span>-₦{pointsSavings.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-muted-foreground">
                  Calculated at checkout
                </span>
              </div>
              <div className="border-t pt-4 flex justify-between items-baseline font-bold">
                <span>Total</span>
                <div className="flex items-baseline gap-2">
                  {pointsSavings > 0 && (
                    <span className="text-xs text-slate-400 line-through font-normal">
                      ₦{subtotalWithoutPoints.toLocaleString()}
                    </span>
                  )}
                  <span className="text-lg font-black text-orange-600">₦{subtotal.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <Button asChild className="w-full mt-6" size="lg">
              <Link href="/checkout" onClick={() => clearBuyNow()}>
                Proceed to Checkout
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
