"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Product, ProductVariation } from "@/types/auth";
import {
  ShoppingCart,
  CheckCircle2,
  AlertTriangle,
  Package,
  ShieldCheck,
  Truck,
  Sparkles,
  PhoneCall,
  Tag,
  Layers,
  Copy,
  Check,
  Share2,
  FileText,
  Clock,
  HelpCircle,
  Star,
  ArrowRight,
  ShieldAlert,
  FileSpreadsheet,
  Zap,
} from "lucide-react";
import QuoteRequestModal from "@/components/reusables/forms/QuoteRequestModal";
import formatCurrency from "@/helpers/formatCurrency";
import { useCart, type CartItem } from "@/providers/CartProvider";
import { toast } from "sonner";
import companyData from "@/data/company";
import BackInStockNotificationButton from "@/components/reusables/BackInStockNotificationButton";
import { calculateEffectiveVariantPrice, calculateItemEarnedPoints } from "@/lib/pricing/variant-pricing-engine";

interface ProductDetailsClientProps {
  product: Product;
}

export default function ProductDetailsClient({ product }: ProductDetailsClientProps) {
  const searchParams = useSearchParams();
  const { addToCart, initiateBuyNow, openCart, globalCartPointsConfig } = useCart();
  const [showCartRewardsInfo, setShowCartRewardsInfo] = useState(false);
  const isVariable =
    product.productType === "variable" &&
    ((Array.isArray(product.variations) && product.variations.length > 0) ||
      (Array.isArray(product.attributes) &&
        product.attributes.length > 0 &&
        product.attributes.some((a) => Array.isArray(a.values) && a.values.length > 0)));
  const isGrouped = product.productType === "grouped";
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  // Attributes state for variable products - initialize empty so user MUST select option
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});
  const [selectedVariationId, setSelectedVariationId] = useState<string>("");

  // Find matching variation based on selectedVariationId or selectedAttributes
  const selectedVariation: ProductVariation | undefined = useMemo(() => {
    if (!isVariable) return undefined;
    if (selectedVariationId && product.variations) {
      const found = product.variations.find((v) => v.id === selectedVariationId);
      if (found) return found;
    }
    if (product.variations && product.variations.length > 0 && Object.keys(selectedAttributes).length > 0) {
      return product.variations.find((v) => {
        const attrs = v.attributes || {};
        return Object.entries(selectedAttributes).every(
          ([key, val]) => !attrs[key] || attrs[key] === val
        );
      });
    }
    return undefined;
  }, [isVariable, product.variations, selectedVariationId, selectedAttributes]);

  // Enforce required option selection for variable products
  const hasSelectedRequiredOptions = useMemo(() => {
    if (!isVariable) return true;
    if (product.attributes && product.attributes.length > 0) {
      return product.attributes.every((attr) => Boolean(selectedAttributes[attr.name]));
    }
    if (product.variations && product.variations.length > 0) {
      return Boolean(selectedVariation || selectedVariationId);
    }
    return false;
  }, [isVariable, product.attributes, product.variations, selectedAttributes, selectedVariation, selectedVariationId]);

  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(
    selectedVariation?.imageUrl || product.imageUrl || "/images/placeholder.webp"
  );
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "specs" | "wholesale" | "shipping">("overview");
  const [copiedSku, setCopiedSku] = useState(false);

  // Dynamic values depending on variable vs simple product
  const basePrice = selectedVariation ? selectedVariation.price : product.price;
  const salePrice = selectedVariation
    ? (selectedVariation.discountPrice ?? selectedVariation.salePrice)
    : product.discountPrice;
  const hasDiscount = salePrice !== undefined && salePrice > 0 && salePrice < basePrice;
  const currentPrice = hasDiscount ? salePrice! : basePrice;
  const discountPercent = hasDiscount
    ? Math.round(((basePrice - salePrice!) / basePrice) * 100)
    : 0;

  const currentSku = selectedVariation?.sku || product.sku;
  const currentStock = selectedVariation ? selectedVariation.stockQuantity : product.stockQuantity;
  const currentStockStatus = selectedVariation ? selectedVariation.stockStatus : "instock";

  const inStock = (!isVariable || hasSelectedRequiredOptions)
    ? currentStock > 0 && currentStockStatus !== "outofstock" && currentStockStatus !== "out_of_stock" && product.isActive !== false
    : true;
  const isLowStock = inStock && currentStock <= 10;

  // Active variation tiers and volume calculations
  const activeTiers = useMemo(() => {
    return selectedVariation?.pricingTiers && selectedVariation.pricingTiers.length > 0
      ? selectedVariation.pricingTiers
      : product.pricingTiers || [];
  }, [selectedVariation, product.pricingTiers]);

  const selectedCapacity = selectedVariation?.capacity !== undefined ? Number(selectedVariation.capacity) : 1;
  const currentVolume = quantity * selectedCapacity;
  const volumeDiscountThreshold =
    product.volumeDiscountThreshold !== undefined ? Number(product.volumeDiscountThreshold) : 0;
  const volumeDiscountPercentage =
    product.volumeDiscountPercentage !== undefined ? Number(product.volumeDiscountPercentage) : 0;
  const isVolumeThresholdMet =
    volumeDiscountThreshold > 0 && currentVolume >= volumeDiscountThreshold && volumeDiscountPercentage > 0;

  const anyVariationHasPoints =
    Array.isArray(product.variations) &&
    product.variations.some(
      (v) =>
        (v.pointsPerUnit !== undefined && Number(v.pointsPerUnit) > 0) ||
        (v.pointsThreshold !== undefined && Number(v.pointsThreshold) > 0)
    );

  // Wholesale Points Check - strictly only if assigned, NO made-up numbers!
  const hasAssignedPoints =
    Boolean(product.isPointsEligible !== false) &&
    ((selectedVariation?.pointsPerUnit !== undefined && Number(selectedVariation.pointsPerUnit) > 0) ||
      (product.pointsPerUnit !== undefined && Number(product.pointsPerUnit) > 0) ||
      (selectedVariation?.pointsThreshold !== undefined && Number(selectedVariation.pointsThreshold) > 0) ||
      (product.pointsThreshold !== undefined && Number(product.pointsThreshold) > 0) ||
      anyVariationHasPoints);

  const wholesaleKickInThreshold =
    product.isPointsEligible !== false
      ? (selectedVariation?.pointsThreshold !== undefined && Number(selectedVariation.pointsThreshold) > 0
          ? Number(selectedVariation.pointsThreshold)
          : product.pointsThreshold !== undefined && Number(product.pointsThreshold) > 0
          ? Number(product.pointsThreshold)
          : 0)
      : 0;

  const ptsKickInQty =
    product.isPointsEligible !== false
      ? (selectedVariation?.pointsKickInQty !== undefined && Number(selectedVariation.pointsKickInQty) > 0
          ? Number(selectedVariation.pointsKickInQty)
          : product.pointsKickInQty !== undefined && Number(product.pointsKickInQty) > 0
          ? Number(product.pointsKickInQty)
          : 0)
      : 0;

  const ptsPerUnit =
    product.isPointsEligible !== false
      ? (Number(selectedVariation?.pointsPerUnit) || Number(product.pointsPerUnit) || 0)
      : 0;

  const currentEarnedPoints = calculateItemEarnedPoints(quantity, ptsPerUnit, ptsKickInQty);
  const minUnitsForPoints =
    ptsPerUnit > 0 && wholesaleKickInThreshold > 0
      ? ptsKickInQty + Math.ceil(wholesaleKickInThreshold / ptsPerUnit)
      : wholesaleKickInThreshold > 0
      ? ptsKickInQty + Math.ceil(wholesaleKickInThreshold)
      : 0;
  const isPointsThresholdMet = wholesaleKickInThreshold > 0 && currentEarnedPoints >= wholesaleKickInThreshold;

  const wholesaleDiscountPct =
    product.isPointsEligible !== false
      ? (selectedVariation?.pointsDiscountPercentage !== undefined && Number(selectedVariation.pointsDiscountPercentage) > 0
          ? Number(selectedVariation.pointsDiscountPercentage)
          : product.pointsDiscountPercentage !== undefined && Number(product.pointsDiscountPercentage) > 0
          ? Number(product.pointsDiscountPercentage)
          : 0)
      : 0;

  // Active pricing tier calculation
  const activePricingTier = useMemo(() => {
    if (!activeTiers || activeTiers.length === 0) return null;
    return (
      activeTiers.find(
        (t) =>
          quantity >= t.minQuantity &&
          (!t.maxQuantity || quantity <= t.maxQuantity)
      ) || null
    );
  }, [activeTiers, quantity]);

  const pricingResult = useMemo(() => {
    return calculateEffectiveVariantPrice({
      baseProductPrice: product.price,
      variant: selectedVariation || {
        priceOverride: product.price,
        regularPrice: product.price,
        salePrice: product.discountPrice,
        pricingTiers: activeTiers,
      },
      quantity,
      cumulativeProductVolume: currentVolume,
      volumeDiscountThreshold,
      volumeDiscountPercentage,
      pointsKickInQty: ptsKickInQty,
      pointsPerUnit: ptsPerUnit,
      pointsThreshold: wholesaleKickInThreshold,
      pointsDiscountPercentage: wholesaleDiscountPct,
      accumulatedQualifyingPoints: currentEarnedPoints,
    });
  }, [
    product.price,
    selectedVariation,
    product.discountPrice,
    activeTiers,
    quantity,
    currentVolume,
    volumeDiscountThreshold,
    volumeDiscountPercentage,
    ptsKickInQty,
    ptsPerUnit,
    wholesaleKickInThreshold,
    wholesaleDiscountPct,
    currentEarnedPoints,
  ]);

  const effectiveDiscountPercentage = pricingResult.discountPercentage;
  const effectiveUnitPrice = pricingResult.unitPrice;
  const effectiveTotal = pricingResult.lineTotal;
  const standardTotal = pricingResult.standardLineTotal;
  const tierSavings = pricingResult.totalSavings;

  const handleAttributeSelect = (attrName: string, value: string) => {
    const updated = { ...selectedAttributes, [attrName]: value };
    setSelectedAttributes(updated);

    if (product.variations) {
      const matching = product.variations.find((v) => {
        const attrs = v.attributes || {};
        return Object.entries(updated).every(
          ([key, val]) => !attrs[key] || attrs[key] === val
        );
      });
      if (matching?.imageUrl) {
        setActiveImage(matching.imageUrl);
      }
    }
  };

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (inStock && next > currentStock) {
        return currentStock;
      }
      return next;
    });
  };

  const handleCopySku = () => {
    if (!currentSku) return;
    navigator.clipboard.writeText(currentSku);
    setCopiedSku(true);
    toast.success(`SKU copied: ${currentSku}`);
    setTimeout(() => setCopiedSku(false), 2000);
  };

  const handleShareProduct = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Product link copied to clipboard!");
    }
  };

  const handleAddToCart = () => {
    if (isVariable && !hasSelectedRequiredOptions) {
      toast.error("Please select a product variation / option first.");
      const el = document.getElementById("variation-spec-picker");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!inStock) {
      toast.warning("This item or variation is currently out of stock.");
      return;
    }

    setIsAddingToCart(true);

    try {
      const variantLabel =
        isVariable && Object.keys(selectedAttributes).length > 0
          ? Object.entries(selectedAttributes)
              .map(([k, v]) => `${k}: ${v}`)
              .join(", ")
          : product.unit
          ? `Unit: ${product.unit}`
          : undefined;

      addToCart(
        {
          id: product.id,
          name: product.name,
          imageUrl: activeImage,
          variant: variantLabel,
          variationId: selectedVariation?.id,
          variationAttributes: selectedVariation ? selectedAttributes : undefined,
          sku: currentSku,
          pricingTierId: selectedVariation?.pricingTierId || product.pricingTierId,
          pricingTierName: selectedVariation?.pricingTierName || product.pricingTierName,
          pricingTiers: activeTiers,
          capacity: selectedVariation?.capacity !== undefined ? Number(selectedVariation.capacity) : undefined,
          capacityUnit: selectedVariation?.capacityUnit || product.volumeUnit || product.unit,
          volumeDiscountThreshold: product.volumeDiscountThreshold,
          volumeDiscountPercentage: product.volumeDiscountPercentage,
          volumeUnit: product.volumeUnit || product.unit,
          pointsKickInQty:
            selectedVariation?.pointsKickInQty !== undefined && selectedVariation.pointsKickInQty !== null
              ? Number(selectedVariation.pointsKickInQty)
              : product.pointsKickInQty !== undefined && product.pointsKickInQty !== null
              ? Number(product.pointsKickInQty)
              : undefined,
          pointsPerUnit:
            selectedVariation?.pointsPerUnit !== undefined && selectedVariation.pointsPerUnit !== null
              ? Number(selectedVariation.pointsPerUnit)
              : product.pointsPerUnit !== undefined && product.pointsPerUnit !== null
              ? Number(product.pointsPerUnit)
              : undefined,
          pointsThreshold:
            selectedVariation?.pointsThreshold !== undefined && selectedVariation.pointsThreshold !== null
              ? Number(selectedVariation.pointsThreshold)
              : product.pointsThreshold !== undefined && product.pointsThreshold !== null
              ? Number(product.pointsThreshold)
              : undefined,
          pointsDiscountPercentage:
            selectedVariation?.pointsDiscountPercentage !== undefined && selectedVariation.pointsDiscountPercentage !== null
              ? Number(selectedVariation.pointsDiscountPercentage)
              : product.pointsDiscountPercentage !== undefined && product.pointsDiscountPercentage !== null
              ? Number(product.pointsDiscountPercentage)
              : undefined,
          isPointsEligible:
            selectedVariation?.isPointsEligible !== undefined
              ? selectedVariation.isPointsEligible
              : product.isPointsEligible,
          priceData: {
            price: basePrice,
            discountedPrice: salePrice,
            currency: "NGN",
            formatted: {
              price: formatCurrency("NGN", basePrice),
              discountedPrice: salePrice ? formatCurrency("NGN", salePrice) : undefined,
            },
          },
        },
        quantity
      );

      openCart();
      toast.success(
        `Added ${quantity}x ${product.name}${
          variantLabel ? ` (${variantLabel})` : ""
        } to cart.`
      );
    } catch (err) {
      console.error("Cart addition error:", err);
      toast.error("Failed to add product to cart. Please try again.");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = () => {
    if (isVariable && !hasSelectedRequiredOptions) {
      toast.error("Please select a product variation / option first.");
      const el = document.getElementById("variation-spec-picker");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!inStock) {
      toast.warning("This item or variation is currently out of stock.");
      return;
    }

    const variantLabel =
      isVariable && Object.keys(selectedAttributes).length > 0
        ? Object.entries(selectedAttributes)
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ")
        : product.unit
        ? `Unit: ${product.unit}`
        : undefined;

    const buyItem: Omit<CartItem, "cartItemId" | "quantity"> = {
      id: product.id,
      name: product.name,
      imageUrl: activeImage,
      variant: variantLabel,
      variationId: selectedVariation?.id,
      variationAttributes: selectedVariation ? selectedAttributes : undefined,
      sku: currentSku,
      pricingTierId: selectedVariation?.pricingTierId || product.pricingTierId,
      pricingTierName: selectedVariation?.pricingTierName || product.pricingTierName,
      pricingTiers: activeTiers,
      capacity: selectedVariation?.capacity !== undefined ? Number(selectedVariation.capacity) : undefined,
      capacityUnit: selectedVariation?.capacityUnit || product.volumeUnit || product.unit,
      volumeDiscountThreshold: product.volumeDiscountThreshold,
      volumeDiscountPercentage: product.volumeDiscountPercentage,
      volumeUnit: product.volumeUnit || product.unit,
      pointsKickInQty:
        selectedVariation?.pointsKickInQty !== undefined && selectedVariation.pointsKickInQty !== null
          ? Number(selectedVariation.pointsKickInQty)
          : product.pointsKickInQty !== undefined && product.pointsKickInQty !== null
          ? Number(product.pointsKickInQty)
          : undefined,
      pointsPerUnit:
        selectedVariation?.pointsPerUnit !== undefined && selectedVariation.pointsPerUnit !== null
          ? Number(selectedVariation.pointsPerUnit)
          : product.pointsPerUnit !== undefined && product.pointsPerUnit !== null
          ? Number(product.pointsPerUnit)
          : undefined,
      pointsThreshold:
        selectedVariation?.pointsThreshold !== undefined && selectedVariation.pointsThreshold !== null
          ? Number(selectedVariation.pointsThreshold)
          : product.pointsThreshold !== undefined && product.pointsThreshold !== null
          ? Number(product.pointsThreshold)
          : undefined,
      pointsDiscountPercentage:
        selectedVariation?.pointsDiscountPercentage !== undefined && selectedVariation.pointsDiscountPercentage !== null
          ? Number(selectedVariation.pointsDiscountPercentage)
          : product.pointsDiscountPercentage !== undefined && product.pointsDiscountPercentage !== null
          ? Number(product.pointsDiscountPercentage)
          : undefined,
      isPointsEligible:
        selectedVariation?.isPointsEligible !== undefined
          ? selectedVariation.isPointsEligible
          : product.isPointsEligible,
      priceData: {
        price: basePrice,
        discountedPrice: salePrice,
        currency: "NGN",
        formatted: {
          price: formatCurrency("NGN", basePrice),
          discountedPrice: salePrice ? formatCurrency("NGN", salePrice) : undefined,
        },
      },
    };

    initiateBuyNow(buyItem, quantity);
  };

  // WhatsApp Sales Inquiry link
  const cleanPhone = (companyData.whatsapp || "2348000000000").replace(/\D/g, "");
  const waUrl = `https://wa.me/234${cleanPhone}?text=${encodeURIComponent(
    `Hello OSVID Technical Sales, I am interested in purchasing ${product.name}${
      selectedVariation ? ` (${Object.entries(selectedAttributes).map(([k, v]) => `${k}: ${v}`).join(", ")})` : ""
    } (Price: ${formatCurrency("NGN", effectiveUnitPrice)}, Quantity: ${quantity} ${
      product.unit || "units"
    }). Please advise on immediate dispatch availability.`
  )}`;

  const allImages = [
    product.imageUrl || "/images/placeholder.webp",
    ...(product.galleryImages || []),
    ...(product.variations?.map((v) => v.imageUrl).filter(Boolean) as string[] || []),
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Top Product Presentation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Column: Product Gallery */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-28">
          {/* Main Visual Display */}
          <div className="relative aspect-square w-full rounded-3xl overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100 border border-slate-200/90 shadow-sm flex items-center justify-center group">
            <Image
              src={activeImage}
              alt={product.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
              priority
            />

            {/* Badges Overlay */}
            <div className="absolute top-4 inset-x-4 flex items-center justify-between pointer-events-none z-10">
              <div className="flex flex-col gap-2">
                {hasDiscount && (
                  <span className="bg-gradient-to-r from-orange-600 to-amber-600 text-white font-black text-xs px-3.5 py-1.5 rounded-full shadow-md tracking-wider">
                    SAVE {discountPercent}%
                  </span>
                )}
                {product.pricingTierName && (
                  <span className="inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-md text-orange-800 border border-orange-200/80 font-extrabold text-[11px] px-3 py-1 rounded-full shadow-sm">
                    <Tag size={12} className="text-orange-600" />
                    Bulk Tier Available
                  </span>
                )}
              </div>

              {product.isFeatured && (
                <div className="bg-slate-900/90 backdrop-blur-md text-amber-300 font-bold text-xs px-3.5 py-1.5 rounded-full border border-amber-300/30 flex items-center gap-1.5 shadow-md">
                  <Sparkles size={14} />
                  <span>Featured Quality</span>
                </div>
              )}
            </div>

            {/* Quick Share Button */}
            <button
              onClick={handleShareProduct}
              className="absolute bottom-4 right-4 bg-white/90 hover:bg-white text-slate-700 p-2.5 rounded-2xl border border-slate-200/80 shadow-md backdrop-blur-sm transition-all hover:scale-105 z-10"
              title="Share product link"
            >
              <Share2 size={16} />
            </button>
          </div>

          {/* Thumbnail Carousel */}
          {allImages.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {allImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 transition-all shrink-0 bg-slate-50 ${
                    activeImage === imgUrl
                      ? "border-orange-600 ring-4 ring-orange-500/20 scale-102"
                      : "border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={imgUrl}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Product Info & Commerce Panel */}
        <div className="lg:col-span-6 space-y-6">
          {/* Header & Meta */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 text-orange-900 text-xs font-black uppercase tracking-wider">
                <Package size={13} className="text-orange-600" />
                {product.category || "Industrial Supplies"}
              </span>

              {isVariable && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                  <Layers size={12} />
                  Multiple Sizes
                </span>
              )}

              <div className="flex items-center gap-1 text-amber-500 font-extrabold text-xs ml-auto">
                <Star size={14} fill="currentColor" />
                <span>5.0</span>
                <span className="text-slate-400 font-normal">(Verified Formulation)</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              {product.name}
            </h1>

            {/* SKU & Stock Row */}
            <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
              {currentSku && (
                <button
                  onClick={handleCopySku}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-mono bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/60 transition-colors"
                  title="Click to copy SKU"
                >
                  <span>SKU: {currentSku}</span>
                  {copiedSku ? (
                    <Check size={12} className="text-emerald-600" />
                  ) : (
                    <Copy size={12} className="text-slate-400" />
                  )}
                </button>
              )}

              <div className="flex items-center gap-1.5">
                {inStock ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full">
                    <CheckCircle2 size={13} />
                    In Stock ({currentStock} available)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-50 border border-rose-200/80 px-2.5 py-1 rounded-full">
                    <AlertTriangle size={13} />
                    Currently Out of Stock
                  </span>
                )}
                {isLowStock && (
                  <span className="font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full text-[11px]">
                    Low Stock
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Pricing Highlight Card */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white shadow-xl space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400 block mb-1">
                  Unit Price
                </span>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                    {formatCurrency("NGN", effectiveUnitPrice)}
                  </span>
                  {(hasDiscount || activePricingTier) && (
                    <span className="text-lg text-slate-400 line-through font-semibold">
                      {formatCurrency("NGN", basePrice)}
                    </span>
                  )}
                </div>
              </div>

              {product.unit && (
                <div className="text-right">
                  <span className="text-xs text-slate-400 font-medium">Measurement</span>
                  <span className="block text-sm font-bold text-orange-400 uppercase">
                    Per {product.unit}
                  </span>
                </div>
              )}
            </div>

            {/* Savings Callout */}
            {activePricingTier && tierSavings > 0 && (
              <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <Sparkles size={13} />
                  Wholesale Tier Active (-{activePricingTier.discountPercentage}%)
                </span>
                <span className="font-extrabold text-emerald-300">
                  Total Saved: {formatCurrency("NGN", tierSavings)}
                </span>
              </div>
            )}

            {/* Commercial Points Highlight ONLY if assigned */}
            {hasAssignedPoints && ptsPerUnit > 0 && !globalCartPointsConfig?.enabled && (
              <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs text-amber-300">
                <span>Earns {ptsPerUnit} points per unit</span>
                {wholesaleKickInThreshold > 0 && wholesaleDiscountPct > 0 && (
                  <span className="text-[11px] text-amber-200 bg-amber-400/20 px-2 py-0.5 rounded-full">
                    {wholesaleDiscountPct}% off at {wholesaleKickInThreshold} pts
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Subtle Cart-Wide Point System Info Button */}
          {globalCartPointsConfig?.enabled &&
            globalCartPointsConfig.pointsThreshold > 0 &&
            globalCartPointsConfig.discountPercentage > 0 && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowCartRewardsInfo((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-xs text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Sparkles size={13} className="text-orange-500 shrink-0" />
                    <span>
                      Cart-Wide Rewards: Save {globalCartPointsConfig.discountPercentage}% at{" "}
                      {globalCartPointsConfig.pointsThreshold} pts
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium shrink-0">
                    <HelpCircle size={12} />
                    <span>{showCartRewardsInfo ? "Hide" : "Details"}</span>
                  </span>
                </button>
                {showCartRewardsInfo && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/70 text-[11px] text-slate-600 leading-relaxed">
                    {Number(globalCartPointsConfig.pointsPerUnit) > 0 ? (
                      <>
                        {Number(globalCartPointsConfig.pointsKickInQty) > 0
                          ? `Add ${globalCartPointsConfig.pointsKickInQty}+ total items across any products in your cart to start earning ${globalCartPointsConfig.pointsPerUnit} pts per additional item. `
                          : `Earn ${globalCartPointsConfig.pointsPerUnit} pts for every item in your cart. `}
                        Reach <strong>{globalCartPointsConfig.pointsThreshold} pts</strong> to unlock{" "}
                        <strong>{globalCartPointsConfig.discountPercentage}% off</strong> your entire cart!
                      </>
                    ) : (
                      <>
                        Collect <strong>{globalCartPointsConfig.pointsThreshold} pts</strong> across your cart
                        to unlock <strong>{globalCartPointsConfig.discountPercentage}% off</strong> your
                        entire order!
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

          {/* Variable Product Specification Picker */}
          {isVariable && (
            <div id="variation-spec-picker" className="p-5 rounded-3xl bg-slate-50 border border-slate-200/90 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={14} className="text-orange-600" />
                  Select Product Variation
                </h4>
                {!hasSelectedRequiredOptions ? (
                  <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                    Required Selection
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Check size={11} /> Option Selected
                  </span>
                )}
              </div>

              {/* Attributes based selection */}
              {product.attributes && product.attributes.length > 0 && (
                <div className="space-y-3.5">
                  {product.attributes.map((attr) => (
                    <div key={attr.id} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">{attr.name}:</span>
                        <span className="font-extrabold text-orange-600">
                          {selectedAttributes[attr.name] || "Please select an option"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {attr.values.map((val) => {
                          const isSelected = selectedAttributes[attr.name] === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => handleAttributeSelect(attr.name, val)}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                                isSelected
                                  ? "bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-600/20 scale-102"
                                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Direct Variations buttons if no attributes */}
              {(!product.attributes || product.attributes.length === 0) && product.variations && product.variations.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">Available Variations:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {product.variations.map((v) => {
                      const isSelected = (selectedVariation && selectedVariation.id === v.id) || selectedVariationId === v.id;
                      const label = v.name || Object.values(v.attributes || {}).join(" / ") || `Variation ${v.id.slice(0, 6)}`;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariationId(v.id);
                            if (v.attributes) setSelectedAttributes(v.attributes);
                            if (v.imageUrl) setActiveImage(v.imageUrl);
                          }}
                          className={`p-3 rounded-xl text-xs text-left font-bold transition-all border flex items-center justify-between ${
                            isSelected
                              ? "bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-600/20"
                              : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div>
                            <span className="block font-extrabold">{label}</span>
                            <span className={`text-[11px] ${isSelected ? "text-orange-100" : "text-slate-500"}`}>
                              {formatCurrency("NGN", v.price)}
                              {v.stockQuantity ? ` • ${v.stockQuantity} in stock` : ""}
                            </span>
                          </div>
                          {isSelected && <Check size={16} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!hasSelectedRequiredOptions && (
                <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                  Please select your preferred specification / variation above to proceed with Add to Cart or instant Buy Now.
                </p>
              )}
            </div>
          )}

          {/* Subtle highlighted wholesale points write-up ONLY if points are actually assigned */}
          {hasAssignedPoints && (
            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/70 text-xs text-amber-950 space-y-1.5">
              {isVariable && !hasSelectedRequiredOptions ? (
                <p className="font-medium text-amber-900">
                  Select a variation above to view the exact quantity when the point system starts counting for that option.
                </p>
              ) : (ptsPerUnit > 0 || wholesaleKickInThreshold > 0) ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {isVariable && selectedVariation
                        ? `For ${
                            selectedVariation.name ||
                            Object.values(selectedAttributes).join(" / ") ||
                            "selected option"
                          }: `
                        : ""}
                      {minUnitsForPoints > 0
                        ? `points start counting at ${minUnitsForPoints} ${
                            selectedVariation?.capacityUnit || product.unit || "units"
                          } (${wholesaleKickInThreshold} pts${
                            wholesaleDiscountPct > 0 ? ` = ${wholesaleDiscountPct}% off` : ""
                          }).`
                        : `Earns ${ptsPerUnit} points per unit.`}
                    </span>
                    {isPointsThresholdMet && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                        Wholesale discount active!
                      </span>
                    )}
                  </div>
                  {ptsPerUnit > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-900/90">
                      <span>
                        Calculated points for {quantity} {product.unit || "units"}:{" "}
                        <strong>{currentEarnedPoints} pts</strong>
                        {wholesaleKickInThreshold > 0 ? ` / ${wholesaleKickInThreshold} pts` : ""}
                      </span>
                      {tierSavings > 0 ? (
                        <span className="font-bold text-emerald-700">
                          You save {formatCurrency("NGN", tierSavings)}
                        </span>
                      ) : minUnitsForPoints > quantity ? (
                        <span>
                          Buy {minUnitsForPoints - quantity} more to reach {wholesaleKickInThreshold} pts
                        </span>
                      ) : null}
                    </div>
                  )}
                </>
              ) : null}
            </div>
          )}

          {/* Cumulative Volume Wholesale Rule Banner */}
          {volumeDiscountThreshold > 0 && volumeDiscountPercentage > 0 && (
            <div className="p-4 rounded-3xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/90 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-600" />
                  Volume Wholesale Stacking: {volumeDiscountPercentage}% OFF
                </span>
                <span className="text-[10px] font-extrabold text-amber-800 bg-amber-100/90 px-2.5 py-0.5 rounded-full border border-amber-200">
                  {volumeDiscountThreshold} {product.volumeUnit || "Liters"} Threshold
                </span>
              </div>
              <p className="text-xs text-amber-950/80 leading-relaxed">
                Stack any combination of container sizes (or purchase bulk units) to reach{" "}
                <strong>
                  {volumeDiscountThreshold} {product.volumeUnit || "Liters"}
                </strong>{" "}
                total volume, and automatically unlock <strong>{volumeDiscountPercentage}% wholesale discount</strong>!
              </p>

              {selectedVariation?.capacity && (
                <div className="text-[11px] font-semibold text-amber-950 bg-white/90 p-2.5 rounded-2xl border border-amber-200/60 flex items-center justify-between">
                  <span>
                    Current selection: {quantity} &times; {selectedVariation.capacity}{" "}
                    {selectedVariation.capacityUnit || product.volumeUnit || "L"} ={" "}
                    <strong>{currentVolume} {product.volumeUnit || "Liters"}</strong>
                  </span>
                  {isVolumeThresholdMet ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-md">
                      <Check size={12} /> Wholesale Discount Active!
                    </span>
                  ) : (
                    <span className="text-amber-700">
                      (Buy {Math.ceil((volumeDiscountThreshold - currentVolume) / Number(selectedVariation.capacity))} more to unlock)
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Wholesale & Tiered Pricing Breakdown */}
          {activeTiers && activeTiers.length > 0 && (
            <div className="p-5 rounded-3xl bg-gradient-to-br from-orange-50/80 via-amber-50/50 to-orange-50/80 border border-orange-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-orange-950 flex items-center gap-1.5">
                  <Tag size={14} className="text-orange-600" />
                  Wholesale &amp; Bulk Discount Tiers
                </span>
                <span className="text-[10px] font-extrabold text-orange-700 bg-orange-100/90 px-2.5 py-0.5 rounded-full border border-orange-200">
                  Auto-Applied
                </span>
              </div>
              <p className="text-xs text-orange-950/80 leading-relaxed">
                Order in commercial quantities to unlock tiered manufacturer pricing:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {activeTiers.map((tier, idx) => {
                  const isReached =
                    quantity >= tier.minQuantity &&
                    (!tier.maxQuantity || quantity <= tier.maxQuantity);
                  const tierPrice =
                    tier.unitPrice ||
                    Math.round(currentPrice * (1 - tier.discountPercentage / 100));

                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl border transition-all text-xs flex flex-col justify-between gap-1.5 ${
                        isReached
                          ? "bg-white border-orange-500 ring-2 ring-orange-500/20 shadow-md"
                          : "bg-white/80 border-orange-200/60 text-slate-700 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between font-extrabold text-slate-900">
                        <span>{tier.minQuantity}+ {selectedVariation?.capacityUnit || product.unit || "units"}</span>
                        <span className="text-orange-600 font-black">-{tier.discountPercentage}%</span>
                      </div>
                      <div className="text-[11px] font-bold text-slate-600">
                        {formatCurrency("NGN", tierPrice)} / {selectedVariation?.capacityUnit || product.unit || "unit"}
                      </div>
                      {isReached && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md mt-0.5">
                          <Check size={11} /> Active for your order
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Grouped Product Notice */}
          {isGrouped && (
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Layers size={14} className="text-blue-600" />
                Grouped Industrial Package
              </div>
              <p className="text-slate-600">
                This is a bundled industrial supply package. Contact our technical team for custom configurations or tailored batches.
              </p>
            </div>
          )}

          {/* Purchase Controls & Quantity Stepper */}
          {inStock ? (
            <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200/90 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Label className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Select Quantity ({product.unit || "Units"})
                </Label>

                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-slate-300 rounded-2xl bg-white p-1 shadow-sm">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleQuantityChange(-1)}
                      disabled={quantity <= 1}
                      className="h-10 w-10 rounded-xl text-slate-800 font-extrabold hover:bg-slate-100"
                    >
                      -
                    </Button>
                    <Input
                      type="number"
                      value={quantity}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "") {
                          setQuantity(1);
                          return;
                        }
                        const val = parseInt(raw, 10);
                        if (!isNaN(val) && val >= 1) {
                          setQuantity(Math.min(val, currentStock));
                        }
                      }}
                      min={1}
                      max={currentStock}
                      className="w-16 text-center font-black text-base border-0 focus-visible:ring-0 shadow-none text-slate-900"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleQuantityChange(1)}
                      disabled={quantity >= currentStock}
                      className="h-10 w-10 rounded-xl text-slate-800 font-extrabold hover:bg-slate-100"
                    >
                      +
                    </Button>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block font-medium">Subtotal</span>
                    <div className="flex items-baseline justify-end gap-1.5">
                      {tierSavings > 0 && (
                        <span className="text-xs text-slate-400 line-through font-medium">
                          {formatCurrency("NGN", standardTotal)}
                        </span>
                      )}
                      <strong className="text-sm sm:text-base font-black text-slate-900">
                        {formatCurrency("NGN", effectiveTotal)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action CTAs */}
              <div className="space-y-2.5 pt-2">
                <Button
                  onClick={handleBuyNow}
                  className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-md text-sm gap-2 transition-colors cursor-pointer flex items-center justify-center"
                >
                  <Zap size={18} className="fill-current" />
                  <span>
                    {isVariable && !hasSelectedRequiredOptions
                      ? "Select Option to Buy Now"
                      : `Buy Now • Pay Immediately (${formatCurrency("NGN", effectiveTotal)})`}
                  </span>
                </Button>

                <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                  <Button
                    onClick={handleAddToCart}
                    disabled={isAddingToCart}
                    className="flex-1 h-11 sm:h-12 bg-osvid-orange hover:bg-orange-600 text-white font-bold rounded-xl text-xs sm:text-sm gap-2 transition-colors cursor-pointer shadow-sm"
                  >
                    <ShoppingCart size={16} />
                    {isAddingToCart
                      ? "Adding to Cart..."
                      : isVariable && !hasSelectedRequiredOptions
                      ? "Select Option"
                      : `Add ${quantity} to Cart`}
                  </Button>

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <Button
                      variant="outline"
                      className="w-full h-11 sm:h-12 border-slate-300 hover:bg-slate-100 text-slate-800 font-bold rounded-xl text-xs sm:text-sm gap-2 cursor-pointer"
                    >
                      <PhoneCall size={16} className="text-emerald-600" />
                      <span>WhatsApp Order</span>
                    </Button>
                  </a>
                </div>
              </div>

              {/* Wholesale RFQ Quote Trigger */}
              <button
                type="button"
                onClick={() => setIsQuoteModalOpen(true)}
                className="w-full py-3 px-4 rounded-2xl border border-dashed border-orange-300 bg-orange-50/70 hover:bg-orange-100/80 text-orange-900 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <FileSpreadsheet size={15} className="text-orange-600" />
                <span>Buying wholesale drums or container loads? Request Official Proforma RFQ</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              <BackInStockNotificationButton
                product={
                  {
                    _id: product.id,
                    name: product.name,
                    slug: product.slug,
                  } as any
                }
                selectedOptions={{}}
                className="w-full py-6 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-extrabold text-sm shadow-md"
              />
              <button
                type="button"
                onClick={() => setIsQuoteModalOpen(true)}
                className="w-full py-3 px-4 rounded-2xl border border-dashed border-orange-300 bg-orange-50/70 hover:bg-orange-100/80 text-orange-900 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <FileSpreadsheet size={15} className="text-orange-600" />
                <span>Need wholesale reservation when restocked? Request Official RFQ</span>
              </button>
            </div>
          )}

          <QuoteRequestModal
            isOpen={isQuoteModalOpen}
            onClose={() => setIsQuoteModalOpen(false)}
            prefilledProductName={product.name}
          />

          {/* Trust Guarantees 4-Column Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 text-slate-600 text-xs">
            <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
              <ShieldCheck size={18} className="text-orange-600 shrink-0" />
              <span className="font-bold text-[11px] text-slate-800">Lab Tested Formulation</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
              <Truck size={18} className="text-orange-600 shrink-0" />
              <span className="font-bold text-[11px] text-slate-800">Prompt Dispatch</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
              <FileText size={18} className="text-orange-600 shrink-0" />
              <span className="font-bold text-[11px] text-slate-800">MSDS on Request</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
              <Clock size={18} className="text-orange-600 shrink-0" />
              <span className="font-bold text-[11px] text-slate-800">Direct Support</span>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Tab Deep Dive Specification & Overview Section */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Tab Headers */}
        <div className="flex border-b border-slate-200 overflow-x-auto scrollbar-hide bg-slate-50/50">
          {[
            { id: "overview", label: "Overview & Applications", icon: FileText },
            { id: "specs", label: "Technical Specifications", icon: ShieldCheck },
            { id: "wholesale", label: "Wholesale & Bulk Orders", icon: Tag },
            { id: "shipping", label: "Delivery & Storage", icon: Truck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-6 py-4 text-xs font-extrabold uppercase tracking-wider transition-all border-b-2 shrink-0 ${
                  isActive
                    ? "border-orange-600 text-orange-600 bg-white"
                    : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
                }`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panes */}
        <div className="p-6 sm:p-10">
          {activeTab === "overview" && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h3 className="text-lg font-black text-slate-900 mb-3">
                  Product Overview &amp; Applications
                </h3>
                <div className="prose prose-slate text-sm text-slate-600 leading-relaxed max-w-none">
                  {product.description ? (
                    <p>{product.description}</p>
                  ) : (
                    <p>
                      High-grade industrial supply engineered by OSVID LTD. Designed for optimal performance, durability, and reliability in heavy-duty commercial, utility, and manufacturing environments.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Recommended Applications
                  </h4>
                  <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                    <li>Industrial surface treatment &amp; protection</li>
                    <li>Commercial utility &amp; manufacturing processes</li>
                    <li>Structural bonding, sealing &amp; coating</li>
                    <li>High-performance engineering applications</li>
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Storage &amp; Handling
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Store tightly sealed in original packaging in a dry, ventilated area. Protect from direct moisture and extreme temperatures.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "specs" && (
            <div className="space-y-6 max-w-4xl">
              <h3 className="text-lg font-black text-slate-900 mb-2">
                Technical &amp; Material Specifications
              </h3>
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <table className="w-full text-xs text-left">
                  <tbody className="divide-y divide-slate-100">
                    <tr className="bg-slate-50/70">
                      <td className="px-5 py-3 font-bold text-slate-900 w-1/3">Product Name</td>
                      <td className="px-5 py-3 text-slate-700">{product.name}</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-bold text-slate-900">Category</td>
                      <td className="px-5 py-3 text-slate-700">{product.category || "Industrial Supplies"}</td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="px-5 py-3 font-bold text-slate-900">Standard Packaging Unit</td>
                      <td className="px-5 py-3 text-slate-700">{product.unit || "Units / kg"}</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-bold text-slate-900">SKU Reference</td>
                      <td className="px-5 py-3 font-mono text-slate-700">{currentSku || "OSV-IND-STD"}</td>
                    </tr>
                    <tr className="bg-slate-50/70">
                      <td className="px-5 py-3 font-bold text-slate-900">Shelf Life</td>
                      <td className="px-5 py-3 text-slate-700">18–24 months in unopened factory packaging</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-bold text-slate-900">Technical Data Sheet (TDS/MSDS)</td>
                      <td className="px-5 py-3 text-slate-700">Available upon request via technical support desk</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "wholesale" && (
            <div className="space-y-6 max-w-4xl">
              <h3 className="text-lg font-black text-slate-900 mb-2">
                Wholesale &amp; Contract Bulk Pricing
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                OSVID LTD provides verified volume purchasing tiers for manufacturers, project contractors, and regional distributors. Tier discounts calculate automatically at checkout:
              </p>

              {activeTiers && activeTiers.length > 0 ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-800 font-extrabold uppercase">
                      <tr>
                        <th className="px-5 py-3">Order Volume</th>
                        <th className="px-5 py-3">Discount</th>
                        <th className="px-5 py-3">Effective Unit Price</th>
                        <th className="px-5 py-3">Fulfillment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeTiers.map((tier, i) => (
                        <tr key={i} className="hover:bg-orange-50/40">
                          <td className="px-5 py-3.5 font-bold text-slate-900">
                            {tier.minQuantity} {tier.maxQuantity ? `– ${tier.maxQuantity}` : "+"} {product.unit || "units"}
                          </td>
                          <td className="px-5 py-3.5 text-orange-600 font-black">
                            -{tier.discountPercentage}%
                          </td>
                          <td className="px-5 py-3.5 font-bold text-slate-800">
                            {formatCurrency(
                              "NGN",
                              tier.unitPrice ||
                                Math.round(currentPrice * (1 - tier.discountPercentage / 100))
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">Standard / Pallet Dispatch</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  For bulk pallet or tanker truck quantities, please contact our wholesale sales desk directly via WhatsApp or phone.
                </div>
              )}
            </div>
          )}

          {activeTab === "shipping" && (
            <div className="space-y-6 max-w-4xl">
              <h3 className="text-lg font-black text-slate-900 mb-2">
                Nationwide Delivery &amp; Logistics
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Lagos &amp; South-West
                  </h4>
                  <p className="text-xs text-slate-600">
                    24–48 hours direct warehouse courier dispatch or facility pickup.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Abuja &amp; North-Central
                  </h4>
                  <p className="text-xs text-slate-600">
                    48–72 hours via specialized freight logistics partners.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Nationwide Nigeria
                  </h4>
                  <p className="text-xs text-slate-600">
                    Interstate heavy freight to Port Harcourt, Kano, Onitsha, and all regional terminals.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
