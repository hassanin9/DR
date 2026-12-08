import { useMemo, useState } from "react";
import { Pill, Search, Plus, AlertTriangle, Trash2, X, ShieldCheck } from "lucide-react";
import { api } from "../../api";
import { SIGNATURE_GRADIENT } from "./obgynHelpers";

export default function MedicationsTab({
  medications = [],
  patient,
  activePregnancy = null,
  onRefreshMedications,
  isDoctor = false,
}) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    name: "",
    scientificName: "",
    tradeName: "",
    category: "فيتامينات ومكملات الحمل",
    pregnancySafe: "غير محدد",
    lactationSafe: "غير محدد",
    instructions: "",
    warnings: "",
    doctorNotes: "",
  });

  const categories = useMemo(() => {
    const cats = new Set(medications.map((m) => m.category || "عام"));
    return ["الكل", ...Array.from(cats)];
  }, [medications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medications.filter((m) => {
      if (activeCategory !== "الكل" && m.category !== activeCategory) return false;
      if (!q) return true;
      return (
        String(m.name || "").toLowerCase().includes(q) ||
        String(m.scientificName || "").toLowerCase().includes(q) ||
        String(m.tradeName || "").toLowerCase().includes(q)
      );
    });
  }, [medications, activeCategory, search]);

  const allergies = (patient?.obgynHistory?.allergies || [])
    .map((a) => a.text)
    .filter(Boolean);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api("/obgyn/medications", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowAddModal(false);
      setForm({
        name: "",
        scientificName: "",
        tradeName: "",
        category: "فيتامينات ومكملات الحمل",
        pregnancySafe: "غير محدد",
        lactationSafe: "غير محدد",
        instructions: "",
        warnings: "",
        doctorNotes: "",
      });
      await onRefreshMedications();
    } catch (err) {
      alert(err.message || "تعذر إضافة الدواء للمكتبة");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("حذف هذا الدواء من المكتبة؟")) return;
    try {
      await api(`/obgyn/medications/${id}`, { method: "DELETE" });
      await onRefreshMedications();
    } catch (err) {
      alert(err.message || "تعذر الحذف");
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-black text-slate-900">
            <Pill size={18} className="text-sky-600" />
            <span>مكتبة الأدوية والتعليمات ({medications.length})</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم التجاري أو العلمي..."
                className="rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pr-8 pl-3 text-xs outline-none focus:border-sky-500 focus:bg-white"
              />
            </div>
            {isDoctor && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-xs"
                style={{ background: SIGNATURE_GRADIENT }}
              >
                <Plus size={14} />
                <span>إضافة دواء للمكتبة</span>
              </button>
            )}
          </div>
        </div>

        {/* Clinical Safety Context */}
        <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-1 font-bold text-sky-900">
            <ShieldCheck size={13} />
            يختار الطبيب الدواء ويراجعه ويعتمده بنفسه — القرار النهائي للطبيب
          </span>
          {activePregnancy && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1 font-bold text-amber-800">
              <AlertTriangle size={13} />
              المريضة في حالة حمل حالياً — راجع تصنيف أمان الحمل
            </span>
          )}
          {allergies.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1 font-bold text-rose-800">
              <AlertTriangle size={13} />
              حساسية مسجلة: {allergies.join("، ")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 rounded-xl px-3 py-1 text-[11px] font-bold ${
                activeCategory === cat
                  ? "bg-sky-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((m) => (
          <div
            key={m._id}
            className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs space-y-2.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-black text-slate-900">{m.name}</h4>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {m.scientificName && <span>العلمي: {m.scientificName}</span>}
                  {m.tradeName && <span className="mr-2">· التجاري: {m.tradeName}</span>}
                </div>
              </div>
              {isDoctor && (
                <button
                  type="button"
                  onClick={() => handleDelete(m._id)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-700">{m.category}</span>
              <span
                className={`rounded-lg px-2 py-0.5 ${
                  m.pregnancySafe === "آمن"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : m.pregnancySafe === "ممنوع"
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                الحمل: {m.pregnancySafe}
              </span>
              <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-sky-800">
                الرضاعة: {m.lactationSafe}
              </span>
            </div>

            {m.instructions && (
              <div className="rounded-xl bg-slate-50 p-2.5 text-slate-700">
                <b>التعليمات: </b>{m.instructions}
              </div>
            )}
            {m.warnings && (
              <div className="rounded-xl bg-rose-50/70 border border-rose-100 p-2.5 text-rose-800">
                <b>تحذيرات واحتياطات: </b>{m.warnings}
              </div>
            )}
            {m.doctorNotes && (
              <div className="text-[11px] text-slate-500">ملاحظات: {m.doctorNotes}</div>
            )}
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <form onSubmit={handleCreate} className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">إضافة دواء إلى المكتبة</h3>
              <button type="button" onClick={() => setShowAddModal(false)}><X size={16} /></button>
            </div>
            <input required placeholder="اسم الدواء *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="الاسم العلمي" value={form.scientificName} onChange={(e) => setForm({ ...form, scientificName: e.target.value })} className="rounded-xl border border-slate-200 p-2.5" />
              <input placeholder="الاسم التجاري" value={form.tradeName} onChange={(e) => setForm({ ...form, tradeName: e.target.value })} className="rounded-xl border border-slate-200 p-2.5" />
              <select value={form.pregnancySafe} onChange={(e) => setForm({ ...form, pregnancySafe: e.target.value })} className="rounded-xl border border-slate-200 p-2.5">
                <option value="غير محدد">الحمل: غير محدد</option>
                <option value="آمن">الحمل: آمن</option>
                <option value="بحذر">الحمل: بحذر</option>
                <option value="ممنوع">الحمل: ممنوع</option>
              </select>
              <select value={form.lactationSafe} onChange={(e) => setForm({ ...form, lactationSafe: e.target.value })} className="rounded-xl border border-slate-200 p-2.5">
                <option value="غير محدد">الرضاعة: غير محدد</option>
                <option value="آمن">الرضاعة: آمن</option>
                <option value="بحذر">الرضاعة: بحذر</option>
                <option value="ممنوع">الرضاعة: ممنوع</option>
              </select>
            </div>
            <input placeholder="التصنيف (مثال: فيتامينات، مضادات حيوية...)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
            <textarea rows={2} placeholder="التعليمات المسجلة..." value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
            <textarea rows={2} placeholder="التحذيرات والاحتياطات..." value={form.warnings} onChange={(e) => setForm({ ...form, warnings: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">إلغاء</button>
              <button type="submit" className="rounded-xl px-5 py-2 font-bold text-white" style={{ background: SIGNATURE_GRADIENT }}>حفظ الدواء</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
