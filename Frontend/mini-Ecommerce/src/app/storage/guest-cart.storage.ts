export const GUEST_CART_KEY = 'guest_cart';
export const AUTH_TOKEN_KEY = 'auth_token';
export const AUTH_USER_KEY = 'auth_user';

export interface GuestCartItem {
  productId: string;
  quantity: number;
}

export type GuestCart = GuestCartItem[];

export function getGuestCart(): GuestCart {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is GuestCartItem =>
        item && typeof item.productId === 'string' && typeof item.quantity === 'number' && item.quantity >= 1,
    );
  } catch {
    return [];
  }
}

/**
 * Persists the guest cart to LocalStorage.
 */
export function saveGuestCart(cart: GuestCart): void {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
  } catch {
    // LocalStorage may be unavailable or quota-exceeded; fail silently.
  }
}

/**
 * Adds a product to the guest cart, combining quantities when the product already exists.
 */
export function addToGuestCart(cart: GuestCart, productId: string, quantity: number): GuestCart {
  const existing = cart.find((item) => item.productId === productId);
  const updated = existing
    ? cart.map((item) =>
        item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item,
      )
    : [...cart, { productId, quantity }];
  saveGuestCart(updated);
  return updated;
}

/**
 * Updates the quantity of a product in the guest cart.
 * Removes the item when quantity is less than 1.
 */
export function updateGuestCartQuantity(
  cart: GuestCart,
  productId: string,
  quantity: number,
): GuestCart {
  if (quantity < 1) {
    return removeFromGuestCart(cart, productId);
  }
  const updated = cart.map((item) =>
    item.productId === productId ? { ...item, quantity } : item,
  );
  saveGuestCart(updated);
  return updated;
}

/**
 * Removes a product from the guest cart.
 */
export function removeFromGuestCart(cart: GuestCart, productId: string): GuestCart {
  const updated = cart.filter((item) => item.productId !== productId);
  saveGuestCart(updated);
  return updated;
}

/**
 * Clears the guest cart from LocalStorage.
 */
export function clearGuestCart(): void {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    // LocalStorage may be unavailable; fail silently.
  }
}

/**
 * Returns the total number of items in the guest cart.
 */
export function getGuestCartItemCount(cart: GuestCart): number {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}
