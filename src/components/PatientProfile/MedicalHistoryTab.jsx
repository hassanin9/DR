import { useState } from "react";
import { Plus, Trash2, Check, RefreshCw, ShieldAlert, Heart, Calendar } from "lucide-react";
import { api } from "../../api";
import { SIGNATURE_GRADIENT, formatArDate, toInputDate } from "./obgynHelpers";

function HistoryListSection({ title, items = [], onAdd, onRemove, isDoctor, placeholder, withSeverity = false }) {
  const [text, setText] = useState("");
  const [source, setSource] = useState("الطبيب");
  const [severity, setSeverity] = useState("");

  const handleAdd = () => {
    if (!text.trim()) return;
    onAdd({
      text: text.trim(),
      source,
      severity: withSeverity ? severity : "",
      recordedAt: new Date().toISOString(),
    });
    setText("");
    setSeverity("");
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <h4 className="text-xs font-black text-slate-800">{title}</h4>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
          {items.length}
        </span>
      </div>

      {isDoctor && (
        <div className="flex flex-wrap gap-1.5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder={placeholder}
            className="flex-1 min-w-[160px] rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
          />
          {withSeverity && (
            <input
              type="text"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              placeholder="الشدة/التفاصيل"
              className="w-28 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs outline-none focus:border-sky-500"
            />
          )}
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700"
          >
            <option value="الطبيب">المصدر: الطبيب</option>
            <option value="المريضة">المصدر: المريضة</option>
            <option value="تقرير سابق">المصدر: تقرير سابق</option>
          </select>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
          >
            <Plus size={13} />
            <span>إضافة</span>
          </button>
        </div>
      )}

      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div
            key={item._id || idx}
            className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs"
          >
            <div>
              <div className="font-bold text-slate-800">
                {item.text}
                {item.severity && (
                  <span className="mr-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                    {item.severity}
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                تاريخ التسجيل: {formatArDate(item.recordedAt)} · المصدر: {item.source || "الطبيب"}
              </div>
            </div>
            {isDoctor && (
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-[11px] text-slate-400 italic">لا توجد بيانات مسجلة.</p>
        )}
      </div>
    </div>
  );
}

export default function MedicalHistoryTab({ patient, onRefresh, isDoctor = false }) {
  const h = patient?.obgynHistory || {};
  const [historyState, setHistoryState] = useState({
    chronicDiseases: h.chronicDiseases || [],
    previousSurgeries: h.previousSurgeries || [],
    allergies: h.allergies || [],
    currentMedications: h.currentMedications || [],
    importantNotes: h.importantNotes || [],
    gynecologicalHistory: {
      notes: h.gynecologicalHistory?.notes || "",
      source: h.gynecologicalHistory?.source || "الطبيب",
    },
    menstrualHistory: {
      lastPeriodDate: toInputDate(h.menstrualHistory?.lastPeriodDate),
      cycleLengthDays: h.menstrualHistory?.cycleLengthDays || "",
      regularity: h.menstrualHistory?.regularity || "",
      notes: h.menstrualHistory?.notes || "",
      source: h.menstrualHistory?.source || "المريضة",
    },
    obstetricSummary: {
      gravida: h.obstetricSummary?.gravida ?? 0,
      para: h.obstetricSummary?.para ?? 0,
      abortions: h.obstetricSummary?.abortions ?? 0,
      living: h.obstetricSummary?.living ?? 0,
      notes: h.obstetricSummary?.notes || "",
      source: h.obstetricSummary?.source || "الطبيب",
    },
  });

  const [saving, setSaving] = useState(false);

  const saveHistory = async (nextState = historyState) => {
    setSaving(true);
    try {
      await api(`/patients/${patient._id}/obgyn-history`, {
        method: "PUT",
        body: JSON.stringify({ obgynHistory: nextState }),
      });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر حفظ التاريخ الطبي");
    } finally {
      setSaving(false);
    }
  };

  const addListItem = (key, item) => {
    const next = { ...historyState, [key]: [...historyState[key], item] };
    setHistoryState(next);
    saveHistory(next);
  };

  const removeListItem = (key, idx) => {
    const next = {
      ...historyState,
      [key]: historyState[key].filter((_, i) => i !== idx),
    };
    setHistoryState(next);
    saveHistory(next);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <HistoryListSection
          title="الحساسية (دوائية / غذائية)"
          items={historyState.allergies}
          onAdd={(item) => addListItem("allergies", item)}
          onRemove={(idx) => removeListItem("allergies", idx)}
          isDoctor={isDoctor}
          placeholder="مثال: حساسية البنسلين..."
          withSeverity
        />
        <HistoryListSection
          title="الأمراض المزمنة"
          items={historyState.chronicDiseases}
          onAdd={(item) => addListItem("chronicDiseases", item)}
          onRemove={(idx) => removeListItem("chronicDiseases", idx)}
          isDoctor={isDoctor}
          placeholder="مثال: سكري، ضغط دم، غدة درقية..."
        />
        <HistoryListSection
          title="العمليات الجراحية السابقة"
          items={historyState.previousSurgeries}
          onAdd={(item) => addListItem("previousSurgeries", item)}
          onRemove={(idx) => removeListItem("previousSurgeries", idx)}
          isDoctor={isDoctor}
          placeholder="مثال: ولادة قيصرية 2022، استئصال ورم ليفي..."
        />
        <HistoryListSection
          title="الأدوية الحالية للمريضة"
          items={historyState.currentMedications}
          onAdd={(item) => addListItem("currentMedications", item)}
          onRemove={(idx) => removeListItem("currentMedications", idx)}
          isDoctor={isDoctor}
          placeholder="مثال: الثيروكسين 50..."
        />
      </div>

      {/* Menstrual, Gynecological, and Obstetric Summary */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-black text-slate-900">
            <Heart size={16} className="text-sky-600" />
            <span>التاريخ النسائي والدورة الشهرية والأحمال السابقة</span>
          </div>
          {isDoctor && (
            <button
              type="button"
              disabled={saving}
              onClick={() => saveHistory(historyState)}
              className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-xs"
              style={{ background: SIGNATURE_GRADIENT }}
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
              <span>حفظ التغييرات</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Menstrual History */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 space-y-3">
            <div className="font-black text-slate-800 flex items-center gap-1.5">
              <Calendar size={14} className="text-sky-600" />
              <span>تاريخ الدورة الشهرية</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">آخر دورة (LMP)</label>
                <input
                  type="date"
                  disabled={!isDoctor}
                  value={historyState.menstrualHistory.lastPeriodDate}
                  onChange={(e) =>
                    setHistoryState({
                      ...historyState,
                      menstrualHistory: { ...historyState.menstrualHistory, lastPeriodDate: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">طول الدورة (يوم)</label>
                <input
                  type="number"
                  disabled={!isDoctor}
                  value={historyState.menstrualHistory.cycleLengthDays}
                  onChange={(e) =>
                    setHistoryState({
                      ...historyState,
                      menstrualHistory: { ...historyState.menstrualHistory, cycleLengthDays: e.target.value },
                    })
                  }
                  placeholder="28"
                  className="w-full rounded-xl border border-slate-200 bg-white p-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">الانتظام</label>
                <select
                  disabled={!isDoctor}
                  value={historyState.menstrualHistory.regularity}
                  onChange={(e) =>
                    setHistoryState({
                      ...historyState,
                      menstrualHistory: { ...historyState.menstrualHistory, regularity: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-2"
                >
                  <option value="">غير محدد</option>
                  <option value="منتظمة">منتظمة</option>
                  <option value="غير منتظمة">غير منتظمة</option>
                  <option value="منقطعة">منقطعة</option>
                </select>
              </div>
            </div>
            <input
              type="text"
              disabled={!isDoctor}
              value={historyState.menstrualHistory.notes}
              onChange={(e) =>
                setHistoryState({
                  ...historyState,
                  menstrualHistory: { ...historyState.menstrualHistory, notes: e.target.value },
                })
              }
              placeholder="ملاحظات الدورة الشهرية..."
              className="w-full rounded-xl border border-slate-200 bg-white p-2"
            />
          </div>

          {/* Obstetric Summary */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 space-y-3">
            <div className="font-black text-slate-800">تاريخ الحمل والولادات والإجهاض السابقة</div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Gravida</label>
                <input
                  type="number"
                  min="0"
                  disabled={!isDoctor}
                  value={historyState.obstetricSummary.gravida}
                  onChange={(e) =>
                    setHistoryState({
                      ...historyState,
                      obstetricSummary: { ...historyState.obstetricSummary, gravida: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Para</label>
                <input
                  type="number"
                  min="0"
                  disabled={!isDoctor}
                  value={historyState.obstetricSummary.para}
                  onChange={(e) =>
                    setHistoryState({
                      ...historyState,
                      obstetricSummary: { ...historyState.obstetricSummary, para: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Abortions</label>
                <input
                  type="number"
                  min="0"
                  disabled={!isDoctor}
                  value={historyState.obstetricSummary.abortions}
                  onChange={(e) =>
                    setHistoryState({
                      ...historyState,
                      obstetricSummary: { ...historyState.obstetricSummary, abortions: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-2"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Living</label>
                <input
                  type="number"
                  min="0"
                  disabled={!isDoctor}
                  value={historyState.obstetricSummary.living}
                  onChange={(e) =>
                    setHistoryState({
                      ...historyState,
                      obstetricSummary: { ...historyState.obstetricSummary, living: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white p-2"
                />
              </div>
            </div>
            <input
              type="text"
              disabled={!isDoctor}
              value={historyState.obstetricSummary.notes}
              onChange={(e) =>
                setHistoryState({
                  ...historyState,
                  obstetricSummary: { ...historyState.obstetricSummary, notes: e.target.value },
                })
              }
              placeholder="ملاحظات الولادات أو الإجهاض..."
              className="w-full rounded-xl border border-slate-200 bg-white p-2"
            />
          </div>
        </div>

        {/* Gynecological Notes */}
        <div className="space-y-1.5 text-xs">
          <label className="font-black text-slate-800 block">التاريخ المرضي النسائي</label>
          <textarea
            rows={2}
            disabled={!isDoctor}
            value={historyState.gynecologicalHistory.notes}
            onChange={(e) =>
              setHistoryState({
                ...historyState,
                gynecologicalHistory: { ...historyState.gynecologicalHistory, notes: e.target.value },
              })
            }
            placeholder="تفاصيل التاريخ المرضي النسائي..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 outline-none focus:border-sky-500 focus:bg-white"
          />
        </div>
      </div>

      <HistoryListSection
        title="ملاحظات مهمة للطبيب"
        items={historyState.importantNotes}
        onAdd={(item) => addListItem("importantNotes", item)}
        onRemove={(idx) => removeListItem("importantNotes", idx)}
        isDoctor={isDoctor}
        placeholder="ملاحظة سريرية هامة تظهر في تنبيهات الملف..."
      />
    </div>
  );
}
