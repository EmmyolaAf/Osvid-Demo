"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PricingTierItem } from "@/types/auth";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Star,
  ShoppingCart,
  Loader2,
  Check,
  Eye,
  Tag,
  ShieldCheck,
  Layers,
  Sparkles,
  Zap,
} from "lucide-react";
import { FadeInAnimationWrapper } from "../custom-animation-wrapper";
import formatCurrency from "@/helpers/formatCurrency";
import { stripHtmlTags } from "@/helpers/text";
import { useCart } from "@/providers/CartProvider";
import { toast } from "sonner";
import type { CartItem } from "@/providers/CartProvider";

interface ProductCardProps {
  product: {
    id: string;
    slug: string;
    name: string;
    description?: string;
    shortDescription?: string;
    price?: number;
    discountPrice?: number;
    image?: string;
    imageUrl?: string;
    variant?: string;
    category?: string;
    productType?: "simple" | "variable" | "grouped";
    variations?: any[];
    attributes?: any[];
    pricingTierId?: string;
    pricingTierName?: string;
    pricingTiers?: PricingTierItem[];
    volumeDiscountThreshold?: number;
    volumeDiscountPercentage?: number;
    volumeUnit?: string;
    pointsPerUnit?: number;
    pointsThreshold?: number;
    pointsDiscountPercentage?: number;
    isPointsEligible?: boolean;
  };
  index: number;
  currency?: string;
  rating?: number;
}

