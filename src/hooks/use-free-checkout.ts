import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { cartTotalAmount, useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { createOrder, updateOrderStatus } from '@/services/api';
import type { CartItem, Order, PaymentMethod } from '@/types/types';

/**
 * 零元单（全场免费 / 合计 0）直接出号。
 *
 * 菜单页的结账按钮、详情页「立即结账」、结算页的提交按钮都走这里：
 * 合计 ≤ 0 时不进结算页、不进付款页，直接建单并盖上取餐号覆盖层。
 * 落在 pending_payment 是刻意的——出餐台的即时订阅只认这个状态，店里接单流程也从它开始。
 * @returns isFree 是否零元；submitting 提交中；completedOrder 完成后的订单（非空即显示覆盖层）；
 *          submitFree 直接建单；reset 收起覆盖层
 */
export function useFreeCheckout() {
  const { items, totalAmount, clearCart } = useCart();
  const { t, lang } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const isFree = totalAmount <= 0;

  /**
   * 立即建单并出号。
   * @param override 用这份清单代替购物车（「立即结账」当场加购时 state 还没刷新）
   * @param method 记进订单的支付方式；零元单没有选择，默认记现金
   * @returns 建好的订单；失败或清单为空时为 null
   */
  const submitFree = useCallback(async (override?: CartItem[], method: PaymentMethod = 'cash'): Promise<Order | null> => {
    const list = override ?? items;
    if (list.length === 0 || submitting) return null;
    setSubmitting(true);
    try {
      const order = await createOrder(list, cartTotalAmount(list), method, lang);
      await updateOrderStatus(order.id, 'pending_payment');
      clearCart();
      setCompletedOrder({ ...order, status: 'pending_payment' });
      return order;
    } catch {
      toast.error(t.payment.submitting);
      return null;
    } finally {
      setSubmitting(false);
    }
  }, [items, lang, submitting, clearCart, t]);

  const reset = useCallback(() => setCompletedOrder(null), []);

  return { isFree, submitting, completedOrder, submitFree, reset };
}
