import { useContext, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  KeyRound,
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  Loader2,
  Lock,
  ArrowLeft,
  Code2,
  MessageSquare,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { api } from '../../api';
import { SubscriptionContext } from '../../SubscriptionProvider';
import { AuthContext } from '../../AuthProvider';
import { playSuccessSound } from '../../utils/audio';

/* ─── Signature Clinical Gradient ─── */
const SIGNATURE_GRADIENT =
  'linear-gradient(135deg, rgb(3, 105, 161) 0%, rgb(2, 132, 199) 50%, rgb(14, 165, 233) 100%)';

export default function SubscriptionRenewal() {
  const navigate = useNavigate();
  const { subscription, refresh } = useContext(SubscriptionContext);
  const { admin } = useContext(AuthContext);

  // Developer Code State
  const [code, setCode] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeResult, setCodeResult] = useState(null);
  const [codeCopied, setCodeCopied] = useState(false);

  /* ─── Subscription Status Metrics ─── */
  const statusInfo = useMemo(() => {
    if (!subscription?.expiresAt) {
      return { isExpired: true, daysLeft: 0, text: 'منتهي الصلاحية', color: '#F54B5E' };
    }
    const expDate = new Date(subscription.expiresAt);
    const now = new Date();
    const diffTime = expDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const isExpired = daysLeft <= 0;

    return {
      isExpired,
      daysLeft: Math.max(0, daysLeft),
      text: isExpired ? 'منتهي الصلاحية' : `متبقي ${daysLeft} يوم`,
      formattedDate: expDate.toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      color: isExpired ? '#F54B5E' : daysLeft > 30 ? '#38C698' : '#F9CB6C',
    };
  }, [subscription]);

  /* ─── Handler: Renew via Developer Code ─── */
  const handleCodeSubmit = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;

    setCodeLoading(true);
    setCodeResult(null);

    try {
      const data = await api('/subscription/renew', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      setCodeResult(data);
      playSuccessSound();
      if (refresh) await refresh();
    } catch (error) {
      setCodeResult({
        error: error.message || 'كود التفعيل غير صالح، يرجى التأكد والمحاولة مجدداً.',
      });
    } finally {
      setCodeLoading(false);
    }
  };

  const copyNextCode = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  return (
    <div
      className="relative flex min-h-screen w-full items-center justify-center bg-slate-50/70 p-4 sm:p-6 lg:p-10 text-slate-800 antialiased selection:bg-sky-100 selection:text-sky-900"
      dir="rtl"
    >
      {/* ── Subtle Medical Ambient Glows ── */}
      <div className="pointer-events-none absolute -top-40 right-1/4 h-96 w-96 rounded-full bg-blue-400/10 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 h-96 w-96 rounded-full bg-emerald-400/10 blur-[100px]" />
      <div className="pointer-events-none absolute top-1/3 left-10 h-72 w-72 rounded-full bg-amber-300/10 blur-[90px]" />

      {/* ── Main Container Card ── */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 my-6 w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 sm:p-9 shadow-xl shadow-slate-900/5 backdrop-blur-2xl"
      >
        {/* ── Header: Brand Badge & Status ── */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-600 via-blue-600 to-indigo-700 text-white shadow-lg shadow-sky-600/25">
            <KeyRound size={26} strokeWidth={2.2} />
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span
                style={{ backgroundColor: statusInfo.color }}
                className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
              />
              <span
                style={{ backgroundColor: statusInfo.color }}
                className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white"
              />
            </span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-100/80 px-3.5 py-1 text-xs font-bold text-slate-700 shadow-2xs">
            <Sparkles size={13} className="text-[#38C698]" />
            <span>DOCPOINT · إدارة تراخيص النظام السحابي</span>
          </div>

          <h1 className="mt-2.5 text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            تجديد وتفعيل الاشتراك
          </h1>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-slate-500">
            قم بتفعيل المنظومة لضمان استمرار الحفظ السحابي، أرشفة ملفات المرضى، وتشغيل المواعيد والخدمات الطبية دون انقطاع.
          </p>

          {/* Current Status Pill Banner */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-slate-200/70 bg-slate-50/80 px-4 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-slate-700">
              <Clock size={14} className="text-slate-400" />
              <span>الموقف الحالي:</span>
            </span>
            <span
              style={{ color: statusInfo.color }}
              className="font-black tracking-wide"
            >
              {statusInfo.text}
            </span>
            {statusInfo.formattedDate && (
              <>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500">
                  تاريخ الانتهاء: <strong className="text-slate-700">{statusInfo.formattedDate}</strong>
                </span>
              </>
            )}
          </div>
        </div>

        {/* ── Activation Code Form Section ── */}
        <div className="mt-7 space-y-5">
          {/* Error Message */}
          <AnimatePresence>
            {codeResult?.error && (
              <motion.div
                initial={{ opacity: 0, y: -6, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -6, height: 0 }}
                className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs font-semibold text-rose-700 shadow-2xs"
              >
                <AlertCircle size={17} className="shrink-0 text-rose-500" />
                <span>{codeResult.error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Success State */}
          <AnimatePresence>
            {codeResult?.expiresAt && !codeResult.error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 text-right shadow-sm"
              >
                <div className="flex items-center gap-2.5 text-sm font-black text-emerald-800">
                  <CheckCircle2 size={20} className="text-emerald-600" />
                  <span>تم تجديد وتفعيل الاشتراك السحابي بنجاح!</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  صلاحية المنظومة ممتدة حتى:{' '}
                  <strong className="text-emerald-900 font-bold">
                    {new Date(codeResult.expiresAt).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </strong>
                </p>

                {codeResult.nextCode && (
                  <div className="mt-3.5 rounded-2xl border border-emerald-200 bg-white p-3 shadow-2xs">
                    <p className="text-[11px] font-semibold text-slate-500">
                      مفتاح التجديد للدورة القادمة (احفظه في مكان آمن):
                    </p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <code className="font-mono text-xs font-black tracking-widest text-emerald-950">
                        {codeResult.nextCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyNextCode(codeResult.nextCode)}
                        className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 cursor-pointer"
                      >
                        {codeCopied ? <Check size={13} /> : <Copy size={13} />}
                        <span>{codeCopied ? 'تم النسخ' : 'نسخ الكود'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 cursor-pointer"
                >
                  <span>الدخول إلى لوحة التحكم</span>
                  <ArrowLeft size={14} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Code Input Form */}
          {(!codeResult?.expiresAt || codeResult.error) && (
            <form onSubmit={handleCodeSubmit} className="space-y-4">
              <div className="space-y-1.5 text-right">
                <label className="text-xs font-bold text-slate-700" htmlFor="licenseKey">
                  مفتاح الترخيص المعتمد (License Key)
                </label>
                <div className="relative flex items-center">
                  <input
                    id="licenseKey"
                    autoFocus
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="CLINIC-2026-XXXXXX"
                    className="w-full rounded-2xl border border-slate-200/90 bg-slate-50/70 py-3.5 pr-11 pl-4 text-center font-mono text-sm font-bold tracking-widest text-slate-900 transition-all duration-200 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-100"
                  />
                  <Lock size={18} className="absolute right-3.5 text-slate-400" />
                </div>
                <p className="text-[11px] text-slate-400">
                  أدخل كود الترخيص المكون من 16 محرفاً الممنوح لك من المطوّر.
                </p>
              </div>

              {/* Submit Button */}
              <motion.button
                whileHover={{ scale: 1.015, y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="submit"
                disabled={codeLoading || !code.trim()}
                className="group relative mt-2 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-600/25 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                style={{ background: SIGNATURE_GRADIENT }}
              >
                {/* Shimmer sweep */}
                <motion.div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1 }}
                />

                {codeLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 size={18} className="animate-spin text-white" />
                    <span>جاري فحص وتفعيل الكود...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span>تفعيل وتجديد الاشتراك</span>
                    <ArrowLeft
                      size={16}
                      className="transition-transform duration-200 group-hover:-translate-x-1"
                    />
                  </div>
                )}
              </motion.button>
            </form>
          )}

          {/* Direct WhatsApp Contact Helper */}
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 text-right">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <MessageSquare size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-slate-800">
                  لم تستلم كود التفعيل بعد؟
                </h4>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  يمكنك التواصل مباشرة مع المهندس المسؤول عبر واتساب للحصول على كود التفعيل المعتمد فَوْرِيّاً.
                </p>
                <a
                  href={`https://wa.me/201003154481?text=${encodeURIComponent(
                    `السلام عليكم يا بشمهندس محمد، أرغب في الحصول على كود تجديد اشتراك منظومة DocPoint لعيادة: ${admin?.name || 'Docpoint'}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <MessageSquare size={14} />
                  <span>طلب كود التفعيل عبر واتساب</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer: Developer Attribution & Safety ── */}
        <div className="mt-8 flex flex-col items-center gap-1.5 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
          <div className="flex items-center gap-1">
            <Code2 size={13} className="text-sky-600" />
            <span>تم التطوير والإشراف الهندسي بواسطة</span>
            <a
              href="https://m7mdmstfa4422.github.io/MoMustafa/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-slate-700 transition hover:text-sky-700 hover:underline"
            >
              م/ محمد مصطفى
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  );
}