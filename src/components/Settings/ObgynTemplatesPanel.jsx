import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Edit3, Star, Check, X, Stethoscope } from "lucide-react";
import { api } from "../../api";

const SIGNATURE_GRADIENT =
  "linear-gradient(135deg, #802039 0%, #b83253 50%, #d04d6d 100%)";

export default function ObgynTemplatesPanel({ showToast }) {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("diagnosis");
  const [editing, setEditing] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const emptyForm = {
    type: "diagnosis",
    nameAr: "",
    nameEn: "",
    category: "اضطرابات الدورة والتبويض",
    defaultNotes: "",
    isFavorite: false,
    templateFields: {
      chiefComplaint: "",
      symptomDuration: "",
      clinicalExamination: "",
      preliminaryDiagnosis: "",
      finalDiagnosis: "",
      treatmentPlan: "",
      instructions: "",
    },
  };
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api("/obgyn/templates");
      setTemplates(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast?.(err.message || "تعذر تحميل القوالب", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, type: filterType });
    setShowModal(true);
  };

  const openEdit = (tpl) => {
    setEditing(tpl);
    setForm({
      type: tpl.type || "diagnosis",
      nameAr: tpl.nameAr || "",
      nameEn: tpl.nameEn || "",
      category: tpl.category || "عام",
      defaultNotes: tpl.defaultNotes || "",
      isFavorite: Boolean(tpl.isFavorite),
      templateFields: {
        chiefComplaint: tpl.templateFields?.chiefComplaint || "",
        symptomDuration: tpl.templateFields?.symptomDuration || "",
        clinicalExamination: tpl.templateFields?.clinicalExamination || "",
        preliminaryDiagnosis: tpl.templateFields?.preliminaryDiagnosis || "",
        finalDiagnosis: tpl.templateFields?.finalDiagnosis || "",
        treatmentPlan: tpl.templateFields?.treatmentPlan || "",
        instructions: tpl.templateFields?.instructions || "",
      },
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api(`/obgyn/templates/${editing._id}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
        showToast?.("تم تحديث القالب بنجاح.");
      } else {
        await api("/obgyn/templates", {
          method: "POST",
          body: JSON.stringify(form),
        });
        showToast?.("تمت إضافة القالب بنجاح.");
      }
      setShowModal(false);
      await load();
    } catch (err) {
      showToast?.(err.message || "تعذر حفظ القالب", "error");
    }
  };

  const handleDelete = async (tpl) => {
    if (!window.confirm(`هل تريدين حذف "${tpl.nameAr}"؟`)) return;
    try {
      await api(`/obgyn/templates/${tpl._id}`, { method: "DELETE" });
      showToast?.("تم الحذف بنجاح.");
      await load();
    } catch (err) {
      showToast?.(err.message || "تعذر الحذف", "error");
    }
  };

  const toggleFavorite = async (tpl) => {
    try {
      await api(`/obgyn/templates/${tpl._id}`, {
        method: "PUT",
        body: JSON.stringify({ isFavorite: !tpl.isFavorite }),
      });
      await load();
    } catch (err) {
      showToast?.(err.message || "تعذر التحديث", "error");
    }
  };

  const visible = templates.filter((t) => t.type === filterType);

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-xs"
            style={{ background: SIGNATURE_GRADIENT }}
          >
            <Stethoscope size={17} />
          </span>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              إدارة مكتبة التشخيصات وقوالب الزيارات (النساء والتوليد)
            </h3>
            <p className="text-[11px] text-slate-500">
              تخصيص التشخيصات الجاهزة وقوالب الكشف التي تظهر للطبيب في ملف المريضة
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-sm"
          style={{ background: SIGNATURE_GRADIENT }}
        >
          <Plus size={14} />
          <span>إضافة {filterType === "diagnosis" ? "تشخيص" : "قالب زيارة"}</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterType("diagnosis")}
          className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
            filterType === "diagnosis"
              ? "bg-sky-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          مكتبة التشخيصات ({templates.filter((t) => t.type === "diagnosis").length})
        </button>
        <button
          type="button"
          onClick={() => setFilterType("visit_template")}
          className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
            filterType === "visit_template"
              ? "bg-sky-600 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          قوالب الزيارات ({templates.filter((t) => t.type === "visit_template").length})
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 py-6 text-center">جارٍ التحميل...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visible.map((tpl) => (
            <div
              key={tpl._id}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 flex items-start justify-between gap-2 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <b className="text-slate-900 truncate">{tpl.nameAr}</b>
                  <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {tpl.category}
                  </span>
                </div>
                {tpl.nameEn && <div className="text-[11px] text-slate-400" dir="ltr">{tpl.nameEn}</div>}
                {tpl.defaultNotes && <p className="text-slate-600 text-[11px]">{tpl.defaultNotes}</p>}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleFavorite(tpl)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-amber-500"
                  title="مفضلة"
                >
                  <Star size={14} className={tpl.isFavorite ? "fill-amber-400 text-amber-500" : ""} />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-600"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(tpl)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-3 text-xs my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-black text-slate-900">
                {editing ? "تعديل العنصر" : "إضافة تشخيص / قالب جديد"}
              </h4>
              <button type="button" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold block mb-1">الاسم بالعربية *</label>
                <input required value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
              </div>
              <div>
                <label className="font-bold block mb-1">الاسم بالإنجليزية (اختياري)</label>
                <input value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" dir="ltr" />
              </div>
              <div>
                <label className="font-bold block mb-1">التصنيف</label>
                <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 font-bold cursor-pointer pb-2">
                  <input type="checkbox" checked={form.isFavorite} onChange={(e) => setForm({ ...form, isFavorite: e.target.checked })} />
                  <span>تمييز كمفضل</span>
                </label>
              </div>
            </div>

            {form.type === "diagnosis" ? (
              <div>
                <label className="font-bold block mb-1">ملاحظات افتراضية للتشخيص</label>
                <textarea rows={2} value={form.defaultNotes} onChange={(e) => setForm({ ...form, defaultNotes: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
                <input placeholder="الشكوى الرئيسية" value={form.templateFields.chiefComplaint} onChange={(e) => setForm({ ...form, templateFields: { ...form.templateFields, chiefComplaint: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                <input placeholder="مدة الأعراض" value={form.templateFields.symptomDuration} onChange={(e) => setForm({ ...form, templateFields: { ...form.templateFields, symptomDuration: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                <input placeholder="التشخيص المبدئي" value={form.templateFields.preliminaryDiagnosis} onChange={(e) => setForm({ ...form, templateFields: { ...form.templateFields, preliminaryDiagnosis: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                <input placeholder="التشخيص النهائي" value={form.templateFields.finalDiagnosis} onChange={(e) => setForm({ ...form, templateFields: { ...form.templateFields, finalDiagnosis: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                <textarea rows={2} placeholder="الفحص السريري" value={form.templateFields.clinicalExamination} onChange={(e) => setForm({ ...form, templateFields: { ...form.templateFields, clinicalExamination: e.target.value } })} className="sm:col-span-2 rounded-xl border border-slate-200 p-2" />
                <textarea rows={2} placeholder="الخطة العلاجية" value={form.templateFields.treatmentPlan} onChange={(e) => setForm({ ...form, templateFields: { ...form.templateFields, treatmentPlan: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                <textarea rows={2} placeholder="التعليمات" value={form.templateFields.instructions} onChange={(e) => setForm({ ...form, templateFields: { ...form.templateFields, instructions: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">إلغاء</button>
              <button type="submit" className="inline-flex items-center gap-1 rounded-xl px-5 py-2 font-bold text-white" style={{ background: SIGNATURE_GRADIENT }}>
                <Check size={14} />
                <span>حفظ</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
