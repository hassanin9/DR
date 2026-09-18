import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarCheck2,
  Ban,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  Sparkles,
  Clock,
  AlertCircle,
  Code2,
  Terminal,
  Cpu,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Layers,
  Timer,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { api } from '../../api';
import { playSuccessSound } from '../../utils/audio';

/* ─── Signature Clinical Gradient ─── */
const SIGNATURE_GRADIENT =
  'linear-gradient(135deg, rgb(3, 105, 161) 0%, rgb(2, 132, 199) 50%, rgb(14, 165, 233) 100%)';

/* ─── Duration Presets Definition ─── */
const DURATION_PRESETS = [
  {
    months: 0,
    days: 7,
    label: 'أسبوع واحد',
    subtitle: '7 أيام تجريبية',
    tier: 'weekly',
    badge: 'ترخيص أسبوعي',
  },
  {
    months: 1,
    days: 30,
    label: 'شهر واحد',
    subtitle: '30 يوماً',
    tier: 'monthly',
    badge: 'ترخيص شهري',
  },
  {
    months: 3,
    days: 90,
    label: '3 أشهر',
    subtitle: '90 يوماً',
    tier: 'quarterly',
    badge: 'ربع سنوي',
  },
  {
    months: 6,
    days: 180,
    label: '6 أشهر',
    subtitle: '180 يوماً',
    tier: 'semi-annual',
    badge: 'نصف سنوي',
  },
  {
    months: 12,
    days: 365,
    label: 'سنة كاملة',
    subtitle: '365 يوماً',
    tier: 'annual',
    badge: 'ترخيص سنوي',
  },
];

