"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Check, AlertCircle, X } from "lucide-react";
import { cartWithoutPendingItems } from "@/lib/cart-visible";

const GUEST_TOKEN_STORAGE_KEY = "aura_guest_token";

export function getStoredGuestToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(GUEST_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveStoredGuestToken(token: string | null | undefined) {
  if (typeof window === "undefined" || !token) return;
  try {
    window.localStorage.setItem(GUEST_TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage quota errors
  }
}

export function getGuestTokenHeaders(
  extra?: Record<string, string>
): Record<string, string> {
  const token = getStoredGuestToken();
  return {
    ...(extra || {}),
    ...(token ? { "x-aura-guest-token": token } : {}),
  };
}

export interface CartItemClient {
  id: number;
  productId: number;
  slug: string;
  genderSlug: string;
  genderName?: string;
  name: string;
  sku: string;
  image: string;
  variantLabel: string;
  quantity: number;
  stockQuantity: number;
  originalPrice: number;
  unitPrice: number;
  lineTotal: number;
  hasDiscount: boolean;
  promotionName: string | null;
}

export interface CartState {
  guestToken?: string | null;
  items: CartItemClient[];
  itemCount: number;
  subtotalIqd: number;
  discountIqd: number;
  shippingIqd: number;
  totalIqd: number;
  freeShippingThresholdIqd: number;
  shippingFeeIqd: number;
  remainingForFreeShipping: number;
}

interface ToastMessage {
  id: number;
  text: string;
  type: "success" | "error";
}

interface StoreContextValue {
  genderSlug: string;
  cart: CartState;
  wishlistIds: number[];
  isCartOpen: boolean;
  isSearchOpen: boolean;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (
    productId: number,
    quantity?: number,
    variantLabel?: string,
    openDrawer?: boolean
  ) => Promise<boolean>;
  updateCartQty: (itemId: number, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  isWishlisted: (productId: number) => boolean;
  showToast: (text: string, type?: "success" | "error") => void;
}

const emptyCart: CartState = {
  items: [],
  itemCount: 0,
  subtotalIqd: 0,
  discountIqd: 0,
  shippingIqd: 0,
  totalIqd: 0,
  freeShippingThresholdIqd: 25000,
  shippingFeeIqd: 3000,
  remainingForFreeShipping: 25000,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  genderSlug,
  children,
}: {
  genderSlug: string;
  children: React.ReactNode;
}) {
  const [cart, setCart] = useState<CartState>(emptyCart);
  const pendingRemovalIds = useRef(new Set<number>());
  const [pendingRemovals, setPendingRemovals] = useState<ReadonlySet<number>>(new Set());
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const wishlistIdsRef = useRef<number[]>([]);
  const wishlistMutationQueues = useRef(new Map<number, Promise<void>>());
  const wishlistMutationVersions = useRef(new Map<number, number>());
  const [isCartOpen, setCartOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const cartRevision = useRef(0);
  const cartMutationQueue = useRef<Promise<void>>(Promise.resolve());
  const deleteGroup = useRef<{
    base: Promise<void>;
    barrier: Promise<void>;
    resolve: () => void;
    count: number;
  } | null>(null);

  const queueCartMutation = useCallback(<T,>(operation: () => Promise<T>): Promise<T> => {
    cartRevision.current += 1;
    const next = cartMutationQueue.current.then(async () => {
      try {
        return await operation();
      } finally {
        cartRevision.current += 1;
      }
    });
    cartMutationQueue.current = next.then(() => {}, () => {});
    return next;
  }, []);

  const showToast = useCallback(
    (text: string, type: "success" | "error" = "success") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, text, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const refreshCart = useCallback(async () => {
    const revision = cartRevision.current;
    try {
      const res = await fetch("/api/store/cart", {
        cache: "no-store",
        headers: getGuestTokenHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        if (revision !== cartRevision.current) return;
        if (data.guestToken) saveStoredGuestToken(data.guestToken);
        setCart(data);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch("/api/store/wishlist", {
        cache: "no-store",
        headers: getGuestTokenHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        const loadedWishlistIds = data.allIds || data.ids || [];
        wishlistIdsRef.current = loadedWishlistIds;
        setWishlistIds(loadedWishlistIds);
      }
    } catch {
      // ignore
    }
  }, []);

  // Refresh shared cross-gender cart & wishlist on mount and whenever switching gender
  useEffect(() => {
    refreshCart();
    refreshWishlist();
    setSearchOpen(false);
  }, [genderSlug, refreshCart, refreshWishlist]);

  const addToCart = useCallback(
    async (
      productId: number,
      quantity = 1,
      variantLabel = "",
      openDrawer = true
    ) => queueCartMutation(async () => {
      const totalStart = performance.now();
      try {
        const postStart = performance.now();
        let res: Response;
        try {
          res = await fetch("/api/store/cart", {
            method: "POST",
            headers: getGuestTokenHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ productId, quantity, variantLabel }),
          });
        } finally {
          console.info("CART_CLIENT_POST_MS", Math.round(performance.now() - postStart));
        }
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "تعذر إضافة المنتج إلى السلة.", "error");
          return false;
        }
        if (data.cart?.guestToken) saveStoredGuestToken(data.cart.guestToken);
        setCart(data.cart);
        showToast(data.message || "تمت الإضافة إلى السلة بنجاح.");
        if (openDrawer) setCartOpen(true);
        return true;
      } catch {
        showToast("حدث خطأ في الاتصال، يرجى المحاولة مجددًا.", "error");
        return false;
      } finally {
        console.info("CART_TOTAL_MS", Math.round(performance.now() - totalStart));
      }
    }),
    [queueCartMutation, showToast]
  );

  const updateCartQty = useCallback(
    (itemId: number, quantity: number) => {
      const nextQuantity = Math.max(1, Math.floor(quantity));
      setCart((current) => {
        const items = current.items.map((item) =>
          item.id === itemId
            ? { ...item, quantity: nextQuantity, lineTotal: item.unitPrice * nextQuantity }
            : item
        );
        const subtotalIqd = items.reduce((sum, item) => sum + item.lineTotal, 0);
        const discountIqd = items.reduce(
          (sum, item) => sum + Math.max(0, item.originalPrice - item.unitPrice) * item.quantity,
          0
        );
        const shippingIqd =
          subtotalIqd > 0 && subtotalIqd < current.freeShippingThresholdIqd
            ? current.shippingFeeIqd
            : 0;
        return {
          ...current,
          items,
          itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
          subtotalIqd,
          discountIqd,
          shippingIqd,
          totalIqd: subtotalIqd + shippingIqd,
          remainingForFreeShipping: Math.max(0, current.freeShippingThresholdIqd - subtotalIqd),
        };
      });
      return queueCartMutation(async () => {
        try {
          const res = await fetch('/api/store/cart', {
            method: 'PATCH',
            headers: getGuestTokenHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ itemId, quantity: nextQuantity }),
          });
          const data = await res.json();
          if (res.ok && data.cart) {
            if (data.cart.guestToken) saveStoredGuestToken(data.cart.guestToken);
            setCart(data.cart);
          } else {
            await refreshCart();
            showToast(data.error || 'تعذر تحديث الكمية.', 'error');
          }
        } catch {
          await refreshCart();
          showToast('تعذر تحديث الكمية، يرجى المحاولة مجددًا.', 'error');
        }
      });
    },
    [queueCartMutation, refreshCart, showToast]
  );

  const removeCartItem = useCallback(
    (itemId: number) => {
      if (pendingRemovalIds.current.has(itemId)) return Promise.resolve();
      pendingRemovalIds.current.add(itemId);
      setPendingRemovals(new Set(pendingRemovalIds.current));
      setCart((previous) => cartWithoutPendingItems(previous, new Set([itemId])));
      let group = deleteGroup.current;
      if (!group || cartMutationQueue.current !== group.barrier) {
        const base = cartMutationQueue.current;
        let resolve!: () => void;
        const barrier = new Promise<void>((done) => { resolve = done; });
        group = { base, barrier, resolve, count: 0 };
        deleteGroup.current = group;
        cartMutationQueue.current = barrier;
      }
      const currentGroup = group;
      currentGroup.count += 1;
      cartRevision.current += 1;
      return (async () => {
        await currentGroup.base;
        try {
          const res = await fetch(`/api/store/cart?itemId=${itemId}`, {
            method: "DELETE",
            headers: getGuestTokenHeaders(),
          });
          const data = await res.json();
          if (res.ok && data.deleted) {
            if (data.guestToken) saveStoredGuestToken(data.guestToken);
            // Concurrent responses can contain stale snapshots. Apply only this
            // confirmed deletion and reconcile after the whole group settles.
            setCart((previous) => cartWithoutPendingItems(previous, new Set([itemId])));
            showToast("تمت إزالة المنتج من السلة.");
          } else {
            await refreshCart();
            showToast(data.error || "تعذر إزالة المنتج.", "error");
          }
        } catch {
          await refreshCart();
          showToast("تعذر إزالة المنتج.", "error");
        } finally {
          cartRevision.current += 1;
          pendingRemovalIds.current.delete(itemId);
          setPendingRemovals(new Set(pendingRemovalIds.current));
          currentGroup.count -= 1;
          if (currentGroup.count === 0) {
 if (deleteGroup.current === currentGroup) deleteGroup.current = null;
 currentGroup.resolve();
 }
        }
      })();
    },
    [refreshCart, showToast]
  );

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const current = wishlistIdsRef.current;
      const next = current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      const shouldBeAdded = !current.includes(productId);
      wishlistIdsRef.current = next;
      setWishlistIds(next);
      const version = (wishlistMutationVersions.current.get(productId) || 0) + 1;
      wishlistMutationVersions.current.set(productId, version);
      const previous = wishlistMutationQueues.current.get(productId) || Promise.resolve();
      const mutation = previous.catch(() => {}).then(async () => {
        const res = await fetch("/api/store/wishlist", {
          method: "POST",
          headers: getGuestTokenHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ productId, action: shouldBeAdded ? "add" : "remove" }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "تعذر تحديث المفضلة.");
        if (data.guestToken) saveStoredGuestToken(data.guestToken);
        showToast(data.message);
      }).catch((error) => {
        if (wishlistMutationVersions.current.get(productId) === version) {
          const rollback = wishlistIdsRef.current.includes(productId)
            ? wishlistIdsRef.current.filter((id) => id !== productId)
            : [...wishlistIdsRef.current, productId];
          wishlistIdsRef.current = rollback;
          setWishlistIds(rollback);
        }
        showToast(error instanceof Error ? error.message : "حدث خطأ في الاتصال.", "error");
      });
      wishlistMutationQueues.current.set(productId, mutation);
      try {
        await mutation;
      } finally {
        if (wishlistMutationQueues.current.get(productId) === mutation) {
          wishlistMutationQueues.current.delete(productId);
        }
      }
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (productId: number) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  return (
    <StoreContext.Provider
      value={{
        genderSlug,
        cart: cartWithoutPendingItems(cart, pendingRemovals),
        wishlistIds,
        isCartOpen,
        isSearchOpen,
        setCartOpen,
        setSearchOpen,
        refreshCart,
        addToCart,
        updateCartQty,
        removeCartItem,
        toggleWishlist,
        isWishlisted,
        showToast,
      }}
    >
      {children}

      {/* Luxury Arabic Toasts */}
      <div
        aria-live="polite"
        className="fixed bottom-5 left-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-sm shadow-xl border backdrop-blur-md text-sm animate-aura-fade-up ${
              toast.type === "error"
                ? "bg-[#111111] text-[#F7F4EF] border-rose-500/40"
                : "bg-[#111111] text-[#F7F4EF] border-[#B79B6C]/40"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <Check className="w-4 h-4 text-[#B79B6C] shrink-0" />
            )}
            <span className="flex-1 leading-relaxed">{toast.text}</span>
            <button
              type="button"
              onClick={() =>
                setToasts((prev) => prev.filter((t) => t.id !== toast.id))
              }
              aria-label="إغلاق الإشعار"
              className="text-[#D8C8B5]/70 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
