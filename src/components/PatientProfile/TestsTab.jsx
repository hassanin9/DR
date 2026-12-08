import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FlaskConical,
  Plus,
  CheckCircle2,
  Trash2,
  X,
  Paperclip,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { api } from "../../api";
import { SIGNATURE_GRADIENT, formatArDate, toInputDate } from "./obgynHelpers";

const COMMON_OBGYN_TESTS = [
  "صورة دم كاملة (CBC / Hb)",
  "تحليل بول كامل",
  "سكر صائم (FBS)",
  "سكر تراكمي (HbA1c)",
  "منحنى السكر (OGTT)",
  "هرمون الحمل الرقمي (Beta-hCG)",
  "هرمون الغدة الدرقية (TSH)",
  "هرمون الحليب (Prolactin)",
  "FSH / LH",
  "AMH (مخزون المبيض)",
  "فحص فيتامين د",
  "فصيلة الدم و Rh",
];

export default function TestsTab({
  patientId,
  tests = [],
  visits = [],
  pregnancies = [],
  onRefresh,
  isDoctor = false,
}) {
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    testName: "",
    category: "تحاليل عامة",
    testDate: toInputDate(new Date()),
    resultValue: "",
    unit: "",
    referenceRange: "",
    isAbnormal: false,
    reviewed: true,
    visit: "",
    pregnancy: "",
    notes: "",
    attachmentUrl: "",
    attachmentName: "",
  });

  // Group tests by name to compare previous vs latest results
  const comparisons = useMemo(() => {
    const groups = {};
    for (const t of tests) {
      const key = String(t.testName || "").trim();
      if (!key) continue;
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
    }
    return Object.entries(groups)
      .filter(([, arr]) => arr.length >= 2)
      .map(([name, arr]) => {
        const sorted = [...arr].sort((a, b) => new Date(b.testDate) - new Date(a.testDate));
        const latest = sorted[0];
        const previous = sorted[1];
        let diff = null;
        if (latest.numericValue !== undefined && previous.numericValue !== undefined) {
          diff = Number((latest.numericValue - previous.numericValue).toFixed(2));
        }
        return { name, latest, previous, diff, count: sorted.length };
      });
  }, [tests]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("الحد الأقصى لحجم الملف المرفق هو 2 ميجابايت.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        attachmentUrl: String(reader.result || ""),
        attachmentName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/patients/${patientId}/tests`, {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowModal(false);
      setForm({
        testName: "",
        category: "تحاليل عامة",
        testDate: toInputDate(new Date()),
        resultValue: "",
        unit: "",
        referenceRange: "",
        isAbnormal: false,
        reviewed: true,
        visit: "",
        pregnancy: "",
        notes: "",
        attachmentUrl: "",
        attachmentName: "",
      });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر إضافة التحليل");
    } finally {
      setSaving(false);
    }
  };

  const handleMarkReviewed = async (test) => {
    try {
      await api(`/tests/${test._id}`, {
        method: "PUT",
        body: JSON.stringify({ reviewed: !test.reviewed }),
      });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر تحديث حالة المراجعة");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("حذف نتيجة هذا التحليل؟")) return;
    try {
      await api(`/tests/${id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر حذف التحليل");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2 text-sm font-black text-slate-900">
          <FlaskConical size={18} className="text-sky-600" />
          <span>سجل التحاليل والفحوصات ({tests.length})</span>
        </div>
        {isDoctor && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-sm"
            style={{ background: SIGNATURE_GRADIENT }}
          >
            <Plus size={14} />
            <span>إضافة تحليل جديد</span>
          </button>
        )}
      </div>

      {/* Automatic Comparison Section */}
      {comparisons.length > 0 && (
        <div className="rounded-3xl border border-sky-200/80 bg-sky-50/40 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-black text-sky-900">
            <TrendingUp size={15} className="text-sky-600" />
            <span>مقارنة النتائج السابقة بالجديدة</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {comparisons.map((c) => (
              <div key={c.name} className="rounded-2xl border border-sky-200 bg-white p-3.5 text-xs space-y-1.5">
                <div className="font-black text-slate-900">{c.name} ({c.count} قراءات)</div>
                <div className="flex justify-between text-slate-600">
                  <span>السابقة ({formatArDate(c.previous.testDate)}):</span>
                  <b>{c.previous.resultValue} {c.previous.unit}</b>
                </div>
                <div className="flex justify-between text-sky-900">
                  <span>الأحدث ({formatArDate(c.latest.testDate)}):</span>
                  <b>{c.latest.resultValue} {c.latest.unit}</b>
                </div>
                {c.diff !== null && (
                  <div className="text-[11px] font-bold text-slate-500 border-t border-slate-100 pt-1">
                    الفرق: {c.diff > 0 ? `+${c.diff}` : c.diff} {c.latest.unit}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tests List */}
      <div className="space-y-3">
        {tests.map((t) => (
          <div
            key={t._id}
            className={`rounded-3xl border bg-white p-4 sm:p-5 shadow-2xs space-y-2.5 ${
              t.isAbnormal ? "border-rose-200" : "border-slate-200/80"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-black text-slate-900">{t.testName}</h4>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {t.category}
                  </span>
                  {t.isAbnormal && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      <AlertTriangle size={11} /> خارج النطاق
                    </span>
                  )}
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                      t.reviewed
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-amber-50 text-amber-700 border border-amber-200"
                    }`}
                  >
                    {t.reviewed ? "تمت المراجعة" : "بانتظار مراجعة الطبيب"}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  التاريخ: {formatArDate(t.testDate)}
                  {t.referenceRange ? ` · المجال المرجعي: ${t.referenceRange}` : ""}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-black text-sky-900">
                  {t.resultValue} {t.unit}
                </span>
                {isDoctor && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleMarkReviewed(t)}
                      title={t.reviewed ? "تمت المراجعة" : "تسجيل المراجعة"}
                      className={`rounded-xl p-1.5 transition ${
                        t.reviewed ? "text-emerald-600 bg-emerald-50" : "text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                      }`}
                    >
                      <CheckCircle2 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t._id)}
                      className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>

            {t.notes && <p className="text-xs text-slate-600">{t.notes}</p>}

            {t.attachmentUrl && (
              <div className="pt-1">
                <a
                  href={t.attachmentUrl}
                  download={t.attachmentName || "test-attachment"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-50"
                >
                  <Paperclip size={13} />
                  <span>{t.attachmentName || "عرض/تحميل المرفق"}</span>
                </a>
              </div>
            )}
          </div>
        ))}
        {tests.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-400">
            <FlaskConical className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            لا توجد تحاليل أو فحوصات مسجلة حتى الآن.
          </div>
        )}
      </div>

      {/* Modal: Add Test */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs overflow-y-auto">
            <motion.form
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleCreate}
              className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 text-xs my-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-slate-900">إضافة نتيجة تحليل أو فحص</h3>
                <button type="button" onClick={() => setShowModal(false)} className="text-slate-400"><X size={16} /></button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {COMMON_OBGYN_TESTS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setForm({ ...form, testName: name })}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                      form.testName === name
                        ? "border-sky-600 bg-sky-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">اسم التحليل *</label>
                  <input required type="text" value={form.testName} onChange={(e) => setForm({ ...form, testName: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
                </div>
                <div>
                  <label className="font-bold block mb-1">تاريخ التحليل</label>
                  <input type="date" value={form.testDate} onChange={(e) => setForm({ ...form, testDate: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
                </div>
                <div>
                  <label className="font-bold block mb-1">النتيجة *</label>
                  <input required type="text" value={form.resultValue} onChange={(e) => setForm({ ...form, resultValue: e.target.value })} placeholder="مثال: 11.4" className="w-full rounded-xl border border-slate-200 p-2.5" />
                </div>
                <div>
                  <label className="font-bold block mb-1">الوحدة</label>
                  <input type="text" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="g/dL, mIU/mL..." className="w-full rounded-xl border border-slate-200 p-2.5" />
                </div>
                <div>
                  <label className="font-bold block mb-1">المجال المرجعي</label>
                  <input type="text" value={form.referenceRange} onChange={(e) => setForm({ ...form, referenceRange: e.target.value })} placeholder="11.5 - 15.0" className="w-full rounded-xl border border-slate-200 p-2.5" />
                </div>

                <div>
                  <label className="font-bold block mb-1">ربط بزيارة (اختياري)</label>
                  <select value={form.visit} onChange={(e) => setForm({ ...form, visit: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5">
                    <option value="">بدون ربط</option>
                    {visits.map((v) => (
                      <option key={v._id} value={v._id}>{v.title} ({formatArDate(v.visitDate)})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold block mb-1">ربط بملف حمل (اختياري)</label>
                  <select value={form.pregnancy} onChange={(e) => setForm({ ...form, pregnancy: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5">
                    <option value="">بدون ربط</option>
                    {pregnancies.map((p, i) => (
                      <option key={p._id} value={p._id}>حمل #{pregnancies.length - i} ({p.status})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold block mb-1">إرفاق ملف / صورة (اختياري)</label>
                  <input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="w-full text-[11px]" />
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input type="checkbox" checked={form.isAbnormal} onChange={(e) => setForm({ ...form, isAbnormal: e.target.checked })} />
                  <span>نتيجة غير طبيعية / خارج النطاق</span>
                </label>
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input type="checkbox" checked={form.reviewed} onChange={(e) => setForm({ ...form, reviewed: e.target.checked })} />
                  <span>تمت مراجعتها بواسطة الطبيب</span>
                </label>
              </div>

              <textarea rows={2} placeholder="ملاحظات الطبيب..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">إلغاء</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 font-bold text-white" style={{ background: SIGNATURE_GRADIENT }}>
                  {saving && <RefreshCw size={13} className="animate-spin" />}
                  <span>حفظ التحليل</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