export default function DeveloperConsole() {
  const [subscription, setSubscription] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState(DURATION_PRESETS[0]);
  const [generatedLicense, setGeneratedLicense] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatingKey, setGeneratingKey] = useState(false);

  const load = async () => {
    try {
      const data = await api('/developer/subscription');
      setSubscription(data);
    } catch (error) {
      setMessage({ text: error.message || 'فشل تحميل البيانات', type: 'error' });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const action = async (path, successMsg, body) => {
    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      const response = await api(path, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setMessage({ text: successMsg, type: 'success' });
      playSuccessSound();
      await load();
      return response;
    } catch (error) {
      setMessage({ text: error.message || 'حدث خطأ أثناء تنفيذ العملية', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  /* ─── Generate License Key Handler ─── */
  const handleGenerateLicenseKey = async () => {
    setGeneratingKey(true);
    setMessage({ text: '', type: '' });
    try {
      const response = await api('/developer/subscription/code', {
        method: 'POST',
        body: JSON.stringify({
          months: selectedDuration.months,
          days: selectedDuration.days,
          tier: selectedDuration.tier,
        }),
      });

      if (response?.code) {
        setGeneratedLicense(
          response.license || {
            key: response.code,
            durationMonths: selectedDuration.months,
            durationDays: selectedDuration.days,
            tier: selectedDuration.tier,
            expiresAt: new Date(Date.now() + selectedDuration.days * 24 * 60 * 60 * 1000),
          }
        );
        setMessage({
          text: `تم توليد مفتاح ترخيص جديد بنجاح (${selectedDuration.label}).`,
          type: 'success',
        });
        playSuccessSound();
        await load();
      }
    } catch (error) {
      setMessage({ text: error.message || 'فشل توليد مفتاح الترخيص', type: 'error' });
    } finally {
      setGeneratingKey(false);
    }
  };

  const copyToClipboard = () => {
    if (!generatedLicense?.key) return;
    navigator.clipboard.writeText(generatedLicense.key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const isExpired = subscription?.expiresAt && new Date(subscription.expiresAt) < new Date();
  const isActive = subscription?.active && !isExpired;

  return (
    <div className="relative min-h-screen overflow-hidden bg-white p-4 text-slate-800 antialiased md:p-10" dir="rtl">

      {/* هالات خلفية ناعمة بتدرج سماوي وأزرق */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-32 -right-32 h-[30rem] w-[30rem] rounded-full bg-sky-100/80 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.25, 0.45, 0.25] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        className="pointer-events-none absolute -bottom-32 -left-32 h-[30rem] w-[30rem] rounded-full bg-cyan-100/70 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-8">

        {/* الترويسة الرئيسية */}
        <header className="flex flex-col gap-4 rounded-3xl border border-sky-100 bg-white/90 p-6 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-600 to-cyan-500 text-white shadow-lg shadow-sky-600/20">
              <Terminal size={28} className="stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">لوحة تحكم المطوّر</h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                  <Sparkles size={11} className="text-sky-600" />
                  DEV CONSOLE
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">إدارة الاشتراكات السحابية، أمان التراخيص وتوليد مفاتيح التفعيل للعيادة</p>
            </div>
          </div>

          <button
            onClick={load}
            disabled={loading}
            className="flex items-center justify-center gap-2 self-start rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 text-xs font-bold text-slate-700 transition-all hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 sm:self-center disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-sky-600' : ''} />
            <span>تحديث البيانات</span>
          </button>
        </header>

        {/* رسائل التنبيه والنجاح */}
        <AnimatePresence>
          {message.text && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-xs font-bold shadow-xs ${
                message.type === 'error'
                  ? 'border-rose-200 bg-rose-50/90 text-rose-600'
                  : 'border-emerald-200 bg-emerald-50/90 text-emerald-700'
              }`}
            >
              {message.type === 'error' ? <AlertCircle size={18} /> : <Check size={18} />}
              <span>{message.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* شبكة بطاقات حالة الاشتراك والعمليات السريعة */}
        <div className="grid gap-5 md:grid-cols-3">

          {/* بطاقة حالة الاشتراك */}
          <motion.div
            whileHover={{ y: -3 }}
            className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-sky-100 bg-white p-6 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">حالة الاشتراك الحالي</span>
                <span className={`flex h-2.5 w-2.5 rounded-full ${isActive ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-rose-500 shadow-[0_0_10px_#f43f5e]'}`} />
              </div>

              <div className="mt-4">
                <span className={`text-2xl font-black tracking-tight ${isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {isActive ? 'نشط ويعمل' : 'متوقف / منتهٍ'}
                </span>
                <p className="mt-1 text-[11px] text-slate-400">حالة الترخيص على الخادم السحابي</p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <Clock size={14} className="text-sky-600" />
              <span>تاريخ الانتهاء:</span>
              <span className="font-bold text-slate-800">
                {subscription?.expiresAt
                  ? new Date(subscription.expiresAt).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })
                  : '—'}
              </span>
            </div>
          </motion.div>

          {/* بطاقة تفعيل وتمديد الترخيص المباشر */}
          <motion.div
            whileHover={{ y: -3 }}
            className="flex flex-col justify-between rounded-3xl border border-emerald-100 bg-emerald-50/40 p-6 shadow-sm"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-200 bg-white text-emerald-600 shadow-xs">
                <CalendarCheck2 size={20} />
              </div>
              <h3 className="mt-4 font-bold text-slate-900">تمديد مباشر</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                تمديد الاشتراك السحابي فوراً دون الحاجة لإدخال كود ترخيص.
              </p>
            </div>

            <div className="mt-6 space-y-2">
              {/* زر التمديد الأسبوعي */}
              <button
                type="button"
                onClick={() =>
                  action(
                    '/developer/subscription/activate',
                    'تم تفعيل وتمديد الاشتراك بنجاح لمدة أسبوع واحد (7 أيام).',
                    { days: 7 }
                  )
                }
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
              >
                <Clock size={15} />
                <span>اشتراك أسبوعي (7 أيام)</span>
              </button>

              {/* أزرار الشهور والسنوات */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { months: 1, label: 'شهر واحد' },
                  { months: 3, label: '3 شهور' },
                  { months: 6, label: '6 شهور' },
                  { months: 12, label: 'سنة كاملة' },
                ].map(({ months, label }) => (
                  <button
                    key={months}
                    onClick={() =>
                      action(
                        '/developer/subscription/activate',
                        `تم تفعيل وتمديد الاشتراك بنجاح لمدة ${label}.`,
                        { months }
                      )
                    }
                    disabled={loading}
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-2 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
                  >
                    <CalendarCheck2 size={14} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* بطاقة تعطيل وإيقاف النظام */}
          <motion.div
            whileHover={{ y: -3 }}
            className="flex flex-col justify-between rounded-3xl border border-rose-100 bg-rose-50/40 p-6 shadow-sm"
          >
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-200 bg-white text-rose-600 shadow-xs">
                <Ban size={20} />
              </div>
              <h3 className="mt-4 font-bold text-slate-900">تعطيل المنظومة</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                قفل إمكانية الوصول إلى المنظومة فوراً وإيقاف الشاشات مؤقتاً.
              </p>
            </div>

            <button
              onClick={() => action('/developer/subscription/stop', 'تم إيقاف الاشتراك وقفل المنظومة.')}
              disabled={loading}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-all hover:bg-rose-700 active:scale-[0.98] disabled:opacity-50"
            >
              <Ban size={16} />
              <span>تعطيل الخدمة الآن</span>
            </button>
          </motion.div>

        </div>

        {/* ─── قسم توليد مفاتيح الترخيص المتقدم مع محدد المدة ─── */}
        <section className="overflow-hidden rounded-3xl border border-sky-100 bg-white p-6 shadow-sm md:p-8">

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-600 to-cyan-500 text-white shadow-md shadow-sky-600/20">
              <KeyRound size={20} className="stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">توليد مفتاح ترخيص العيادة (License Key Generator)</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                حدد فترة الترخيص المطلوبة ثم انقر على توليد لإنشاء مفتاح مشفر بمعايير DOCP القياسية
              </p>
            </div>
          </div>

          {/* محدد مدة الترخيص (Duration Selector UI) */}
          <div className="mt-6 space-y-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Timer size={15} className="text-sky-600" />
              <span>فترة الترخيص المحددة للمفتاح:</span>
            </label>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {DURATION_PRESETS.map((preset) => {
                const isSelected = selectedDuration.tier === preset.tier;
                return (
                  <button
                    key={preset.tier}
                    type="button"
                    onClick={() => setSelectedDuration(preset)}
                    style={isSelected ? { background: SIGNATURE_GRADIENT } : undefined}
                    className={`relative flex flex-col items-center justify-center rounded-2xl p-4 transition-all duration-200 active:scale-[0.98] ${
                      isSelected
                        ? 'text-white shadow-md shadow-sky-200 ring-2 ring-sky-500/50'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-2.5 left-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-white/30 text-white">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                    <span className="text-sm font-black">{preset.label}</span>
                    <span className={`mt-0.5 text-[11px] font-medium ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                      {preset.subtitle}
                    </span>
                    <span className={`mt-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-600'}`}>
                      {preset.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* زر توليد المفتاح */}
          <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={16} className="text-emerald-600" />
              <span>المفتاح الناتج مشفر ومحمي برمز التجزئة (Hash) لمنع التلاعب بالمدة.</span>
            </div>

            <button
              onClick={handleGenerateLicenseKey}
              disabled={generatingKey || loading}
              style={{ background: SIGNATURE_GRADIENT }}
              className="flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-xs font-bold text-white shadow-md shadow-sky-600/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
            >
              {generatingKey ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>جاري توليد المفتاح...</span>
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  <span>توليد مفتاح ({selectedDuration.label})</span>
                </>
              )}
            </button>
          </div>

          {/* صندوق عرض المفتاح المولد وتفاصيل الترخيص */}
          <AnimatePresence>
            {generatedLicense?.key && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -10 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="mt-6 overflow-hidden rounded-2xl border border-sky-200 bg-gradient-to-b from-sky-50/70 to-cyan-50/30 p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Code2 className="text-sky-700" size={20} />
                      <span className="text-xs font-bold text-sky-900">مفتاح الترخيص المعتمد:</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xl font-black tracking-widest text-sky-950 sm:text-2xl selection:bg-sky-200">
                        {generatedLicense.key}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={copyToClipboard}
                    className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-sky-200 bg-white px-5 py-3 text-xs font-bold text-sky-800 shadow-xs transition-all hover:bg-sky-600 hover:text-white active:scale-95"
                  >
                    {copied ? (
                      <>
                        <Check size={16} className="text-emerald-600" />
                        <span className="text-emerald-600 font-bold">تم نسخ المفتاح بنجاح!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={16} />
                        <span>نسخ المفتاح</span>
                      </>
                    )}
                  </button>
                </div>

                {/* شريط تفاصيل وصلاحية المفتاح */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-sky-200/60 pt-4 text-xs sm:grid-cols-3">

                  {/* مدة الترخيص */}
                  <div className="flex items-center gap-2 rounded-xl bg-white/80 p-2.5 text-slate-700 shadow-2xs">
                    <Timer size={16} className="text-sky-600 shrink-0" />
                    <div>
                      <span className="block text-[10px] text-slate-400">مدة الترخيص:</span>
                      <span className="font-bold text-slate-800">
                        {generatedLicense.durationMonths === 1 ? 'شهر واحد (30 يوماً)' :
                         generatedLicense.durationMonths === 3 ? '3 أشهر (90 يوماً)' :
                         generatedLicense.durationMonths === 6 ? '6 أشهر (180 يوماً)' :
                         'سنة كاملة (365 يوماً)'}
                      </span>
                    </div>
                  </div>

                  {/* تاريخ الصلاحية */}
                  <div className="flex items-center gap-2 rounded-xl bg-white/80 p-2.5 text-slate-700 shadow-2xs">
                    <Calendar size={16} className="text-cyan-600 shrink-0" />
                    <div>
                      <span className="block text-[10px] text-slate-400">صالح للتفعيل حتى:</span>
                      <span className="font-bold text-slate-800">
                        {generatedLicense.expiresAt
                          ? new Date(generatedLicense.expiresAt).toLocaleDateString('ar-EG', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })
                          : '—'}
                      </span>
                    </div>
                  </div>

                  {/* حالة المفتاح */}
                  <div className="flex items-center gap-2 rounded-xl bg-white/80 p-2.5 text-slate-700 shadow-2xs">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                    <div>
                      <span className="block text-[10px] text-slate-400">حالة المفتاح:</span>
                      <span className="font-bold text-emerald-700">نشط وجاهز للتسليم</span>
                    </div>
                  </div>

                </div>

              </motion.div>
            )}
          </AnimatePresence>

        </section>

        {/* تذييل المطور */}
        <footer className="flex items-center justify-center gap-1.5 pt-4 text-xs font-medium text-slate-400">
          <Cpu size={14} className="text-sky-600" />
          <span>تم التطوير بواسطة</span>
          <a
            href="https://m7mdmstfa4422.github.io/MoMustafa/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
          >
            <span>م/ محمد مصطفى</span>
            <ExternalLink size={11} />
          </a>
        </footer>

      </div>
    </div>
  );
}
