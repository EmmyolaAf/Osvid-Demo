// components/cart/CartDrawer.tsx
"use client";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { useCart } from "@/providers/CartProvider";
import { CartItem } from "./CartItem";
import { ShoppingCart, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

const emptySubscribe = () => () => {};

export function CartDrawer() {
  const {
    cart,
    clearBuyNow,
    isCartOpen,
    closeCart,
    subtotal,
    subtotalWithoutPoints,
    totalItems,
    totalCartPoints,
    accountQualifyingPoints,
    globalCartPointsConfig,
    isLoading,
    error,
  } = useCart();
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const router = useRouter();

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

  if (!isMounted) return null;

  return (
    <Sheet open={isCartOpen} onOpenChange={closeCart}>
      <SheetContent className="flex flex-col w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Your Cart ({totalItems})
          </SheetTitle>
        </SheetHeader>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <p>Loading cart...</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center text-red-500">
            <p>{error}</p>
          </div>
        ) : cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <ShoppingCart className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">Your cart is empty</p>
            <Button
              onClick={() => {
                router.push("/shop");
                closeCart();
              }}
            >
              Continue Shopping
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-4">
                {cart.map((item) => (
                  <CartItem key={item.cartItemId} item={item} />
                ))}
              </div>
            </div>

            <SheetFooter className="border-t pt-4">
              <div className="w-full space-y-3">
                {(totalCartPoints > 0 || accountQualifyingPoints > 0 || targetThreshold > 0) && (
                  <div className="space-y-1.5 text-xs bg-amber-50 p-3 rounded-xl border border-amber-200/90 text-amber-900">
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        <Sparkles size={14} className="text-amber-600" />
                        Cart Points Progress
                      </span>
                      <span className="font-mono text-sm font-black text-amber-800">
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
                      <p className="text-[11px] font-bold">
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

                {pointsSavings > 0 && (
                  <div className="flex justify-between text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                    <span>Points Discount Savings</span>
                    <span>-₦{pointsSavings.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex justify-between items-baseline text-lg font-medium">
                  <span>Subtotal</span>
                  <div className="flex items-baseline gap-2">
                    {pointsSavings > 0 && (
                      <span className="text-xs text-slate-400 line-through font-normal">
                        ₦{subtotalWithoutPoints.toLocaleString()}
                      </span>
                    )}
                    <span className="font-black text-slate-900">₦{subtotal.toLocaleString()}</span>
                  </div>
                </div>
                <Button asChild className="w-full" size="lg">
                  <Link
                    href="/checkout"
                    onClick={() => {
                      clearBuyNow();
                      closeCart();
                    }}
                  >
                    Proceed to Checkout
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    router.push("/shop");
                    closeCart();
                  }}
                >
                  Continue Shopping
                </Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
