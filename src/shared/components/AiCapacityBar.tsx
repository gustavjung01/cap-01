import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ExternalLink, Sparkles, X } from 'lucide-react';
import { getDopiAICapacity, validateAndSaveDopiKey } from '../services/serverAiChat';

type AiCapacityTransaction = {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  createdAt: string;
};

interface AiCapacityBarProps {
  showTooltip?: boolean;
  onExhausted?: () => void;
  refreshInterval?: number;
  compact?: boolean;
}

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function getStats(balance: number | null, transactions: AiCapacityTransaction[], totalOverride: number | null = null) {
  const purchaseTotal = transactions.reduce((sum, txn) => (txn.amount > 0 ? sum + txn.amount : sum), 0);
  const usageTotal = transactions.reduce((sum, txn) => (txn.amount < 0 ? sum + Math.abs(txn.amount) : sum), 0);

  const overrideTotal = Number(totalOverride);
  const hasOverrideTotal = Number.isFinite(overrideTotal) && overrideTotal > 0;
  const total = hasOverrideTotal
    ? overrideTotal
    : purchaseTotal > 0
      ? purchaseTotal
      : usageTotal > 0
        ? balance ?? usageTotal
        : Math.max(balance ?? 0, 1);
  const remainingPct = balance === null ? null : clamp((balance / Math.max(total, 1)) * 100);

  let tone: 'good' | 'warning' | 'critical' = 'good';
  if (balance === null) tone = 'good';
  else if (balance <= 0 || (remainingPct ?? 0) <= 20) tone = 'critical';
  else if ((remainingPct ?? 0) <= 60) tone = 'warning';

  const label =
    balance === null
      ? '...'
      : balance <= 0
        ? 'Hết'
        : (remainingPct ?? 100) <= 20
          ? 'Gần hết'
          : (remainingPct ?? 100) <= 60
            ? 'Sắp hết'
            : 'Còn nhiều';

  return { remainingPct, tone, label };
}

function resolvePopupState(error: string | null, balance: number | null) {
  const normalized = (error || '').toLowerCase();
  if (normalized.includes('chua co dopi key') || normalized.includes('chưa có dopi key') || normalized.includes('ban chua nhap dopi key')) {
    return {
      title: 'Chưa nhập Dopi key',
      body: 'Bạn cần nhập Dopi key để hệ thống biết ví AI của bạn.',
      hint: 'Dán key từ email hoặc tài khoản rồi bấm nạp để dùng chung ở mọi app.',
      mode: 'no-key' as const,
    };
  }

  if (normalized.includes('khong hop le') || normalized.includes('không hợp lệ')) {
    return {
      title: 'Dopi key không hợp lệ',
      body: error || 'Dopi key không hợp lệ.',
      hint: 'Kiểm tra lại key hoặc nhờ bộ phận hỗ trợ cấp lại key.',
      mode: 'invalid-key' as const,
    };
  }

  if (balance !== null && balance <= 0) {
    return {
      title: 'Dung lượng AI đã hết',
      body: error || 'Bạn cần nạp thêm để tiếp tục chat AI.',
      hint: 'Mua thêm Dopi để nạp vào ví và dùng tiếp ở mọi app.',
      mode: 'exhausted' as const,
    };
  }

  return {
    title: 'Dung lượng AI',
    body: error || 'Dung lượng AI đang sẵn sàng.',
    hint: 'Nhập Dopi key để hệ thống nhớ ví AI của bạn trên mọi thiết bị.',
    mode: 'ready' as const,
  };
}

