import React, { createContext, useContext, useState, useCallback } from 'react';
import type { CartItem, CartItemOption, Product } from '@/types/types';

/**
 * 购物车行标识：同一商品 + 完全相同的选项才算同一行。
 * 同一道菜配不同的加料/套餐搭配必须是两行，改数量、删除都按这个 key 定位。
 * @param item 至少含商品与已选选项的购物车项
 * @returns 行标识字符串
 */
export function cartLineKey(item: Pick<CartItem, 'product' | 'selectedOptions'>): string {
  return `${item.product.id}|${JSON.stringify(item.selectedOptions)}`;
}

interface CartContextValue {
  items: CartItem[];
  /** 以 product+selectedOptions 组合加入购物车（每次调用追加1份） */
  addItem: (product: Product, selectedOptions?: CartItemOption[]) => void;
  /** 按行标识删除一整行 */
  removeItem: (lineKey: string) => void;
  /** 按行标识改数量，数量 ≤0 时删除该行 */
  updateQuantity: (lineKey: string, quantity: number) => void;
  clearCart: () => void;
  totalAmount: number;
  totalCount: number;
}

const CartContext = createContext<CartContextValue | null>(null);

/** 计算单个购物车项的单价（商品基础价 + 选项总价） */
export function cartItemUnitPrice(item: CartItem): number {
  const optExtra = item.selectedOptions.reduce(
    (s, o) => s + o.unit_price * o.quantity, 0
  );
  return item.product.price + optExtra;
}

/** 购物车合计金额（行单价 × 数量）。 */
export function cartTotalAmount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + cartItemUnitPrice(i) * i.quantity, 0);
}

/**
 * 按 addItem 的合并规则往列表里加商品：同一商品 + 完全相同的选项才合并数量。
 * 纯函数，供「立即结账」在零元单里算出一份可直接落单的清单，而不必等 state 刷新。
 * @param items 现有购物车项
 * @param product 要加入的商品
 * @param selectedOptions 已选选项
 * @param quantity 加入份数
 * @returns 新的购物车项数组
 */
export function mergeCartLines(
  items: CartItem[],
  product: Product,
  selectedOptions: CartItemOption[] = [],
  quantity = 1,
): CartItem[] {
  const key = cartLineKey({ product, selectedOptions });
  const idx = items.findIndex((i) => cartLineKey(i) === key);
  if (idx >= 0) {
    return items.map((item, i) =>
      i === idx ? { ...item, quantity: item.quantity + quantity } : item
    );
  }
  return [...items, { product, quantity, selectedOptions }];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = useCallback((product: Product, selectedOptions: CartItemOption[] = []) => {
    setItems(prev => mergeCartLines(prev, product, selectedOptions, 1));
  }, []);

  const removeItem = useCallback((lineKey: string) => {
    setItems(prev => prev.filter(i => cartLineKey(i) !== lineKey));
  }, []);

  const updateQuantity = useCallback((lineKey: string, quantity: number) => {
    if (quantity <= 0) {
      setItems(prev => prev.filter(i => cartLineKey(i) !== lineKey));
    } else {
      setItems(prev =>
        prev.map(i => cartLineKey(i) === lineKey ? { ...i, quantity } : i)
      );
    }
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalAmount = cartTotalAmount(items);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clearCart, totalAmount, totalCount }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
