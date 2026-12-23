"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PricingTierItem } from "@/types/auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
import { calculateEffectiveVariantPrice, calculateItemEarnedPoints } from "@/lib/pricing/variant-pricing-engine";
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
    pointsKickInQty?: number;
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
  const { cart, addToCart, initiateBuyNow, globalCartPointsConfig } = useCart();

  const mainImage = product.imageUrl || product.image || "/images/placeholder.webp";
  const isVariableProduct =
    product.productType === "variable" ||
    (Array.isArray(product.variations) && product.variations.length > 0);

  const anyVariationHasPoints =
    Array.isArray(product.variations) &&
    product.variations.some(
      (v: any) =>
        (v?.pointsPerUnit !== undefined && Number(v.pointsPerUnit) > 0) ||
        (v?.pointsThreshold !== undefined && Number(v.pointsThreshold) > 0)
    );

  const hasAssignedPoints =
    Boolean(product.isPointsEligible !== false) &&
    ((product.pointsPerUnit !== undefined && Number(product.pointsPerUnit) > 0) ||
      (product.pointsThreshold !== undefined && Number(product.pointsThreshold) > 0) ||
      anyVariationHasPoints);

  const ptsKickInQty =
    product.isPointsEligible !== false && product.pointsKickInQty ? Number(product.pointsKickInQty) : 0;
  const ptsPerUnit =
    product.isPointsEligible !== false && product.pointsPerUnit ? Number(product.pointsPerUnit) : 0;
  const wholesaleKickInPoints =
    product.isPointsEligible !== false && product.pointsThreshold ? Number(product.pointsThreshold) : 0;
  const wholesaleDiscountPct =
    product.isPointsEligible !== false && product.pointsDiscountPercentage
      ? Number(product.pointsDiscountPercentage)
      : 0;

  const variationPriceRange = useMemo(() => {
    if (!isVariableProduct || !Array.isArray(product.variations) || product.variations.length === 0) {
      return null;
    }
    const regularPrices = product.variations
      .map((v: any) => Number(v.regularPrice || v.price || 0))
      .filter((n: number) => n > 0);
    const salePrices = product.variations
      .map((v: any) => {
        const reg = Number(v.regularPrice || v.price || 0);
        const sale = Number(v.discountPrice || v.salePrice || 0);
        return sale > 0 && sale < reg ? sale : reg;
      })
      .filter((n: number) => n > 0);
    if (salePrices.length === 0) return null;
    const hasSale = regularPrices.some((reg: number, idx: number) => salePrices[idx] < reg);
    return {
      min: Math.min(...salePrices),
      max: Math.max(...salePrices),
      regMin: Math.min(...regularPrices),
      regMax: Math.max(...regularPrices),
      hasSale,
    };
  }, [isVariableProduct, product.variations]);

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
        pointsKickInQty: product.pointsKickInQty,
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

  // Option Selector Modal State for variable products
  const [isOptionModalOpen, setIsOptionModalOpen] = useState(false);
  const [modalAttributes, setModalAttributes] = useState<Record<string, string>>({});
  const [modalVariationId, setModalVariationId] = useState<string>("");
  const [modalQuantity, setModalQuantity] = useState(1);
  const [varQuantities, setVarQuantities] = useState<Record<string, number>>({});
  const isMultiVariationMode =
    isVariableProduct &&
    (!product.attributes || product.attributes.length === 0) &&
    Array.isArray(product.variations) &&
    product.variations.length > 0;

  // Selected variation inside modal
  const selectedModalVariation = useMemo(() => {
    if (!isVariableProduct) return undefined;
    if (modalVariationId && product.variations) {
      const found = product.variations.find((v: any) => v.id === modalVariationId);
      if (found) return found;
    }
    if (product.variations && product.variations.length > 0 && Object.keys(modalAttributes).length > 0) {
      return product.variations.find((v: any) => {
        const attrs = v.attributes || {};
        return Object.entries(modalAttributes).every(
          ([key, val]) => !attrs[key] || attrs[key] === val
        );
      });
    }
    return undefined;
  }, [isVariableProduct, modalVariationId, modalAttributes, product.variations]);

  const hasSelectedModalOption = useMemo(() => {
    if (!isVariableProduct) return true;
    if (product.attributes && product.attributes.length > 0) {
      return product.attributes.every((attr: any) => Boolean(modalAttributes[attr.name]));
    }
    if (product.variations && product.variations.length > 0) {
      return Boolean(selectedModalVariation || modalVariationId);
    }
    return false;
  }, [isVariableProduct, product.attributes, product.variations, modalAttributes, selectedModalVariation, modalVariationId]);

  const modalUnitPrice = selectedModalVariation
    ? Number(selectedModalVariation.salePrice || selectedModalVariation.price || displayPrice || 0)
    : Number(displayDiscountPrice || displayPrice || 0);

  const modalPtsKickInQty =
    product.isPointsEligible !== false
      ? Number(
          selectedModalVariation?.pointsKickInQty !== undefined && selectedModalVariation.pointsKickInQty !== null
            ? selectedModalVariation.pointsKickInQty
            : product.pointsKickInQty || 0
        )
      : 0;

  const modalPtsPerUnit =
    product.isPointsEligible !== false
      ? Number(
          selectedModalVariation?.pointsPerUnit !== undefined && selectedModalVariation.pointsPerUnit !== null
            ? selectedModalVariation.pointsPerUnit
            : product.pointsPerUnit || 0
        )
      : 0;

  const modalPointsThreshold =
    product.isPointsEligible !== false
      ? Number(
          selectedModalVariation?.pointsThreshold !== undefined && selectedModalVariation.pointsThreshold !== null
            ? selectedModalVariation.pointsThreshold
            : product.pointsThreshold || 0
        )
      : 0;

  const modalPointsDiscountPct =
    product.isPointsEligible !== false
      ? Number(
          selectedModalVariation?.pointsDiscountPercentage !== undefined &&
            selectedModalVariation.pointsDiscountPercentage !== null
            ? selectedModalVariation.pointsDiscountPercentage
            : product.pointsDiscountPercentage || 0
        )
      : 0;

  const modalHasPoints =
    product.isPointsEligible !== false && (modalPtsPerUnit > 0 || modalPointsThreshold > 0);
  const modalEarnedPoints = calculateItemEarnedPoints(modalQuantity, modalPtsPerUnit, modalPtsKickInQty);
  const modalMinQtyForPoints =
    modalPtsPerUnit > 0 && modalPointsThreshold > 0
      ? modalPtsKickInQty + Math.ceil(modalPointsThreshold / modalPtsPerUnit)
      : modalPointsThreshold > 0
      ? modalPtsKickInQty + Math.ceil(modalPointsThreshold)
      : 0;

  const modalPricingResult = useMemo(() => {
    const baseVariantPrice = selectedModalVariation
      ? Number(selectedModalVariation.regularPrice || selectedModalVariation.price || modalUnitPrice)
      : modalUnitPrice;
    return calculateEffectiveVariantPrice({
      baseProductPrice: baseVariantPrice,
      variant: selectedModalVariation
        ? {
            ...selectedModalVariation,
            priceOverride: baseVariantPrice,
            pricingTiers: selectedModalVariation.pricingTiers || product.pricingTiers,
          }
        : {
            priceOverride: modalUnitPrice,
            pricingTiers: product.pricingTiers,
          },
      quantity: modalQuantity,
      pointsKickInQty: modalPtsKickInQty,
      pointsPerUnit: modalPtsPerUnit,
      pointsThreshold: modalPointsThreshold,
      pointsDiscountPercentage: modalPointsDiscountPct,
      accumulatedQualifyingPoints: modalEarnedPoints,
    });
  }, [
    selectedModalVariation,
    modalUnitPrice,
    product.pricingTiers,
    modalQuantity,
    modalPtsPerUnit,
    modalPointsThreshold,
    modalPointsDiscountPct,
    modalEarnedPoints,
  ]);

  const multiModalTotals = useMemo(() => {
    if (!isMultiVariationMode || !product.variations) {
      return { totalQty: 0, totalAmount: 0, totalPoints: 0, totalSavings: 0 };
    }
    let totalQty = 0;
    let totalAmount = 0;
    let totalPoints = 0;
    let totalSavings = 0;
    for (let vIdx = 0; vIdx < product.variations.length; vIdx++) {
      const v = product.variations[vIdx];
      const vKey = v.id || v.sku || v.name || `var_${vIdx}`;
      const qty = varQuantities[vKey] || 0;
      if (qty <= 0) continue;
      const vBasePrice = Number(v.discountPrice || v.salePrice || v.price || 0);
      const vKickIn = Number(v.pointsKickInQty || product.pointsKickInQty || 0);
      const vPtsPerUnit = Number(v.pointsPerUnit || 0);
      const vThreshold = Number(v.pointsThreshold || 0);
      const vDiscountPct = Number(v.pointsDiscountPercentage || 0);
      const vEarned = calculateItemEarnedPoints(qty, vPtsPerUnit, vKickIn);
      const res = calculateEffectiveVariantPrice({
        baseProductPrice: vBasePrice,
        variant: { ...v, priceOverride: vBasePrice },
        quantity: qty,
        pointsKickInQty: vKickIn,
        pointsPerUnit: vPtsPerUnit,
        pointsThreshold: vThreshold,
        pointsDiscountPercentage: vDiscountPct,
        accumulatedQualifyingPoints: vEarned,
      });
      totalQty += qty;
      totalAmount += res.lineTotal;
      totalPoints += vEarned;
      totalSavings += res.totalSavings;
    }
    return {
      totalQty,
      totalAmount,
      totalPoints: Math.round(totalPoints * 100) / 100,
      totalSavings,
    };
  }, [isMultiVariationMode, product.variations, product.pointsKickInQty, varQuantities]);

  const modalEffectiveUnitPrice = modalPricingResult.unitPrice || modalUnitPrice;
  const modalLineTotal = isMultiVariationMode
    ? multiModalTotals.totalAmount
    : modalPricingResult.lineTotal || modalUnitPrice * modalQuantity;

  const handleModalAddToCart = async () => {
    if (isMultiVariationMode) {
      const selectedVars = (product.variations || [])
        .map((v: any, vIdx: number) => ({
          v,
          vKey: v.id || v.sku || v.name || `var_${vIdx}`,
        }))
        .filter(({ vKey }) => (varQuantities[vKey] || 0) > 0);
      if (selectedVars.length === 0) {
        toast.warning("Set a quantity of at least 1 for one or more options.");
        return;
      }
      setIsAddingToCart(true);
      try {
        for (const { v, vKey } of selectedVars) {
          const qty = varQuantities[vKey] || 1;
          const vRegularPrice = Number(v.regularPrice || v.price || displayPrice || 0);
          const vSaleRaw = Number(v.discountPrice || v.salePrice || 0);
          const vSalePrice = vSaleRaw > 0 && vSaleRaw < vRegularPrice ? vSaleRaw : undefined;
          const vLabel = v.name || Object.values(v.attributes || {}).join(" / ") || `Option ${vKey}`;
          const cartItem: Omit<CartItem, "cartItemId" | "quantity"> = {
            id: product.id,
            name: product.name,
            imageUrl: v.imageUrl || mainImage,
            variant: vLabel,
            variationId: vKey,
            variationAttributes: v.attributes,
            sku: v.sku,
            pricingTierId: v.pricingTierId || product.pricingTierId,
            pricingTierName: v.pricingTierName || product.pricingTierName,
            pricingTiers: product.pricingTiers,
            capacity: v.capacity !== undefined ? Number(v.capacity) : undefined,
            capacityUnit: v.capacityUnit || product.volumeUnit,
            volumeDiscountThreshold: product.volumeDiscountThreshold,
            volumeDiscountPercentage: product.volumeDiscountPercentage,
            volumeUnit: product.volumeUnit,
            pointsKickInQty: v.pointsKickInQty !== undefined ? Number(v.pointsKickInQty) : product.pointsKickInQty,
            pointsPerUnit: v.pointsPerUnit !== undefined ? Number(v.pointsPerUnit) : product.pointsPerUnit,
            pointsThreshold: v.pointsThreshold !== undefined ? Number(v.pointsThreshold) : product.pointsThreshold,
            pointsDiscountPercentage: v.pointsDiscountPercentage !== undefined ? Number(v.pointsDiscountPercentage) : product.pointsDiscountPercentage,
            isPointsEligible: product.isPointsEligible,
            priceData: {
              price: vRegularPrice,
              ...(vSalePrice !== undefined ? { discountedPrice: vSalePrice } : {}),
              currency,
              formatted: {
                price: formatCurrency(currency, vRegularPrice),
                ...(vSalePrice !== undefined ? { discountedPrice: formatCurrency(currency, vSalePrice) } : {}),
              },
            },
          };
          await addToCart(cartItem, qty);
        }
        setJustAdded(true);
        setVarQuantities({});
        setIsOptionModalOpen(false);
        toast.success(`Added ${selectedVars.length} option(s) of ${product.name} to cart!`);
      } catch (err) {
        console.error(err);
        toast.error("Failed to add to cart.");
      } finally {
        setIsAddingToCart(false);
      }
      return;
    }

    if (!hasSelectedModalOption) {
      toast.warning("Please choose an option first.");
      return;
    }
    setIsAddingToCart(true);
    try {
      const variantLabel = Object.keys(modalAttributes).length > 0
        ? Object.entries(modalAttributes).map(([k, v]) => `${k}: ${v}`).join(", ")
        : selectedModalVariation?.name || undefined;

      const cartItem: Omit<CartItem, "cartItemId" | "quantity"> = {
        id: product.id,
        name: product.name,
        imageUrl: selectedModalVariation?.imageUrl || mainImage,
        variant: variantLabel,
        variationId: selectedModalVariation?.id,
        variationAttributes: selectedModalVariation ? modalAttributes : undefined,
        sku: selectedModalVariation?.sku,
        pricingTierId: selectedModalVariation?.pricingTierId || product.pricingTierId,
        pricingTierName: selectedModalVariation?.pricingTierName || product.pricingTierName,
        pricingTiers: product.pricingTiers,
        capacity: selectedModalVariation?.capacity !== undefined ? Number(selectedModalVariation.capacity) : undefined,
        capacityUnit: selectedModalVariation?.capacityUnit || product.volumeUnit,
        volumeDiscountThreshold: product.volumeDiscountThreshold,
        volumeDiscountPercentage: product.volumeDiscountPercentage,
        volumeUnit: product.volumeUnit,
        pointsKickInQty: selectedModalVariation?.pointsKickInQty !== undefined ? Number(selectedModalVariation.pointsKickInQty) : product.pointsKickInQty,
        pointsPerUnit: selectedModalVariation?.pointsPerUnit !== undefined ? Number(selectedModalVariation.pointsPerUnit) : product.pointsPerUnit,
        pointsThreshold: selectedModalVariation?.pointsThreshold !== undefined ? Number(selectedModalVariation.pointsThreshold) : product.pointsThreshold,
        pointsDiscountPercentage: selectedModalVariation?.pointsDiscountPercentage !== undefined ? Number(selectedModalVariation.pointsDiscountPercentage) : product.pointsDiscountPercentage,
        isPointsEligible: product.isPointsEligible,
        priceData: {
          price: modalUnitPrice,
          currency,
          formatted: {
            price: formatCurrency(currency, modalUnitPrice),
          },
        },
      };

      await addToCart(cartItem, modalQuantity);
      setJustAdded(true);
      setIsOptionModalOpen(false);
      toast.success(`Added ${modalQuantity}x ${product.name} (${variantLabel || "Selected Option"}) to cart!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to add to cart.");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleModalBuyNow = async () => {
    if (isMultiVariationMode) {
      const selectedVars = (product.variations || [])
        .map((v: any, vIdx: number) => ({
          v,
          vKey: v.id || v.sku || v.name || `var_${vIdx}`,
        }))
        .filter(({ vKey }) => (varQuantities[vKey] || 0) > 0);
      if (selectedVars.length === 0) {
        toast.warning("Set a quantity of at least 1 for one or more options.");
        return;
      }
      if (selectedVars.length === 1) {
        const { v, vKey } = selectedVars[0];
        const qty = varQuantities[vKey] || 1;
        const vPrice = Number(v.discountPrice || v.salePrice || v.price || displayPrice || 0);
        const vLabel = v.name || Object.values(v.attributes || {}).join(" / ") || `Option ${vKey}`;
        setIsOptionModalOpen(false);
        initiateBuyNow(
          {
            id: product.id,
            name: product.name,
            imageUrl: v.imageUrl || mainImage,
            variant: vLabel,
            variationId: vKey,
            variationAttributes: v.attributes,
            sku: v.sku,
            pricingTierId: v.pricingTierId || product.pricingTierId,
            pricingTierName: v.pricingTierName || product.pricingTierName,
            pricingTiers: product.pricingTiers,
            capacity: v.capacity !== undefined ? Number(v.capacity) : undefined,
            capacityUnit: v.capacityUnit || product.volumeUnit,
            volumeDiscountThreshold: product.volumeDiscountThreshold,
            volumeDiscountPercentage: product.volumeDiscountPercentage,
            volumeUnit: product.volumeUnit,
            pointsKickInQty: v.pointsKickInQty !== undefined ? Number(v.pointsKickInQty) : product.pointsKickInQty,
            pointsPerUnit: v.pointsPerUnit !== undefined ? Number(v.pointsPerUnit) : product.pointsPerUnit,
            pointsThreshold: v.pointsThreshold !== undefined ? Number(v.pointsThreshold) : product.pointsThreshold,
            pointsDiscountPercentage: v.pointsDiscountPercentage !== undefined ? Number(v.pointsDiscountPercentage) : product.pointsDiscountPercentage,
            isPointsEligible: product.isPointsEligible,
            priceData: {
              price: vPrice,
              currency,
              formatted: { price: formatCurrency(currency, vPrice) },
            },
          },
          qty
        );
        return;
      }
      await handleModalAddToCart();
      router.push("/checkout");
      return;
    }

    if (!hasSelectedModalOption) {
      toast.warning("Please select an option before buying now.");
      return;
    }
    const variantLabel = Object.keys(modalAttributes).length > 0
      ? Object.entries(modalAttributes).map(([k, v]) => `${k}: ${v}`).join(", ")
      : selectedModalVariation?.name || undefined;

    const buyItem: Omit<CartItem, "cartItemId" | "quantity"> = {
      id: product.id,
      name: product.name,
      imageUrl: selectedModalVariation?.imageUrl || mainImage,
      variant: variantLabel,
      variationId: selectedModalVariation?.id,
      variationAttributes: selectedModalVariation ? modalAttributes : undefined,
      sku: selectedModalVariation?.sku,
      pricingTierId: selectedModalVariation?.pricingTierId || product.pricingTierId,
      pricingTierName: selectedModalVariation?.pricingTierName || product.pricingTierName,
      pricingTiers: product.pricingTiers,
      capacity: selectedModalVariation?.capacity !== undefined ? Number(selectedModalVariation.capacity) : undefined,
      capacityUnit: selectedModalVariation?.capacityUnit || product.volumeUnit,
      volumeDiscountThreshold: product.volumeDiscountThreshold,
      volumeDiscountPercentage: product.volumeDiscountPercentage,
      volumeUnit: product.volumeUnit,
      pointsKickInQty: selectedModalVariation?.pointsKickInQty !== undefined ? Number(selectedModalVariation.pointsKickInQty) : product.pointsKickInQty,
      pointsPerUnit: selectedModalVariation?.pointsPerUnit !== undefined ? Number(selectedModalVariation.pointsPerUnit) : product.pointsPerUnit,
      pointsThreshold: selectedModalVariation?.pointsThreshold !== undefined ? Number(selectedModalVariation.pointsThreshold) : product.pointsThreshold,
      pointsDiscountPercentage: selectedModalVariation?.pointsDiscountPercentage !== undefined ? Number(selectedModalVariation.pointsDiscountPercentage) : product.pointsDiscountPercentage,
      isPointsEligible: product.isPointsEligible,
      priceData: {
        price: modalUnitPrice,
        currency,
        formatted: {
          price: formatCurrency(currency, modalUnitPrice),
        },
      },
    };

    setIsOptionModalOpen(false);
    initiateBuyNow(buyItem, modalQuantity);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isVariableProduct) {
      setIsOptionModalOpen(true);
      toast.info("Please select an option to buy now.");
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
      pointsKickInQty: product.pointsKickInQty,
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
            <span className="text-xs font-medium text-slate-400">OSVID Industrial Supply</span>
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
              {variationPriceRange ? (
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-sm sm:text-base md:text-lg font-black text-slate-900 tracking-tight break-words">
                    {variationPriceRange.min !== variationPriceRange.max
                      ? `${formatCurrency(currency, variationPriceRange.min)} – ${formatCurrency(currency, variationPriceRange.max)}`
                      : formatCurrency(currency, variationPriceRange.min)}
                  </span>
                  {variationPriceRange.hasSale && (
                    <span className="text-[11px] sm:text-xs text-slate-400 line-through font-medium">
                      {variationPriceRange.regMin !== variationPriceRange.regMax
                        ? `${formatCurrency(currency, variationPriceRange.regMin)} – ${formatCurrency(currency, variationPriceRange.regMax)}`
                        : formatCurrency(currency, variationPriceRange.regMin)}
                    </span>
                  )}
                </div>
              ) : displayPrice !== undefined && (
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

          {/* Subtle highlighted points write-up ONLY if points actually assigned by admin */}
          {hasAssignedPoints && (
            <div className="text-[11px] font-medium text-amber-900 bg-amber-50/70 border border-amber-200/60 px-2.5 py-1 rounded-lg">
              {ptsPerUnit > 0 || wholesaleKickInPoints > 0 ? (
                <>
                  {ptsKickInQty > 0
                    ? `Order ${ptsKickInQty}+ units to start earning ${ptsPerUnit} pts/unit.`
                    : ptsPerUnit > 0
                    ? `Earns ${ptsPerUnit} pts/unit.`
                    : ""}
                  {wholesaleKickInPoints > 0 && wholesaleDiscountPct > 0
                    ? ` Reach ${wholesaleKickInPoints} pts for ${wholesaleDiscountPct}% off.`
                    : wholesaleKickInPoints > 0
                    ? ` Discount threshold: ${wholesaleKickInPoints} pts.`
                    : ""}
                </>
              ) : (
                "Wholesale points available per option (click Select Option to view)."
              )}
            </div>
          )}

          {/* Subtle combined cart-wide points write-up (plain text, not a button) */}
          {globalCartPointsConfig?.enabled &&
            globalCartPointsConfig.pointsThreshold > 0 &&
            globalCartPointsConfig.discountPercentage > 0 && (
              <p className="text-[10.5px] text-slate-500 leading-snug">
                Combined cart offer: Reach {globalCartPointsConfig.pointsThreshold} total pts in your cart for{" "}
                <span className="font-semibold text-slate-700">
                  {globalCartPointsConfig.discountPercentage}% off
                </span>{" "}
                your entire order.
              </p>
            )}

          {/* Multiple Variations Notice for Variable Products */}
          {isVariableProduct && (
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-700 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg w-full">
              <Layers size={11} className="text-orange-600 shrink-0" />
              <span>Multiple specifications & sizes available</span>
            </div>
          )}

          {/* Action CTAs: Stacked vertically filling card, Green Buy Now on top, Brand color Select Option / Add to Cart underneath */}
          <div className="flex flex-col gap-2 w-full pt-1">
            <Button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isVariableProduct) {
                  setIsOptionModalOpen(true);
                  toast.info("Please select an option to buy now.");
                } else {
                  handleBuyNow(e);
                }
              }}
              className="w-full min-h-[38px] sm:min-h-[40px] h-auto py-2.5 px-3 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow-md flex items-center justify-center gap-1.5 text-center whitespace-normal break-words leading-tight cursor-pointer transition-colors"
            >
              <Zap className="h-3.5 w-3.5 fill-current shrink-0" />
              <span>Buy Now</span>
            </Button>

            {isVariableProduct ? (
              <Button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsOptionModalOpen(true);
                }}
                className="w-full min-h-[38px] sm:min-h-[40px] h-auto py-2.5 px-3 rounded-xl text-xs font-bold bg-osvid-orange hover:bg-orange-600 text-white shadow-sm hover:shadow-md flex items-center justify-center gap-1.5 text-center whitespace-normal break-words leading-tight cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-1 shrink-0">
                  <ShoppingCart className="h-3.5 w-3.5 text-white" />
                  <Layers className="h-3 w-3 text-white/90" />
                </span>
                <span>Select Options</span>
              </Button>
            ) : (
              <Button
                onClick={handleAddToCart}
                disabled={isAddingToCart}
                className={`w-full min-h-[38px] sm:min-h-[40px] h-auto py-2.5 px-3 rounded-xl text-xs font-bold transition-colors bg-osvid-orange hover:bg-orange-600 text-white shadow-sm hover:shadow-md flex items-center justify-center gap-1.5 text-center whitespace-normal break-words leading-tight cursor-pointer ${
                  justAdded || isInCart
                    ? "bg-emerald-700 hover:bg-emerald-800"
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
                    <Check className="h-3.5 w-3.5 text-white shrink-0" />
                    <span>In Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-3.5 w-3.5 text-white shrink-0" />
                    <span>Add to Cart</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Option Selection Modal for Variable Products */}
      {isVariableProduct && (
        <Dialog open={isOptionModalOpen} onOpenChange={setIsOptionModalOpen}>
          <DialogContent className="w-[90vw] sm:max-w-[60vw] max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8 bg-white border border-slate-200 shadow-2xl">
            <DialogHeader className="space-y-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-900 text-xs font-black uppercase">
                  <Layers size={12} className="text-orange-600" />
                  Select Variation
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {product.category || "Industrial Formulation"}
                </span>
              </div>
              <DialogTitle className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                {product.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-600">
                Please select your preferred specification and quantity below before adding to cart or purchasing.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 pt-4">
              {/* Product preview banner */}
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                  <Image
                    src={selectedModalVariation?.imageUrl || mainImage}
                    alt={product.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-base font-black text-slate-900">
                    {formatCurrency(currency, modalUnitPrice)}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {hasSelectedModalOption
                      ? `Selected: ${
                          Object.entries(modalAttributes).map(([k, v]) => `${k}: ${v}`).join(", ") ||
                          selectedModalVariation?.name || "Ready"
                        }`
                      : "Please choose an option"}
                  </div>
                </div>
              </div>

              {/* Attributes based selection */}
              {product.attributes && product.attributes.length > 0 && (
                <div className="space-y-4">
                  {product.attributes.map((attr: any) => (
                    <div key={attr.id || attr.name} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">{attr.name}:</span>
                        <span className="font-extrabold text-orange-600">
                          {modalAttributes[attr.name] || "None selected"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(attr.values || []).map((val: string) => {
                          const isSelected = modalAttributes[attr.name] === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => {
                                const updated = { ...modalAttributes, [attr.name]: val };
                                setModalAttributes(updated);
                              }}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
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

              {/* Multi-Variation Folder Selection when no attributes */}
              {isMultiVariationMode && product.variations && (
                <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1">
                  <span className="text-xs font-bold text-slate-700 block">
                    Select one or multiple options &amp; quantities:
                  </span>
                  <div className="space-y-2.5">
                    {product.variations.map((v: any, vIdx: number) => {
                      const vKey = v.id || v.sku || v.name || `var_${vIdx}`;
                      const vQty = varQuantities[vKey] || 0;
                      const vLabel = v.name || Object.values(v.attributes || {}).join(" / ") || `Option ${vIdx + 1}`;
                      const vRegPrice = Number(v.regularPrice || v.price || 0);
                      const vSaleRaw = Number(v.discountPrice || v.salePrice || 0);
                      const vHasSale = vSaleRaw > 0 && vSaleRaw < vRegPrice;
                      const vBasePrice = vHasSale ? vSaleRaw : vRegPrice;
                      const vKickIn = Number(v.pointsKickInQty || product.pointsKickInQty || 0);
                      const vPtsPerUnit = Number(v.pointsPerUnit || 0);
                      const vThreshold = Number(v.pointsThreshold || 0);
                      const vDiscountPct = Number(v.pointsDiscountPercentage || 0);
                      const vHasPts = product.isPointsEligible !== false && (vPtsPerUnit > 0 || vThreshold > 0);
                      const vEarned = calculateItemEarnedPoints(vQty, vPtsPerUnit, vKickIn);
                      const vResult = calculateEffectiveVariantPrice({
                        baseProductPrice: vRegPrice,
                        variant: { ...v, priceOverride: vRegPrice, salePrice: vHasSale ? vSaleRaw : undefined },
                        quantity: Math.max(1, vQty),
                        pointsKickInQty: vKickIn,
                        pointsPerUnit: vPtsPerUnit,
                        pointsThreshold: vThreshold,
                        pointsDiscountPercentage: vDiscountPct,
                        accumulatedQualifyingPoints: vEarned,
                      });

                      return (
                        <div
                          key={vKey}
                          className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                            vQty > 0
                              ? "border-orange-500 bg-orange-50/40 shadow-xs"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-xs text-slate-900">{vLabel}</span>
                                <span className="font-black text-xs text-orange-600">
                                  {formatCurrency(currency, vQty > 0 ? vResult.unitPrice : vBasePrice)}
                                </span>
                                {(vHasSale || (vQty > 0 && vResult.unitPrice < vRegPrice)) && (
                                  <span className="text-[10px] line-through text-slate-400 font-medium">
                                    {formatCurrency(currency, vRegPrice)}
                                  </span>
                                )}
                              </div>
                              {(v.shortDescription || v.description) && (
                                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                                  {v.shortDescription || v.description}
                                </p>
                              )}
                              {Array.isArray(v.features) && v.features.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {v.features.slice(0, 4).map((feat: string, fi: number) => (
                                    <span
                                      key={fi}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600"
                                    >
                                      {feat}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center border border-slate-300 rounded-xl bg-white p-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setVarQuantities((prev) => ({
                                    ...prev,
                                    [vKey]: Math.max(0, (prev[vKey] || 0) - 1),
                                  }))
                                }
                                className="h-7 w-7 rounded-lg text-slate-800 font-extrabold hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={vQty}
                                onChange={(e) => {
                                  const parsed = parseInt(e.target.value, 10);
                                  setVarQuantities((prev) => ({
                                    ...prev,
                                    [vKey]: !isNaN(parsed) && parsed >= 0 ? parsed : 0,
                                  }));
                                }}
                                aria-label={`${vLabel} quantity`}
                                className="w-10 text-center font-black text-xs text-slate-900 bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setVarQuantities((prev) => ({
                                    ...prev,
                                    [vKey]: (prev[vKey] || 0) + 1,
                                  }))
                                }
                                className="h-7 w-7 rounded-lg text-slate-800 font-extrabold hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>

                          {vHasPts && (
                            <div className="text-[11px] bg-amber-50/80 border border-amber-200/70 rounded-xl px-2.5 py-1.5 text-amber-950 flex flex-wrap items-center justify-between gap-1.5">
                              <span>
                                {vKickIn > 0
                                  ? `Order ${vKickIn}+ units to earn ${vPtsPerUnit} pts/unit`
                                  : `Earns ${vPtsPerUnit} pts/unit`}
                                {vThreshold > 0 && vDiscountPct > 0
                                  ? ` • ${vThreshold} pts = ${vDiscountPct}% off`
                                  : ""}
                              </span>
                              {vQty > 0 && (
                                <span className="font-bold text-indigo-800">
                                  {vEarned} pts
                                  {vThreshold > 0 ? ` / ${vThreshold} pts` : ""}
                                  {vResult.isPointsDiscountApplied ? " (Discount Active!)" : ""}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity selector (Attribute-based or simple modal) */}
              {!isMultiVariationMode && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-700">Quantity:</span>
                <div className="flex items-center border border-slate-300 rounded-xl bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setModalQuantity((q) => Math.max(1, q - 1))}
                    disabled={modalQuantity <= 1}
                    className="h-8 w-8 rounded-lg text-slate-800 font-extrabold hover:bg-slate-100 flex items-center justify-center cursor-pointer disabled:opacity-40"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={modalQuantity}
                    onChange={(e) => {
                      const parsed = parseInt(e.target.value, 10);
                      setModalQuantity(!isNaN(parsed) && parsed >= 1 ? parsed : 1);
                    }}
                    aria-label="Quantity"
                    className="w-14 text-center font-black text-sm text-slate-900 bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={() => setModalQuantity((q) => q + 1)}
                    className="h-8 w-8 rounded-lg text-slate-800 font-extrabold hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              )}

              {/* Per-variation Points Threshold & Immediate Live Calculation (single/attribute mode) */}
              {!isMultiVariationMode && hasAssignedPoints && (
                <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-950 space-y-1.5">
                  {!hasSelectedModalOption ? (
                    <p className="font-medium text-amber-900">
                      Select a variation above to see when the point system starts counting for that option.
                    </p>
                  ) : modalHasPoints ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">
                          For{" "}
                          {selectedModalVariation?.name ||
                            Object.values(modalAttributes).join(" / ") ||
                            "this option"}
                          :{" "}
                          {modalMinQtyForPoints > 0
                            ? `points start counting at ${modalMinQtyForPoints} ${
                                selectedModalVariation?.capacityUnit || product.volumeUnit || "units"
                              } (${modalPointsThreshold} pts${
                                modalPointsDiscountPct > 0 ? ` = ${modalPointsDiscountPct}% off` : ""
                              }).`
                            : `earns ${modalPtsPerUnit} pts per unit.`}
                        </span>
                        {modalPricingResult.isPointsDiscountApplied && (
                          <span className="text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                            {modalPointsDiscountPct}% Discount Active
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5 text-amber-900/90">
                        <span>
                          Calculated points: <strong>{modalEarnedPoints} pts</strong>
                          {modalPointsThreshold > 0 ? ` / ${modalPointsThreshold} pts` : ""}
                        </span>
                        {modalPricingResult.totalSavings > 0 ? (
                          <span className="font-bold text-emerald-700">
                            You save {formatCurrency(currency, modalPricingResult.totalSavings)}
                          </span>
                        ) : modalMinQtyForPoints > modalQuantity ? (
                          <span>
                            Add {modalMinQtyForPoints - modalQuantity} more to unlock{" "}
                            {modalPointsDiscountPct > 0 ? `${modalPointsDiscountPct}% off` : "points threshold"}
                          </span>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
              )}

              {/* Total & Action Buttons */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">
                    {isMultiVariationMode
                      ? `Selected (${multiModalTotals.totalQty} units${
                          multiModalTotals.totalPoints > 0 ? ` • ${multiModalTotals.totalPoints} pts` : ""
                        })`
                      : `Subtotal (${formatCurrency(currency, modalEffectiveUnitPrice)} / unit)`}
                  </span>
                  <div className="flex items-baseline gap-2">
                    {(!isMultiVariationMode ? modalPricingResult.totalSavings : multiModalTotals.totalSavings) > 0 && (
                      <span className="text-xs text-slate-400 line-through font-medium">
                        {formatCurrency(
                          currency,
                          isMultiVariationMode
                            ? multiModalTotals.totalAmount + multiModalTotals.totalSavings
                            : modalPricingResult.standardLineTotal
                        )}
                      </span>
                    )}
                    <span className="text-base font-black text-slate-900">
                      {formatCurrency(currency, modalLineTotal)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 w-full">
                  <Button
                    type="button"
                    onClick={handleModalBuyNow}
                    className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                  >
                    <Zap size={15} className="fill-current" />
                    <span>Buy Now ({formatCurrency(currency, modalLineTotal)})</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={handleModalAddToCart}
                    disabled={isAddingToCart}
                    className="w-full h-11 bg-osvid-orange hover:bg-orange-600 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                  >
                    <ShoppingCart size={15} />
                    <span>{isAddingToCart ? "Adding..." : "Add to Cart"}</span>
                  </Button>
                </div>

                <div className="text-center pt-1">
                  <Link
                    href={`/shop/${product.slug}`}
                    onClick={() => setIsOptionModalOpen(false)}
                    className="text-xs text-orange-600 hover:underline font-semibold"
                  >
                    View complete product details &amp; technical specifications &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </FadeInAnimationWrapper>
  );
}