export default function ProductCard({
  product,
  index,
  currency = "NGN",
  rating = 5,
}: ProductCardProps) {
  const router = useRouter();
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const { cart, addToCart, initiateBuyNow } = useCart();

  const mainImage = product.imageUrl || product.image || "/images/placeholder.webp";
  const isVariableProduct =
    product.productType === "variable" ||
    (Array.isArray(product.variations) && product.variations.length > 0) ||
    (Array.isArray((product as any).attributes) && (product as any).attributes.length > 0);

  const ptsPerUnit = Number(product.pointsPerUnit) || 1;
  const wholesaleKickInPoints =
    product.pointsThreshold !== undefined && Number(product.pointsThreshold) > 0
      ? Number(product.pointsThreshold)
      : product.volumeDiscountThreshold !== undefined && Number(product.volumeDiscountThreshold) > 0
      ? Number(product.volumeDiscountThreshold)
      : product.pricingTiers && product.pricingTiers.length > 0
      ? Number(product.pricingTiers[0].minQuantity)
      : 10;

  const wholesaleDiscountPct =
    product.pointsDiscountPercentage !== undefined && Number(product.pointsDiscountPercentage) > 0
      ? Number(product.pointsDiscountPercentage)
      : product.volumeDiscountPercentage !== undefined && Number(product.volumeDiscountPercentage) > 0
      ? Number(product.volumeDiscountPercentage)
      : product.pricingTiers?.[0]?.discountPercentage || 10;

  // Determine effective display price
  let displayPrice = product.price;
  let displayDiscountPrice = product.discountPrice;

  if (
    (!displayPrice || displayPrice <= 0) &&
    Array.isArray(product.variations) &&
    product.variations.length > 0
  ) {
    const validPrices = product.variations
      .map((v) => Number(v.salePrice || v.regularPrice || v.price))
      .filter((p) => !isNaN(p) && p > 0);
    if (validPrices.length > 0) {
      displayPrice = Math.min(...validPrices);
    }
  }

  const hasDiscount =
    displayDiscountPrice !== undefined &&
    displayPrice !== undefined &&
    displayDiscountPrice < displayPrice;

  const discountPercentage = hasDiscount
    ? Math.round(
        ((Number(displayPrice) - Number(displayDiscountPrice)) /
          Number(displayPrice)) *
          100
      )
    : 0;

  const isInCart = cart.some(
    (item) => item.id === product.id && (!product.variant || item.variant === product.variant)
  );

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isInCart) {
      toast.info("This item is already in your cart");
      return;
    }

    setIsAddingToCart(true);
    try {
      const cartItem: Omit<CartItem, "cartItemId" | "quantity"> = {
        id: product.id,
        name: product.name,
        priceData: {
          price: displayPrice || 0,
          discountedPrice: displayDiscountPrice,
          currency,
          formatted: {
            price: formatCurrency(currency, displayPrice || 0),
            ...(hasDiscount && {
              discountedPrice: formatCurrency(
                currency,
                displayDiscountPrice || 0
              ),
            }),
          },
        },
        imageUrl: mainImage,
        variant: product.variant,
        pricingTierId: product.pricingTierId,
        pricingTierName: product.pricingTierName,
        pricingTiers: product.pricingTiers,
        volumeDiscountThreshold: product.volumeDiscountThreshold,
        volumeDiscountPercentage: product.volumeDiscountPercentage,
        volumeUnit: product.volumeUnit,
        pointsPerUnit: product.pointsPerUnit,
        pointsThreshold: product.pointsThreshold,
        pointsDiscountPercentage: product.pointsDiscountPercentage,
        isPointsEligible: product.isPointsEligible,
      };

      await addToCart(cartItem, 1);
      setJustAdded(true);
      toast.success(`${product.name} added to cart!`);
      setTimeout(() => setJustAdded(false), 2000);
    } catch (error) {
      console.error("Failed to add to cart:", error);
      toast.error("Failed to add to cart. Please try again.");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isVariableProduct) {
      router.push(`/shop/${product.slug}?buyNow=1`);
      return;
    }

    const buyItem: Omit<CartItem, "cartItemId" | "quantity"> = {
      id: product.id,
      name: product.name,
      priceData: {
        price: displayPrice || 0,
        discountedPrice: displayDiscountPrice,
        currency,
        formatted: {
          price: formatCurrency(currency, displayPrice || 0),
          ...(hasDiscount && {
            discountedPrice: formatCurrency(
              currency,
              displayDiscountPrice || 0
            ),
          }),
        },
      },
      imageUrl: mainImage,
      variant: product.variant,
      pricingTierId: product.pricingTierId,
      pricingTierName: product.pricingTierName,
      pricingTiers: product.pricingTiers,
      volumeDiscountThreshold: product.volumeDiscountThreshold,
      volumeDiscountPercentage: product.volumeDiscountPercentage,
      volumeUnit: product.volumeUnit,
      pointsPerUnit: product.pointsPerUnit,
      pointsThreshold: product.pointsThreshold,
      pointsDiscountPercentage: product.pointsDiscountPercentage,
      isPointsEligible: product.isPointsEligible,
    };

    initiateBuyNow(buyItem, 1);
  };

  return (
    <FadeInAnimationWrapper
      type="fadeInY"
      index={index}
      className="group flex flex-col bg-white rounded-2xl border border-slate-200/90 hover:border-orange-500/40 hover:shadow-xl hover:shadow-slate-200/60 transition-all duration-300 overflow-hidden"
    >
      {/* Product Image Frame */}
      <div
        className="relative w-full aspect-square overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100 flex items-center justify-center cursor-pointer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <Link
          href={`/shop/${product.slug}`}
          className="absolute inset-0 z-10"
          aria-label={`View ${product.name}`}
        >
          <span className="sr-only">View {product.name}</span>
        </Link>

        {product.image ? (
          <Image
            src={mainImage}
            alt={product.name || "Product"}
            fill
            className={`object-cover transition-transform duration-700 ease-out ${
              isHovered ? "scale-108" : "scale-100"
            }`}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={index < 4}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center">
            <ShoppingCart size={40} className="mb-2 text-slate-300" />
            <span className="text-xs font-medium text-slate-400">OSVID Chemical Formulation</span>
          </div>
        )}

        {/* Top Badges Overlay */}
        <div className="absolute top-3 inset-x-3 flex items-start justify-between z-20 pointer-events-none">
          <div className="flex flex-col gap-1.5 items-start">
            {hasDiscount && (
              <span className="bg-gradient-to-r from-orange-600 to-amber-600 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-md tracking-wider">
                {discountPercentage}% OFF
              </span>
            )}
            {product.pricingTierName && (
              <span className="inline-flex items-center gap-1 bg-white/95 backdrop-blur-sm text-orange-700 border border-orange-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                <Tag size={10} />
                Bulk Tier
              </span>
            )}
          </div>

          {product.category && (
            <span className="bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
              {product.category}
            </span>
          )}
        </div>

        {/* Floating Quick Action Overlay on Desktop Hover */}
        <div
          className={`absolute inset-x-3 bottom-3 z-20 flex gap-2 transition-all duration-300 ${
            isHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none hidden lg:flex"
          }`}
        >
          <Link
            href={`/shop/${product.slug}`}
            className="flex-1"
          >
            <Button
              size="sm"
              variant="outline"
              className="w-full h-9 bg-white/95 hover:bg-white text-slate-800 text-xs font-bold rounded-xl border border-slate-200 shadow-md backdrop-blur-sm gap-1.5"
            >
              <Eye size={13} className="text-orange-600" />
              <span>Details</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Product Content Details */}
      <div className="p-3.5 sm:p-4 md:p-5 flex flex-col flex-1 justify-between gap-3 min-w-0">
        <div className="space-y-1.5 min-w-0">
          {/* Category & Rating */}
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wide truncate max-w-[70%]">
              {product.category || "Industrial Formulation"}
            </span>
            <div className="flex items-center gap-1 text-amber-500 font-bold text-xs shrink-0">
              <Star size={12} fill="currentColor" />
              <span>{rating.toFixed(1)}</span>
            </div>
          </div>

          {/* Product Title */}
          <Link
            href={`/shop/${product.slug}`}
            className="block group-hover:text-orange-600 transition-colors min-w-0"
          >
            <h3 className="text-xs sm:text-sm md:text-base font-bold text-slate-900 line-clamp-2 leading-snug break-words">
              {product.name}
            </h3>
          </Link>

          {/* Short Description on Card */}
          {(product.shortDescription || product.description) && (
            <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-2 leading-relaxed font-normal">
              {stripHtmlTags(product.shortDescription || product.description || "")
                .replace(/—/g, "")
                .replace(/\s*\*\s*/g, " ")
                .replace(/\s{2,}/g, " ")
                .trim()}
            </p>
          )}
        </div>

        {/* Pricing & Cart Action */}
        <div className="pt-2 border-t border-slate-100 space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
              {displayPrice !== undefined && (
                <>
                  <span className="text-sm sm:text-base md:text-lg font-black text-slate-900 tracking-tight break-words">
                    {isVariableProduct && !hasDiscount ? "From " : ""}
                    {hasDiscount
                      ? formatCurrency(currency, Number(displayDiscountPrice))
                      : formatCurrency(currency, Number(displayPrice))}
                  </span>
                  {hasDiscount && displayDiscountPrice !== undefined ? (
                    <span className="text-[11px] sm:text-xs text-slate-400 line-through font-medium">
                      {formatCurrency(currency, Number(displayPrice))}
                    </span>
                  ) : null}
                </>
              )}
            </div>

            <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
              <ShieldCheck size={11} />
              In Stock
            </span>
          </div>

          {/* Wholesale Points Notice for Simple Products */}
          {!isVariableProduct && (
            <div className="p-2 rounded-xl bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200/90 text-amber-950 text-xs space-y-0.5">
              <div className="flex items-center gap-1.5 font-bold text-[11px] text-amber-900">
                <Sparkles size={12} className="text-amber-600 shrink-0" />
                <span>
                  Wholesale points start calculating at <strong>{wholesaleKickInPoints} {product.pointsThreshold ? "pts" : (product.volumeUnit || "units")}</strong>
                </span>
              </div>
              <p className="text-[10px] text-amber-800/80 font-medium">
                Earns {ptsPerUnit} pts/unit • Unlock {wholesaleDiscountPct}% wholesale discount on qualification
              </p>
            </div>
          )}

          {/* Multiple Variations Notice for Variable Products */}
          {isVariableProduct && (
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-700 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg w-full">
              <Layers size={11} className="text-orange-600 shrink-0" />
              <span>Multiple specifications & sizes available</span>
            </div>
          )}

          {/* Action CTAs: Variable products require choosing option & quantity */}
          {isVariableProduct ? (
            <Link href={`/shop/${product.slug}`} className="block w-full pt-1">
              <Button
                className="w-full min-h-[38px] sm:min-h-[40px] h-auto py-2.5 px-3 rounded-xl text-xs font-black bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white shadow-sm hover:shadow-orange-600/20 hover:shadow-md flex items-center justify-center gap-2 text-center whitespace-normal break-words leading-tight cursor-pointer"
              >
                <Layers className="h-4 w-4 text-white shrink-0" />
                <span>Select Option & Quantity</span>
                <ArrowRight className="h-3.5 w-3.5 text-white shrink-0" />
              </Button>
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                onClick={handleBuyNow}
                className="w-full min-h-[38px] sm:min-h-[40px] h-auto py-2 px-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white shadow-sm hover:shadow-orange-600/20 hover:shadow-md flex items-center justify-center gap-1.5 text-center whitespace-normal break-words leading-tight cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5 fill-current shrink-0" />
                <span>Buy Now</span>
              </Button>

              <Button
                onClick={handleAddToCart}
                disabled={isAddingToCart}
                variant="outline"
                className={`w-full min-h-[38px] sm:min-h-[40px] h-auto py-2 px-2 rounded-xl text-xs font-bold transition-all border-slate-300 hover:border-orange-500 hover:bg-orange-50/50 text-slate-800 flex items-center justify-center gap-1.5 text-center whitespace-normal break-words leading-tight cursor-pointer ${
                  justAdded || isInCart
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                    : ""
                }`}
              >
                {isAddingToCart ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                    <span>Adding...</span>
                  </>
                ) : justAdded || isInCart ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>In Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                    <span>Add to Cart</span>
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>
    </FadeInAnimationWrapper>
  );
}