export function AiCapacityBar({ showTooltip = true, onExhausted, refreshInterval = 30000, compact = false }: AiCapacityBarProps) {
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<AiCapacityTransaction[]>([]);
  const [capacityTotal, setCapacityTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkedWalletLabel, setLinkedWalletLabel] = useState<string | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const [redeemKey, setRedeemKey] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemMessage, setRedeemMessage] = useState<string | null>(null);
  const previousBalanceRef = useRef<number | null>(null);

  const fetchCapacity = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await getDopiAICapacity();
    if (result.ok) {
      const nextBalance = result.balance ?? 0;
      const prevBalance = previousBalanceRef.current;
      const nextTotal = Number.isFinite(Number(result.dopiKeyAmount)) && Number(result.dopiKeyAmount) > 0
        ? Number(result.dopiKeyAmount)
        : null;
      setBalance(nextBalance);
      setTransactions(result.transactions || []);
      setCapacityTotal(nextTotal);
      setLinkedWalletLabel(
        result.authType === 'dopi'
          ? 'Dopi key đang dùng'
          : result.walletId
            ? `Ví: ${String(result.walletId).replace(/^(license|email|user):/, '')}`
            : null,
      );
      if (nextBalance === 0 && prevBalance !== null && prevBalance > 0) {
        onExhausted?.();
        setShowPopup(true);
      }
      previousBalanceRef.current = nextBalance;
    } else {
      setError(result.error || 'Không thể lấy dung lượng');
      setLinkedWalletLabel(null);
      setCapacityTotal(null);
      if (result.error?.toLowerCase().includes('het dung luong')) {
        setBalance(0);
        setShowPopup(true);
      }
    }

    setLoading(false);
  }, [onExhausted]);

  const handleRedeem = useCallback(async () => {
    const key = redeemKey.trim();
    if (!key || redeemLoading) return;

    setRedeemLoading(true);
    setRedeemMessage(null);
    try {
      const result = await validateAndSaveDopiKey(key);
      if (result.ok) {
        setRedeemKey('');
        setRedeemMessage(`Đã nạp Dopi key vào ví ${result.walletId || 'hiện tại'}.`);
        await fetchCapacity();
      } else {
        setRedeemMessage(result.error || 'Không thể nạp Dopi key.');
      }
    } finally {
      setRedeemLoading(false);
    }
  }, [fetchCapacity, redeemKey, redeemLoading]);

  useEffect(() => {
    const handleOpenKeyPopup = () => setShowPopup(true);
    window.addEventListener('hhk:dopi-key-popup-open', handleOpenKeyPopup);
    return () => window.removeEventListener('hhk:dopi-key-popup-open', handleOpenKeyPopup);
  }, []);

  useEffect(() => {
    const handleRefresh = () => {
      void fetchCapacity();
    };
    window.addEventListener('hhk:dopi-capacity-refresh', handleRefresh);
    return () => window.removeEventListener('hhk:dopi-capacity-refresh', handleRefresh);
  }, [fetchCapacity]);

  useEffect(() => {
    fetchCapacity();
    const interval = setInterval(fetchCapacity, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchCapacity, refreshInterval]);

  const stats = getStats(balance, transactions, capacityTotal);
  const toneClass =
    stats.tone === 'good'
      ? 'border-emerald-200 bg-emerald-50/85 text-emerald-900'
      : stats.tone === 'warning'
        ? 'border-amber-200 bg-amber-50/90 text-amber-900'
        : 'border-rose-200 bg-rose-50/90 text-rose-900';
  const barClass =
    stats.tone === 'good'
      ? 'from-emerald-500 to-cyan-500'
      : stats.tone === 'warning'
        ? 'from-amber-500 to-orange-500'
        : 'from-rose-500 to-red-500';

  const popup = useMemo(() => resolvePopupState(error, balance), [error, balance]);
  const balanceText = useMemo(() => {
    if (loading) return '...';
    if (balance === null) return 'Dopi: chưa nạp';
    return `${Number(balance || 0).toLocaleString('vi-VN')} Dopi | ${stats.label}`;
  }, [balance, loading, stats.label]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => !loading && fetchCapacity()}
          title={showTooltip ? 'Bấm để cập nhật dung lượng' : undefined}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all hover:-translate-y-0.5 hover:shadow-sm ${toneClass} ${showTooltip ? 'cursor-pointer' : 'cursor-default'} ${compact ? 'max-w-[220px]' : 'max-w-[280px]'}`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Dopi</span>
          <span className="sm:hidden">Dopi</span>

          <span className="inline-flex h-2 w-16 overflow-hidden rounded-full bg-white/70">
            <span
              className={`h-full rounded-full bg-gradient-to-r ${barClass} transition-all duration-300`}
              style={{ width: `${stats.remainingPct ?? 0}%` }}
            />
          </span>

          <span className="min-w-[42px] text-right">{balanceText}</span>
          {loading && <span className="ml-0.5 inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />}
        </button>
        <button
          type="button"
          onClick={() => setShowPopup(true)}
          className="inline-flex items-center gap-2 rounded-full border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-50"
        >
          Nhập Dopi AI key
        </button>
      </div>

      {showPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-slate-900 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-full ${popup.mode === 'invalid-key' ? 'bg-amber-100' : popup.mode === 'no-key' ? 'bg-sky-100' : 'bg-red-100'}`}>
                  <AlertCircle className={`h-6 w-6 ${popup.mode === 'invalid-key' ? 'text-amber-600' : popup.mode === 'no-key' ? 'text-sky-600' : 'text-red-600'}`} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{popup.title}</h3>
                  <p className="text-sm text-gray-500">Bạn cần nạp thêm để tiếp tục chat</p>
                </div>
              </div>
              <button onClick={() => setShowPopup(false)} className="p-1 text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm leading-relaxed text-amber-800">
                <strong>Bạn ơi!</strong> {popup.body}
              </p>
              <p className="mt-2 text-sm text-amber-700">{popup.hint}</p>
            </div>

            <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 p-4">
              <p className="text-sm font-bold text-sky-900">Nhập Dopi key</p>
              <p className="mt-1 text-xs text-sky-700">Dán Dopi key rồi bấm nạp để dùng chung ở mọi app.</p>
              {linkedWalletLabel && (
                <p className="mt-1 text-xs font-semibold text-sky-700">
                  Ví đang liên kết: <strong>{linkedWalletLabel}</strong>
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <input
                  value={redeemKey}
                  onChange={(e) => setRedeemKey(e.target.value)}
                  placeholder="DOPI2_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="min-w-0 flex-1 rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-mono text-slate-800 outline-none focus:border-sky-400"
                />
                <button
                  onClick={handleRedeem}
                  disabled={redeemLoading || !redeemKey.trim()}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
                >
                  {redeemLoading ? 'Đang nạp...' : 'Nạp & lưu'}
                </button>
              </div>
              {redeemMessage && <p className="mt-2 text-xs font-semibold text-sky-800">{redeemMessage}</p>}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowPopup(false)} className="flex-1 rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-200">
                Để sau
              </button>
              <button
                onClick={() => window.open('https://hochungkhoi.site/', '_blank', 'noopener,noreferrer')}
                type="button"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                <span>Mua thêm</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
