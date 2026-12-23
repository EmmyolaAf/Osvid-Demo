"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useRouter } from "next/navigation";
import { PricingTierItem } from "@/types/auth";
import {
  calculateCartWideEarnedPoints,
  calculateEffectiveVariantPrice,
  calculateItemEarnedPoints,
} from "@/lib/pricing/variant-pricing-engine";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase/client";
import {
  cleanFirestoreData,
  GlobalCartPointsSettings,
  subscribeToGlobalCartPointsSettings,
} from "@/lib/firebase/firestore";
import { doc, getDoc, setDoc, deleteDoc, collection } from "firebase/firestore";

const getCartVariationKey = (p: { variationId?: string; variant?: string; sku?: string }) =>
  (p.variationId || p.variant || p.sku || "default").trim().toLowerCase();

function deduplicateCartItems(items: CartItem[]): CartItem[] {
  if (!Array.isArray(items)) return [];
  const map = new Map<string, CartItem>();
  for (const item of items) {
    if (!item || !item.id) continue;
    const key = `${item.id}::${getCartVariationKey(item)}`;
    const existing = map.get(key);
    if (existing) {
      map.set(key, {
        ...existing,
        quantity: existing.quantity + (Number(item.quantity) || 1),
      });
    } else {
      map.set(key, { ...item, quantity: Math.max(1, Number(item.quantity) || 1) });
    }
  }
  return Array.from(map.values());
}

const LOCAL_STORAGE_KEY = "osvid_persistent_cart_v2";
const CART_META_KEY = "osvid_cart_meta_v2";
const GUEST_CART_ID_KEY = "osvid_guest_cart_id_v1";
const LEGACY_STORAGE_KEYS = ["cart", "osvid_cart_items"];

