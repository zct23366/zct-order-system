import { useCallback, useEffect, useState } from 'react';
import { BookmarkCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Order } from '@/types/types';

/** 只取订单号末4位，用于大字展示 */
function shortNum(n: string) { return n.slice(-4); }

/**
 * 订单号大字覆盖层：提交成功后盖满全屏显示取餐号，10 秒自动收起（点确认后 3 秒）。
 * 付款页与零元单结算共用这一份实现。
 */
export function OrderNumberOverlay({ order, onDone }: { order: Order; onDone: () => void }) {
  const { t } = useLanguage();
  const tp = t.payment;
  const [autoCount, setAutoCount] = useState(10);
  const [confirmed, setConfirmed] = useState(false);
  const [returnCount, setReturnCount] = useState(3);

  // 10秒自动倒计时
  useEffect(() => {
    if (confirmed) return;
    if (autoCount <= 0) { onDone(); return; }
    const id = setTimeout(() => setAutoCount(c => c - 1), 1000);
    return () => clearTimeout(id);
  }, [autoCount, confirmed, onDone]);

  // 点击确认后3秒倒计时
  useEffect(() => {
    if (!confirmed) return;
    if (returnCount <= 0) { onDone(); return; }
    const id = setTimeout(() => setReturnCount(c => c - 1), 1000);
    return () => clearTimeout(id);
  }, [confirmed, returnCount, onDone]);

  const handleConfirm = useCallback(() => setConfirmed(true), []);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 page-enter"
      style={{
        background: 'hsl(20 22% 6% / 0.97)',
        backdropFilter: 'blur(24px)',
      }}
    >
      {/* 装饰光斑 */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full opacity-20 animate-pulse-glow"
          style={{ background: 'radial-gradient(circle, rgba(217,152,59,0.25) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-8 text-center">
        {/* 图标 */}
        <div className="w-20 h-20 rounded-full flex items-center justify-center animate-pulse-glow"
          style={{ background: 'rgba(217,152,59,0.10)', border: '1px solid rgba(217,152,59,0.40)', boxShadow: '0 0 40px rgba(217,152,59,0.15)' }}>
          <BookmarkCheck className="w-10 h-10 text-primary"
            style={{ filter: 'drop-shadow(0 0 10px rgba(217,152,59,0.6))' }} />
        </div>

        {/* 标题 */}
        <div className="flex flex-col gap-2">
          <p className="text-base text-muted-foreground tracking-widest uppercase" style={{ letterSpacing: '0.14em' }}>
            {tp.orderNumTitle}
          </p>
          {/* 超大订单号末4位 */}
          <div className="relative flex flex-col items-center gap-1">
            <p
              className="font-mono font-bold text-primary leading-none tracking-widest"
              style={{
                fontSize: 'clamp(4rem, 20vw, 7rem)',
                filter: 'drop-shadow(0 0 24px rgba(217,152,59,0.60))',
                letterSpacing: '0.12em',
              }}
            >
              {shortNum(order.order_number)}
            </p>
            <p className="text-xs font-mono text-muted-foreground tracking-widest opacity-60">
              {order.order_number}
            </p>
          </div>
        </div>

        {/* 保存提示 */}
        <div className="glass-card rounded-2xl px-6 py-4 flex items-start gap-3 text-left w-full">
          <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5 opacity-70" />
          <p className="text-sm text-muted-foreground leading-relaxed">{tp.orderNumSave}</p>
        </div>

        {/* 确认按钮 / 返回倒计时 */}
        {!confirmed ? (
          <div className="flex flex-col items-center gap-4 w-full">
            <Button
              className="w-full h-14 bg-primary text-primary-foreground hover:bg-secondary text-lg font-medium rounded-2xl gap-2 btn-press"
              style={{ boxShadow: '0 4px 16px rgba(8,4,2,0.35), 0 0 20px rgba(217,152,59,0.12)' }}
              onClick={handleConfirm}
            >
              <CheckCircle2 className="w-5 h-5" />
              {tp.orderNumConfirm}
            </Button>
            <p className="text-sm text-muted-foreground">
              {autoCount} {tp.orderNumReturning}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-full border-2 border-primary/40 flex items-center justify-center animate-pulse-glow">
              <span className="text-2xl font-mono font-bold text-primary">{returnCount}</span>
            </div>
            <p className="text-base text-muted-foreground">{tp.orderNumReturning}</p>
          </div>
        )}
      </div>
    </div>
  );
}
