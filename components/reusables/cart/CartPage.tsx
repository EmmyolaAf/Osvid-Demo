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
  const pointsRemaining = targetThreshold > 0 ? Math.max(0, Math.round((targetThreshold - totalStackedPoints) * 100) / 100) : 0;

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
                <div className="space-y-1.5 text-xs bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900 font-bold">
                  <div className="flex items-center justify-between">
                    <span>Stacked Points (Cart + Bank)</span>
                    <span className="font-mono text-sm text-amber-700">{totalStackedPoints.toFixed(1)} pts</span>
                  </div>
                  {accountQualifyingPoints > 0 && (
                    <div className="flex items-center justify-between text-[11px] font-medium text-amber-800/90">
                      <span>Cart: +{totalCartPoints.toFixed(1)} pts • Points Bank: {accountQualifyingPoints.toFixed(1)} pts</span>
                    </div>
                  )}
                  {targetThreshold > 0 && (
                    <div className="text-[11px] font-semibold pt-0.5">
                      {pointsRemaining === 0 ? (
                        <span className="text-emerald-700">
                          Threshold ({targetThreshold} pts) reached — Discount applied!
                        </span>
                      ) : (
                        <span className="text-indigo-700">
                          Need {pointsRemaining.toFixed(1)} more pts to reach {targetThreshold} pts discount
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₦{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-muted-foreground">
                  Calculated at checkout
                </span>
              </div>
              <div className="border-t pt-4 flex justify-between font-medium">
                <span>Total</span>
                <span>₦{subtotal.toLocaleString()}</span>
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