function getOrCreateGuestCartId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = localStorage.getItem(GUEST_CART_ID_KEY) || "";
    if (!id) {
      const match = document.cookie.match(new RegExp(`(?:^|; )${GUEST_CART_ID_KEY}=([^;]*)`));
      if (match && match[1]) id = decodeURIComponent(match[1]);
    }
    if (!id || id.length < 16) {
      id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `guest_${crypto.randomUUID()}`
          : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 12)}_${Math.random().toString(36).slice(2, 8)}`;
    }
    localStorage.setItem(GUEST_CART_ID_KEY, id);
    document.cookie = `${GUEST_CART_ID_KEY}=${encodeURIComponent(id)}; path=/; max-age=31536000; SameSite=Lax`;
    return id;
  } catch {
    return "";
  }
}

// Standardized type definitions
type PriceData = {
  price: number;
  discountedPrice?: number;
  currency: string;
  formatted: {
    price: string;
    discountedPrice?: string;
  };
};

export type CartItem = {
  id: string;
  cartItemId: string;
  name: string;
  quantity: number;
  imageUrl: string;
  variant?: string;
  variationId?: string;
  variationAttributes?: Record<string, string>;
  sku?: string;
  priceData: PriceData;
  pricingTierId?: string;
  pricingTierName?: string;
  pricingTiers?: PricingTierItem[];
  capacity?: number;
  capacityUnit?: string;
  volumeDiscountThreshold?: number;
  volumeDiscountPercentage?: number;
  volumeUnit?: string;
  pointsKickInQty?: number;
  pointsPerUnit?: number;
  pointsThreshold?: number;
  pointsDiscountPercentage?: number;
  pointsEarned?: number;
  isPointsEligible?: boolean;
};

export function getEffectiveCartItemPrice(
  item: CartItem,
  allItems?: CartItem[],
  accountQualifyingPoints: number = 0,
  globalCartPointsConfig?: GlobalCartPointsSettings,
  ignorePointsDiscount: boolean = false
): {
  unitPrice: number;
  baseUnitPrice: number;
  appliedTier?: PricingTierItem;
  discountPercentage: number;
  isVolumeDiscountApplied: boolean;
  isPointsDiscountApplied: boolean;
  isGlobalCartDiscountApplied?: boolean;
  appliedPointsDiscountPercentage?: number;
  qualifyingPointsThreshold?: number;
  pointsPerUnit: number;
  pointsEarned: number;
  cumulativeVolume: number;
  volumeThreshold?: number;
  volumeUnit?: string;
  discountReason?: string;
  savingsPerUnit: number;
} {
  const sameProductItems = (allItems && allItems.length > 0 ? allItems : [item]).filter(
    (i) => i.id === item.id
  );
  const cumulativeVolume = sameProductItems.reduce(
    (acc, i) => acc + Number(i.quantity) * (Number(i.capacity) || 0),
    0
  );

  const activeItems = allItems && allItems.length > 0 ? allItems : [item];
  const perItemPoints =
    Math.round(
      activeItems.reduce(
        (acc, i) => acc + calculateItemEarnedPoints(i.quantity, i.pointsPerUnit, i.pointsKickInQty),
        0
      ) * 100
    ) / 100;
  const totalCartQuantity = activeItems.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);
  const cartWidePoints =
    !ignorePointsDiscount &&
    globalCartPointsConfig?.enabled &&
    Number(globalCartPointsConfig?.pointsPerUnit) > 0
      ? calculateCartWideEarnedPoints(totalCartQuantity, globalCartPointsConfig)
      : 0;
  const totalCartPoints = Math.max(perItemPoints, cartWidePoints);
  const totalAccumulatedPoints =
    Math.round((totalCartPoints + (Number(accountQualifyingPoints) || 0)) * 100) / 100;

  const engineResult = calculateEffectiveVariantPrice({
    baseProductPrice: item.priceData.price,
    variant: {
      priceOverride: item.priceData.price,
      salePrice: item.priceData.discountedPrice,
      pricingTiers: item.pricingTiers,
      capacity: item.capacity,
      pointsKickInQty: item.pointsKickInQty,
      pointsPerUnit: item.pointsPerUnit,
      pointsThreshold: item.pointsThreshold,
      pointsDiscountPercentage: item.pointsDiscountPercentage,
      isPointsEligible: item.isPointsEligible,
    },
    quantity: item.quantity,
    cumulativeProductVolume: cumulativeVolume,
    volumeDiscountThreshold: item.volumeDiscountThreshold,
    volumeDiscountPercentage: item.volumeDiscountPercentage,
    pointsKickInQty: item.pointsKickInQty,
    pointsPerUnit: item.pointsPerUnit,
    pointsThreshold: ignorePointsDiscount ? 0 : item.pointsThreshold,
    pointsDiscountPercentage: ignorePointsDiscount ? 0 : item.pointsDiscountPercentage,
    accumulatedQualifyingPoints: ignorePointsDiscount ? 0 : totalAccumulatedPoints,
    globalCartPointsConfig: ignorePointsDiscount ? undefined : globalCartPointsConfig,
  });

  const volUnit = item.volumeUnit || item.capacityUnit || "Liters";

  let discountReason: string | undefined = undefined;
  if (engineResult.isGlobalCartDiscountApplied) {
    discountReason = `Cart Points Discount (${engineResult.appliedPointsDiscountPercentage}% off)`;
  } else if (engineResult.isPointsDiscountApplied) {
    discountReason = `Points Qualified (${engineResult.appliedPointsDiscountPercentage || item.pointsDiscountPercentage}% off)`;
  } else if (engineResult.isVolumeWholesaleApplied) {
    discountReason = `Volume Wholesale (${cumulativeVolume} ${volUnit} reached)`;
  } else if (engineResult.appliedFlashSale) {
    discountReason = engineResult.appliedFlashSale.badgeText || "Flash Deal";
  } else if (engineResult.appliedTier?.discountPercentage) {
    discountReason = `${engineResult.appliedTier.discountPercentage}% Tier Discount`;
  }

  return {
    unitPrice: engineResult.unitPrice,
    baseUnitPrice: engineResult.baseUnitPrice,
    appliedTier: engineResult.appliedTier,
    discountPercentage: engineResult.discountPercentage,
    isVolumeDiscountApplied: engineResult.isVolumeWholesaleApplied,
    isPointsDiscountApplied: engineResult.isPointsDiscountApplied,
    isGlobalCartDiscountApplied: engineResult.isGlobalCartDiscountApplied,
    appliedPointsDiscountPercentage: engineResult.appliedPointsDiscountPercentage,
    qualifyingPointsThreshold: engineResult.qualifyingPointsThreshold,
    pointsPerUnit: Number(item.pointsPerUnit) || 0,
    pointsEarned: engineResult.pointsEarned,
    cumulativeVolume,
    volumeThreshold: item.volumeDiscountThreshold ? Number(item.volumeDiscountThreshold) : undefined,
    volumeUnit: volUnit,
    discountReason,
    savingsPerUnit: engineResult.savingsPerUnit,
  };
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (
    product: Omit<CartItem, "cartItemId" | "quantity">,
    quantity?: number
  ) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  subtotalWithoutPoints: number;
  totalCartPoints: number;
  accountQualifyingPoints: number;
  globalCartPointsConfig: GlobalCartPointsSettings;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  isLoading: boolean;
  error: string | null;
  cartCreatedAt: string | null;
  cartUpdatedAt: string | null;
  buyNowItem: CartItem | null;
  setBuyNowItem: (item: CartItem | null) => void;
  clearBuyNow: () => void;
  initiateBuyNow: (
    product: Omit<CartItem, "cartItemId" | "quantity">,
    quantity?: number
  ) => void;
  activeCheckoutItems: CartItem[];
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, userProfile } = useAuth();
  const accountQualifyingPoints = 0; // Points bank disabled: points apply per order only
  const [globalCartPointsConfig, setGlobalCartPointsConfig] = useState<GlobalCartPointsSettings>({
    enabled: false,
    pointsThreshold: 0,
    discountPercentage: 0,
  });
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeToGlobalCartPointsSettings(setGlobalCartPointsConfig);
    return () => unsubscribe();
  }, []);
  const [buyNowItem, setBuyNowItemState] = useState<CartItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cartCreatedAt, setCartCreatedAt] = useState<string | null>(null);
  const [cartUpdatedAt, setCartUpdatedAt] = useState<string | null>(null);
  const isInitialLoadRef = useRef(true);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize buyNowItem from sessionStorage if present
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const raw = sessionStorage.getItem("osvid_buy_now_item_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.id) {
            setBuyNowItemState(parsed);
          }
        }
      }
    } catch (e) {
      console.warn("Could not load buy now item:", e);
    }
  }, []);

  const setBuyNowItem = useCallback((item: CartItem | null) => {
    setBuyNowItemState(item);
    try {
      if (typeof window !== "undefined") {
        if (item) {
          sessionStorage.setItem("osvid_buy_now_item_v1", JSON.stringify(item));
        } else {
          sessionStorage.removeItem("osvid_buy_now_item_v1");
        }
      }
    } catch (e) {
      console.warn("Could not persist buy now item:", e);
    }
  }, []);

  const clearBuyNow = useCallback(() => {
    setBuyNowItem(null);
  }, [setBuyNowItem]);

  const initiateBuyNow = useCallback(
    (product: Omit<CartItem, "cartItemId" | "quantity">, quantity: number = 1) => {
      const uniqueId = `buynow_${product.id}_${Date.now()}`;
      const item: CartItem = {
        ...product,
        cartItemId: uniqueId,
        quantity: Math.max(1, quantity),
      };
      setBuyNowItem(item);
      router.push("/checkout");
    },
    [setBuyNowItem, router]
  );

  const activeCheckoutItems = useMemo(() => {
    return buyNowItem ? [buyNowItem] : cart;
  }, [buyNowItem, cart]);

  // 1. Initial Load from Persistent Local Storage (with Legacy Migration)
  useEffect(() => {
    const loadInitialCart = () => {
      try {
        if (typeof window === "undefined") return;

        let parsedItems: CartItem[] = [];

        // Try primary persistent storage
        const primaryRaw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (primaryRaw) {
          try {
            parsedItems = JSON.parse(primaryRaw);
          } catch (e) {
            console.warn("Could not parse primary persistent cart:", e);
          }
        }

        // Check legacy fallbacks if primary is empty
        if (!parsedItems || parsedItems.length === 0) {
          for (const key of LEGACY_STORAGE_KEYS) {
            const legacyVal = localStorage.getItem(key) || sessionStorage.getItem(key);
            if (legacyVal) {
              try {
                const legItems = JSON.parse(legacyVal);
                if (Array.isArray(legItems) && legItems.length > 0) {
                  parsedItems = legItems;
                  // Migrate immediately to persistent key
                  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(legItems));
                  break;
                }
              } catch {
                // Ignore parse errors on legacy keys
              }
            }
          }
        }

        // Load or initialize metadata
        let metaRaw = localStorage.getItem(CART_META_KEY);
        let meta = metaRaw ? JSON.parse(metaRaw) : null;
        if (!meta && parsedItems && parsedItems.length > 0) {
          meta = {
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          localStorage.setItem(CART_META_KEY, JSON.stringify(meta));
        }

        if (meta) {
          setCartCreatedAt(meta.createdAt || null);
          setCartUpdatedAt(meta.updatedAt || null);
        }

        setCart(deduplicateCartItems(Array.isArray(parsedItems) ? parsedItems : []));
      } catch (err) {
        setError("Failed to load cart data");
        console.error("Cart load error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialCart();
  }, []);

  // 2. Synchronize with Cloud Firestore for BOTH signed-in users (user_carts) and guests (guest_carts)
  useEffect(() => {
    if (isLoading) return;

    let isMounted = true;
    const currentUserId = user?.uid;
    const guestCartId = getOrCreateGuestCartId();

    async function syncCloudCart() {
      try {
        if (currentUserId) {
          const userCartRef = doc(collection(db, "user_carts"), currentUserId);
          const guestCartRef = guestCartId ? doc(collection(db, "guest_carts"), guestCartId) : null;

          const [userSnap, guestSnap] = await Promise.all([
            getDoc(userCartRef),
            guestCartRef ? getDoc(guestCartRef).catch(() => null) : Promise.resolve(null),
          ]);

          if (!isMounted) return;

          const cloudUserItems: CartItem[] =
            userSnap.exists() && Array.isArray((userSnap.data() as any)?.items)
              ? (userSnap.data() as any).items
              : [];
          const cloudGuestItems: CartItem[] =
            guestSnap && guestSnap.exists() && Array.isArray((guestSnap.data() as any)?.items)
              ? (guestSnap.data() as any).items
              : [];

          let mergedItemsSnapshot: CartItem[] = [];
          setCart((localCart) => {
            const mergedMap = new Map<string, CartItem>();
            const addOrMax = (items: CartItem[]) => {
              items.forEach((ci) => {
                if (!ci || !ci.id) return;
                const key = `${ci.id}::${getCartVariationKey(ci)}`;
                const existing = mergedMap.get(key);
                if (existing) {
                  mergedMap.set(key, {
                    ...existing,
                    quantity: Math.max(existing.quantity, Number(ci.quantity) || 1),
                  });
                } else {
                  mergedMap.set(key, { ...ci, quantity: Math.max(1, Number(ci.quantity) || 1) });
                }
              });
            };

            addOrMax(cloudUserItems);
            addOrMax(cloudGuestItems);
            addOrMax(localCart);

            mergedItemsSnapshot = Array.from(mergedMap.values());
            if (typeof window !== "undefined") {
              try {
                localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mergedItemsSnapshot));
              } catch {}
            }
            return mergedItemsSnapshot;
          });

          if (mergedItemsSnapshot.length > 0) {
            await setDoc(userCartRef, {
              items: cleanFirestoreData(mergedItemsSnapshot),
              userId: currentUserId,
              updatedAt: new Date().toISOString(),
            });
          }
          if (guestCartRef && cloudGuestItems.length > 0) {
            await deleteDoc(guestCartRef).catch(() => {});
          }
        } else if (guestCartId) {
          const guestCartRef = doc(collection(db, "guest_carts"), guestCartId);
          const guestSnap = await getDoc(guestCartRef);
          if (!isMounted) return;

          if (guestSnap.exists()) {
            const cloudItems: CartItem[] = Array.isArray((guestSnap.data() as any)?.items)
              ? (guestSnap.data() as any).items
              : [];
            if (cloudItems.length > 0) {
              setCart((localCart) => {
                const mergedMap = new Map<string, CartItem>();
                cloudItems.forEach((ci) => {
                  if (!ci || !ci.id) return;
                  const key = `${ci.id}::${getCartVariationKey(ci)}`;
                  mergedMap.set(key, { ...ci, quantity: Math.max(1, Number(ci.quantity) || 1) });
                });
                localCart.forEach((li) => {
                  if (!li || !li.id) return;
                  const key = `${li.id}::${getCartVariationKey(li)}`;
                  const existing = mergedMap.get(key);
                  if (existing) {
                    mergedMap.set(key, {
                      ...existing,
                      quantity: Math.max(existing.quantity, Number(li.quantity) || 1),
                    });
                  } else {
                    mergedMap.set(key, { ...li, quantity: Math.max(1, Number(li.quantity) || 1) });
                  }
                });
                const merged = Array.from(mergedMap.values());
                if (typeof window !== "undefined") {
                  try {
                    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
                  } catch {}
                }
                return merged;
              });
            }
          }
        }
      } catch (cloudErr) {
        console.warn("Could not synchronize cart with Firestore:", cloudErr);
      }
    }

    syncCloudCart();

    return () => {
      isMounted = false;
    };
  }, [user?.uid, isLoading]);

  // 3. Save cart to persistent local storage & Cloud Firestore (for both logged-in users and guests)
  useEffect(() => {
    if (isLoading) return;

    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      return;
    }

    const now = new Date().toISOString();
    setCartUpdatedAt(now);

    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cart));
        sessionStorage.setItem("cart", JSON.stringify(cart));

        const currentMetaRaw = localStorage.getItem(CART_META_KEY);
        const currentMeta = currentMetaRaw ? JSON.parse(currentMetaRaw) : {};
        const newMeta = {
          createdAt: currentMeta.createdAt || now,
          updatedAt: now,
          itemsCount: cart.length,
        };
        localStorage.setItem(CART_META_KEY, JSON.stringify(newMeta));
        if (!cartCreatedAt) setCartCreatedAt(newMeta.createdAt);
      }
    } catch (err) {
      console.error("Cart save error:", err);
    }

    const currentUserId = user?.uid;
    const guestCartId = !currentUserId ? getOrCreateGuestCartId() : "";
    if (!currentUserId && !guestCartId) return;

    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(async () => {
      try {
        const cartDocRef = currentUserId
          ? doc(collection(db, "user_carts"), currentUserId)
          : doc(collection(db, "guest_carts"), guestCartId);

        if (cart.length === 0) {
          await deleteDoc(cartDocRef);
        } else {
          await setDoc(cartDocRef, {
            items: cleanFirestoreData(cart),
            ...(currentUserId ? { userId: currentUserId } : { guestCartId }),
            updatedAt: now,
          });
        }
      } catch (syncErr) {
        console.warn("Cloud cart sync error:", syncErr);
      }
    }, 350);
  }, [cart, isLoading, user?.uid]);

  const addToCart = useCallback(
    (
      product: Omit<CartItem, "cartItemId" | "quantity">,
      quantity: number = 1
    ) => {
      setCart((prevCart) => {
        const targetKey = getCartVariationKey(product);

        const existingIndex = prevCart.findIndex(
          (item) => item.id === product.id && getCartVariationKey(item) === targetKey
        );

        if (existingIndex >= 0) {
          return prevCart.map((item, idx) =>
            idx === existingIndex
              ? { ...item, ...product, quantity: item.quantity + quantity }
              : item
          );
        }

        return [
          ...prevCart,
          {
            ...product,
            cartItemId: `${product.id}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            quantity,
          },
        ];
      });
    },
    []
  );

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prevCart) =>
      prevCart.filter((item) => item.cartItemId !== cartItemId)
    );
  }, []);

  const updateQuantity = useCallback(
    (cartItemId: string, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(cartItemId);
        return;
      }
      setCart((prevCart) =>
        prevCart.map((item) =>
          item.cartItemId === cartItemId ? { ...item, quantity } : item
        )
      );
    },
    [removeFromCart]
  );

  const clearCart = useCallback(async () => {
    setCart([]);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        localStorage.removeItem(CART_META_KEY);
        sessionStorage.removeItem("cart");
        LEGACY_STORAGE_KEYS.forEach((k) => {
          localStorage.removeItem(k);
          sessionStorage.removeItem(k);
        });
      }
      const currentUserId = user?.uid;
      if (currentUserId) {
        await deleteDoc(doc(collection(db, "user_carts"), currentUserId)).catch(() => { });
      }
    } catch (err) {
      setError("Failed to clear cart");
      console.error("Clear cart error:", err);
    }
  }, [user?.uid]);

  // Memoized calculations
  const { totalItems, subtotal, subtotalWithoutPoints, totalCartPoints } = useMemo(() => {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => {
      const { unitPrice } = getEffectiveCartItemPrice(
        item,
        cart,
        accountQualifyingPoints,
        globalCartPointsConfig
      );
      return sum + unitPrice * item.quantity;
    }, 0);
    const subtotalWithoutPoints = cart.reduce((sum, item) => {
      const { unitPrice } = getEffectiveCartItemPrice(
        item,
        cart,
        0,
        undefined,
        true
      );
      return sum + unitPrice * item.quantity;
    }, 0);
    const perItemPoints =
      Math.round(
        cart.reduce(
          (sum, item) => sum + calculateItemEarnedPoints(item.quantity, item.pointsPerUnit, item.pointsKickInQty),
          0
        ) * 100
      ) / 100;
    const cartWidePoints =
      globalCartPointsConfig?.enabled && Number(globalCartPointsConfig.pointsPerUnit) > 0
        ? calculateCartWideEarnedPoints(totalItems, globalCartPointsConfig)
        : 0;
    const totalCartPoints = Math.max(perItemPoints, cartWidePoints);
    return { totalItems, subtotal, subtotalWithoutPoints, totalCartPoints };
  }, [cart, accountQualifyingPoints, globalCartPointsConfig]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        subtotalWithoutPoints,
        totalCartPoints,
        accountQualifyingPoints,
        globalCartPointsConfig,
        isCartOpen,
        openCart,
        closeCart,
        isLoading,
        error,
        cartCreatedAt,
        cartUpdatedAt,
        buyNowItem,
        setBuyNowItem,
        clearBuyNow,
        initiateBuyNow,
        activeCheckoutItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
