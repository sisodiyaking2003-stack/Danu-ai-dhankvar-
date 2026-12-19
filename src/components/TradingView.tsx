import React, { useMemo, useState } from 'react';
import { Lock, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import type { LanguageMode, PaperTrade } from '../types/dhanno';
import { DEFAULT_VIRTUAL_CASH, formatINR } from '../utils/storage';
import { RichText } from './RichText';

interface TradingViewProps {
  trades: PaperTrade[];
  cash: number;
  language: LanguageMode;
  onAddTrade: (trade: PaperTrade, cost: number) => void;
  onUpdateTradePrice: (id: string, newPrice: number) => void;
  onCloseTrade: (id: string) => void;
  onResetAccount: () => void;
  onLogAudit: (action: string, area: string, outcome: 'completed' | 'blocked', detail?: string) => void;
}

export const TradingView: React.FC<TradingViewProps> = ({
  trades,
  cash,
  language,
  onAddTrade,
  onUpdateTradePrice,
  onCloseTrade,
  onResetAccount,
  onLogAudit,
}) => {
  const [symbol, setSymbol] = useState('RELIANCE');
  const [direction, setDirection] = useState<'BUY' | 'SELL'>('BUY');
  const [riskPct, setRiskPct] = useState(1);
  const [entryPrice, setEntryPrice] = useState(1320);
  const [stopLoss, setStopLoss] = useState(1295);
  const [targetPrice, setTargetPrice] = useState(1370);
  const [note, setNote] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [analysis, setAnalysis] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const metrics = useMemo(() => {
    const open = trades.filter((t) => t.status === 'OPEN');
    const closed = trades.filter((t) => t.status === 'CLOSED');
    const deployed = open.reduce((sum, t) => sum + t.entryPrice * t.quantity, 0);
    const openPnl = open.reduce((sum, t) => {
      const diff =
        t.direction === 'BUY' ? t.currentPrice - t.entryPrice : t.entryPrice - t.currentPrice;
      return sum + diff * t.quantity;
    }, 0);
    const realizedPnl = closed.reduce((sum, t) => sum + t.realizedPnl, 0);
    return { deployed, openPnl, realizedPnl, openCount: open.length, totalEquity: cash + deployed + openPnl };
  }, [trades, cash]);

  const calc = useMemo(() => {
    const safeRiskPct = Math.max(0.1, Math.min(10, Number(riskPct) || 1));
    const maxRiskAmount = (cash * safeRiskPct) / 100;
    const perShareRisk =
      direction === 'BUY' ? entryPrice - stopLoss : stopLoss - entryPrice;
    const perShareReward =
      direction === 'BUY' ? targetPrice - entryPrice : entryPrice - targetPrice;

    const valid = entryPrice > 0 && perShareRisk > 0 && perShareReward > 0;
    const recommendedQty = valid ? Math.max(1, Math.floor(maxRiskAmount / perShareRisk)) : 0;
    const maxAffordableQty = entryPrice > 0 ? Math.floor(cash / entryPrice) : 0;
    const finalQty = Math.min(recommendedQty, maxAffordableQty);
    const orderCost = finalQty * entryPrice;
    const rrRatio = valid ? perShareReward / perShareRisk : 0;
    const expectedLoss = finalQty * Math.max(0, perShareRisk);
    const expectedReward = finalQty * Math.max(0, perShareReward);

    return {
      valid,
      maxRiskAmount,
      perShareRisk,
      perShareReward,
      recommendedQty,
      finalQty,
      orderCost,
      rrRatio,
      expectedLoss,
      expectedReward,
    };
  }, [cash, riskPct, direction, entryPrice, stopLoss, targetPrice]);

  const handleConfirmTrade = () => {
    if (!calc.valid || calc.finalQty <= 0) return;
    const cleanSymbol = symbol.trim().toUpperCase() || 'DEMO';
    const trade: PaperTrade = {
      id: `pt-${Date.now()}`,
      symbol: cleanSymbol,
      direction,
      quantity: calc.finalQty,
      entryPrice,
      stopLoss,
      targetPrice,
      currentPrice: entryPrice,
      status: 'OPEN',
      realizedPnl: 0,
      openedAt: new Date().toISOString(),
      note: note.trim(),
    };
    onAddTrade(trade, calc.orderCost);
    onLogAudit(
      `पेपर ट्रेड खोला गया: ${direction} ${calc.finalQty} ${cleanSymbol}`,
      'Paper Trading',
      'completed',
      `Entry ₹${entryPrice} · SL ₹${stopLoss}`
    );
    setConfirmOpen(false);
    setNote('');
  };

  const handleAnalyzeRisk = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const res = await fetch('/api/trading/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol,
          capital: cash,
          riskPct,
          entry: entryPrice,
          stopLoss,
          target: targetPrice,
          direction,
          language,
          portfolioSummary: `Virtual Equity: ₹${Math.round(metrics.totalEquity)}, Open positions: ${metrics.openCount}, Realized PnL: ₹${Math.round(metrics.realizedPnl)}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'जोखिम विश्लेषण विफल।');
      setAnalysis(data.analysis);
      onLogAudit('AI पेपर ट्रेडिंग जोखिम समीक्षा', 'Paper Trading', 'completed', symbol);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'त्रुटि आई।');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
            पेपर ट्रेडिंग और जोखिम नियंत्रण
          </h1>
          <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
            केवल काल्पनिक धन से अभ्यास और गणित · लाभ की कोई गारंटी नहीं
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetAccount();
            onLogAudit(`पेपर पोर्टफोलियो रीसेट (${formatINR(DEFAULT_VIRTUAL_CASH)})`, 'Paper Trading', 'completed');
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#e2e5f0] bg-white px-3 text-xs font-medium text-[#58607a] hover:bg-[#eef0f6] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#c7cee4] whitespace-nowrap"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>वर्चुअल खाता रीसेट</span>
        </button>
      </div>

      {/* Mandatory Live Trading Safety Lock */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/70 bg-amber-50/85 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            <strong>Live Trading लॉक्ड:</strong> वास्तविक ब्रोकर API (जैसे Zerodha/Upstox) अभी कनेक्ट नहीं है। वास्तविक ऑर्डर अलग सुरक्षा गेट, 2FA और स्पष्ट अनुमति के बिना नहीं होंगे।
          </span>
        </div>
        <span className="font-semibold whitespace-nowrap">सिमुलेशन मोड सक्रिय</span>
      </div>

      {/* 4-column Summary Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">उपलब्ध वर्चुअल नकद</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#141724] dark:text-white">
            {formatINR(cash)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">कुल इक्विटी (अनुमानित)</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#141724] dark:text-white">
            {formatINR(metrics.totalEquity)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">ओपन P&L</div>
          <div
            className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
              metrics.openPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {metrics.openPnl >= 0 ? '+' : ''}
            {formatINR(metrics.openPnl)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="text-xs text-[#58607a] dark:text-[#9aa3bd]">बंद (Realized) P&L</div>
          <div
            className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
              metrics.realizedPnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {metrics.realizedPnl >= 0 ? '+' : ''}
            {formatINR(metrics.realizedPnl)}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1.15fr] items-start">
        {/* Position Sizing & Order Preview */}
        <div className="space-y-4 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
              Position Sizing और नया पेपर ट्रेड
            </h2>
            <div className="flex gap-1 rounded-lg bg-[#eef0f6] p-0.5 dark:bg-[#192034]">
              <button
                type="button"
                onClick={() => setDirection('BUY')}
                className={`rounded px-3 py-1 text-xs font-medium ${
                  direction === 'BUY'
                    ? 'bg-emerald-600 text-white'
                    : 'text-[#58607a] dark:text-[#9aa3bd]'
                }`}
              >
                BUY
              </button>
              <button
                type="button"
                onClick={() => setDirection('SELL')}
                className={`rounded px-3 py-1 text-xs font-medium ${
                  direction === 'SELL'
                    ? 'bg-red-600 text-white'
                    : 'text-[#58607a] dark:text-[#9aa3bd]'
                }`}
              >
                SELL
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#58607a] dark:text-[#9aa3bd]">सिंबल (उदाहरण)</label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 font-mono text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#58607a] dark:text-[#9aa3bd]">जोखिम सीमा (%)</label>
              <input
                type="number"
                step="0.25"
                min="0.1"
                max="10"
                value={riskPct}
                onChange={(e) => setRiskPct(Number(e.target.value))}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 font-mono text-sm tabular-nums text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#58607a] dark:text-[#9aa3bd]">एंट्री भाव (₹)</label>
              <input
                type="number"
                step="0.5"
                value={entryPrice}
                onChange={(e) => setEntryPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 font-mono text-sm tabular-nums text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#58607a] dark:text-[#9aa3bd]">Stop-Loss (₹)</label>
              <input
                type="number"
                step="0.5"
                value={stopLoss}
                onChange={(e) => setStopLoss(Number(e.target.value))}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 font-mono text-sm tabular-nums text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs text-[#58607a] dark:text-[#9aa3bd]">लक्ष्य / Target (₹)</label>
              <input
                type="number"
                step="0.5"
                value={targetPrice}
                onChange={(e) => setTargetPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 font-mono text-sm tabular-nums text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              />
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ट्रेड का कारण / नियम नोट (वैकल्पिक)"
            className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-xs text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
          />

          {/* Computed Math Summary */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-[#f6f7fb] p-3.5 text-xs dark:bg-[#0d111d]">
            <div className="flex justify-between">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">अनुशंसित मात्रा</span>
              <span className="font-mono font-semibold tabular-nums">{calc.finalQty} शेयर</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">Risk : Reward</span>
              <span className="font-mono font-semibold tabular-nums">
                1 : {calc.rrRatio.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">अधिकतम नुकसान</span>
              <span className="font-mono font-semibold tabular-nums text-red-600 dark:text-red-400">
                {formatINR(calc.expectedLoss)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">संभावित लाभ</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatINR(calc.expectedReward)}
              </span>
            </div>
          </div>

          {!calc.valid && (
            <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                {direction === 'BUY'
                  ? 'BUY के लिए Stop-Loss < Entry < Target होना चाहिए।'
                  : 'SELL के लिए Target < Entry < Stop-Loss होना चाहिए।'}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!calc.valid || calc.finalQty <= 0}
              onClick={() => setConfirmOpen(true)}
              className="flex-1 min-h-[42px] rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] disabled:opacity-45 dark:bg-[#7c6bf2] whitespace-nowrap"
            >
              पेपर ट्रेड प्रीव्यू
            </button>
            <button
              type="button"
              disabled={!calc.valid || analyzing}
              onClick={handleAnalyzeRisk}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#e2e5f0] px-4 text-sm font-medium hover:bg-[#eef0f6] disabled:opacity-45 dark:border-[#232c45] dark:hover:bg-[#192034] whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              <span>{analyzing ? 'जाँच...' : 'AI जोखिम जाँच'}</span>
            </button>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          {analysis && (
            <div className="max-h-56 overflow-y-auto rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] p-3.5 text-sm dark:border-[#232c45] dark:bg-[#0d111d]">
              <RichText text={analysis} />
            </div>
          )}
        </div>

        {/* Portfolio Table */}
        <div className="rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <h2 className="mb-3 font-display text-base font-semibold text-[#141724] dark:text-white">
            वर्चुअल पोजीशन और इतिहास ({trades.length})
          </h2>

          {trades.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#58607a] dark:text-[#9aa3bd]">
              अभी कोई पेपर ट्रेड नहीं है। बाईं ओर से पहला काल्पनिक ट्रेड जोड़ें।
            </p>
          ) : (
            <div className="space-y-3">
              {trades.map((t) => {
                const pnl =
                  t.status === 'CLOSED'
                    ? t.realizedPnl
                    : (t.direction === 'BUY'
                        ? t.currentPrice - t.entryPrice
                        : t.entryPrice - t.currentPrice) * t.quantity;
                const hitSl =
                  t.status === 'OPEN' &&
                  ((t.direction === 'BUY' && t.currentPrice <= t.stopLoss) ||
                    (t.direction === 'SELL' && t.currentPrice >= t.stopLoss));
                const hitTarget =
                  t.status === 'OPEN' &&
                  ((t.direction === 'BUY' && t.currentPrice >= t.targetPrice) ||
                    (t.direction === 'SELL' && t.currentPrice <= t.targetPrice));

                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#e2e5f0] p-3.5 dark:border-[#232c45]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-sm font-semibold text-[#141724] dark:text-white">
                          {t.symbol}
                        </span>
                        <span className="ml-2 text-xs text-[#58607a] dark:text-[#9aa3bd]">
                          {t.direction} · {t.quantity} शेयर · {t.status === 'OPEN' ? 'ओपन' : 'बंद'}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          pnl >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {pnl >= 0 ? '+' : ''}
                        {formatINR(pnl)}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums text-[#58607a] dark:text-[#9aa3bd]">
                      <span>Entry: ₹{t.entryPrice}</span>
                      <span>CMP: ₹{t.currentPrice}</span>
                      <span>SL: ₹{t.stopLoss}</span>
                      <span>Target: ₹{t.targetPrice}</span>
                    </div>

                    {hitSl && (
                      <div className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                        Stop-Loss स्तर छू गया — अनुशासन के अनुसार बंद करने पर विचार करें।
                      </div>
                    )}
                    {hitTarget && (
                      <div className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        लक्ष्य स्तर छू गया!
                      </div>
                    )}

                    {t.status === 'OPEN' && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#e2e5f0] pt-2.5 dark:border-[#232c45]">
                        <span className="text-[11px] text-[#58607a] dark:text-[#9aa3bd]">
                          भाव बदलें (अभ्यास):
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTradePrice(t.id, Math.round(t.currentPrice * 0.99 * 100) / 100)
                          }
                          className="rounded border border-[#e2e5f0] px-2 py-0.5 font-mono text-[11px] hover:bg-[#eef0f6] dark:border-[#232c45] dark:hover:bg-[#192034]"
                        >
                          -1%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTradePrice(t.id, Math.round(t.currentPrice * 1.01 * 100) / 100)
                          }
                          className="rounded border border-[#e2e5f0] px-2 py-0.5 font-mono text-[11px] hover:bg-[#eef0f6] dark:border-[#232c45] dark:hover:bg-[#192034]"
                        >
                          +1%
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onCloseTrade(t.id);
                            onLogAudit(`पेपर ट्रेड बंद किया: ${t.symbol}`, 'Paper Trading', 'completed');
                          }}
                          className="ml-auto rounded-lg border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-950/40"
                        >
                          पोजीशन बंद करें
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Preview Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#e2e5f0] bg-white p-6 shadow-xl dark:border-[#232c45] dark:bg-[#121726]">
            <h3 className="font-display text-lg font-semibold text-[#141724] dark:text-white">
              पेपर ट्रेड पुष्टि (सिमुलेशन)
            </h3>
            <p className="mt-1.5 text-xs text-[#58607a] dark:text-[#9aa3bd]">
              कोई वास्तविक धन नहीं लगेगा। यह केवल आपके स्थानीय अभ्यास पोर्टफोलियो में दर्ज होगा।
            </p>
            <div className="mt-4 space-y-1.5 rounded-xl bg-[#f6f7fb] p-3.5 font-mono text-xs tabular-nums dark:bg-[#0d111d]">
              <div>सिंबल: {symbol.trim().toUpperCase()} ({direction})</div>
              <div>मात्रा: {calc.finalQty} शेयर</div>
              <div>एंट्री: ₹{entryPrice} · कुल लागत: {formatINR(calc.orderCost)}</div>
              <div>Stop-Loss: ₹{stopLoss} · अधिकतम नुकसान: {formatINR(calc.expectedLoss)}</div>
              <div>Target: ₹{targetPrice} · R:R = 1:{calc.rrRatio.toFixed(2)}</div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="min-h-[40px] rounded-xl border border-[#e2e5f0] px-4 text-sm font-medium hover:bg-[#eef0f6] dark:border-[#232c45] dark:hover:bg-[#192034]"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={handleConfirmTrade}
                className="min-h-[40px] rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] dark:bg-[#7c6bf2]"
              >
                पुष्टि करें
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
