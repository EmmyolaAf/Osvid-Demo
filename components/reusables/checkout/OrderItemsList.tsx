// components/checkout/OrderItemsList.tsx
"use client";

import Image from "next/image";
import { CartItem, getEffectiveCartItemPrice, useCart } from "@/providers/CartProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import formatCurrency from "@/helpers/formatCurrency";
import { Sparkles } from "lucide-react";

interface OrderItemsListProps {
  items: CartItem[];
}

export function OrderItemsList({ items }: OrderItemsListProps) {
  const { userProfile } = useAuth();
  const { globalCartPointsConfig } = useCart();
  const accountPoints = Number(userProfile?.accumulatedQualifyingPoints) || 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Items</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {items.map((item) => {
            const effective = getEffectiveCartItemPrice(item, items, accountPoints, globalCartPointsConfig);
            const hasActiveDiscount = effective.unitPrice < effective.baseUnitPrice;
            const currency = item.priceData?.currency || "NGN";

            return (
              <div key={item.cartItemId} className="flex gap-4">
                <div className="relative aspect-square w-16 overflow-hidden rounded-md border">
                  <Image
                    src={item.imageUrl || "/images/placeholder.webp"}
                    alt={item.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-medium">{item.name}</h3>
                      {item.variant && (
                        <p className="text-xs text-muted-foreground">{item.variant}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      {hasActiveDiscount ? (
                        <div className="flex flex-col items-end">
                          <span className="text-xs line-through text-slate-400">
                            {formatCurrency(currency, effective.baseUnitPrice * item.quantity)}
                          </span>
                          <span className="font-bold text-orange-600">
                            {formatCurrency(currency, effective.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ) : (
                        <span className="font-semibold">
                          {formatCurrency(currency, effective.unitPrice * item.quantity)}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    Qty: {item.quantity} &times; {formatCurrency(currency, effective.unitPrice)}
                  </p>

                  {effective.discountReason && (
                    <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>{effective.discountReason}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
