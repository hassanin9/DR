import { useState } from "react";
import { Bell, Plus, CheckCircle2, Trash2, AlertTriangle, X, Info } from "lucide-react";
import { api } from "../../api";
import { SIGNATURE_GRADIENT, formatArDate } from "./obgynHelpers";

export default function AlertsTab({
  patientId,
  alertsData = { storedAlerts: [], dynamicAlerts: [] },
  onRefresh,
  isDoctor = false,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: "",
    message: "",
    reason: "",
    dueDate: "",
    severity: "warning",
  });
  const [actionDrafts, setActionDrafts] = useState({});

  const { storedAlerts = [], dynamicAlerts = [] } = alertsData;

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api(`/patients/${patientId}/alerts`, {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowAdd(false);
      setForm({ title: "", message: "", reason: "", dueDate: "", severity: "warning" });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر إضافة التنبيه");
    }
  };

  const handleResolve = async (alertItem, status = "resolved") => {
    try {
      await api(`/alerts/${alertItem._id}`, {
        method: "PUT",
        body: JSON.stringify({
          status,
          actionTaken: actionDrafts[alertItem._id] ?? alertItem.actionTaken ?? "",
        }),
      });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر تحديث التنبيه");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api(`/alerts/${id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر حذف التنبيه");
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-black text-slate-900">
            <Bell size={18} className="text-sky-600" />
            <span>المواعيد والتنبيهات الطبية</span>
          </div>
          {isDoctor && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-xs"
              style={{ background: SIGNATURE_GRADIENT }}
            >
              <Plus size={14} />
              <span>إضافة تنبيه / موعد متابعة</span>
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-[11px] font-semibold text-amber-900">
          <Info size={14} className="shrink-0 text-amber-600" />
          <span>
            التنبيهات المعروضة هي مؤشرات مرجعية للمساعدة في المتابعة فقط، ولا تُعد تشخيصاً طبياً مؤكداً ولا يتم اتخاذ أي إجراء علاجي تلقائياً دون تقييم الطبيب.
          </span>
        </div>
      </div>

      {/* Dynamic System Alerts */}
      {dynamicAlerts.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-black text-slate-700">تنبيهات المتابعة والتحاليل التلقائية</h4>
          {dynamicAlerts.map((a) => (
            <div
              key={a._id}
              className={`rounded-2xl border p-4 text-xs flex flex-wrap items-center justify-between gap-2 ${
                a.severity === "high"
                  ? "border-rose-200 bg-rose-50/70 text-rose-900"
                  : a.severity === "warning"
                  ? "border-amber-200 bg-amber-50/70 text-amber-900"
                  : "border-sky-200 bg-sky-50/60 text-sky-900"
              }`}
            >
              <div className="space-y-0.5">
                <div className="font-black flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  <span>{a.title}</span>
                </div>
                <p>{a.message}</p>
              </div>
              {a.dueDate && (
                <span className="rounded-xl bg-white/80 px-2.5 py-1 font-bold text-[11px]">
                  {formatArDate(a.dueDate)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Stored Alerts (Abnormal readings / Custom doctor reminders) */}
      <div className="space-y-3">
        <h4 className="text-xs font-black text-slate-700">سجل التنبيهات والإجراءات المتخذة</h4>
        {storedAlerts.map((a) => (
          <div
            key={a._id}
            className={`rounded-3xl border bg-white p-4 sm:p-5 text-xs space-y-2.5 ${
              a.status === "resolved" ? "border-emerald-200/70 opacity-80" : "border-slate-200"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm text-slate-900">{a.title}</span>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                      a.status === "resolved"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {a.status === "resolved" ? "تمت المعالجة" : "نشط"}
                  </span>
                </div>
                {a.message && <p className="text-slate-600 mt-1">{a.message}</p>}
                {a.reason && <p className="text-slate-500 mt-0.5"><b>السبب:</b> {a.reason}</p>}
                {a.dueDate && <p className="text-[11px] text-slate-400 mt-0.5">الموعد: {formatArDate(a.dueDate)}</p>}
              </div>

              {isDoctor && (
                <div className="flex items-center gap-1.5">
                  {a.status !== "resolved" && (
                    <button
                      type="button"
                      onClick={() => handleResolve(a, "resolved")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 size={13} />
                      <span>تم الإجراء</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(a._id)}
                    className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>

            {isDoctor && (
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={actionDrafts[a._id] ?? a.actionTaken ?? ""}
                  onChange={(e) => setActionDrafts({ ...actionDrafts, [a._id]: e.target.value })}
                  placeholder="سجل الإجراء الذي اتخذه الطبيب..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs outline-none focus:border-sky-400 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleResolve(a, a.status)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-50"
                >
                  حفظ الإجراء
                </button>
              </div>
            )}
          </div>
        ))}
        {storedAlerts.length === 0 && dynamicAlerts.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-400">
            لا توجد تنبيهات نشطة حالياً.
          </div>
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <form onSubmit={handleCreate} className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">إضافة تنبيه / موعد متابعة</h3>
              <button type="button" onClick={() => setShowAdd(false)}><X size={16} /></button>
            </div>
            <input required placeholder="عنوان التنبيه *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
            <input placeholder="سبب التنبيه (اختياري)" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="rounded-xl border border-slate-200 p-2.5" />
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="rounded-xl border border-slate-200 p-2.5">
                <option value="info">أولوية عادية</option>
                <option value="warning">تنبيه متوسط</option>
                <option value="high">أولوية عالية</option>
              </select>
            </div>
            <textarea rows={2} placeholder="تفاصيل إضافية..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2.5" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">إلغاء</button>
              <button type="submit" className="rounded-xl px-5 py-2 font-bold text-white" style={{ background: SIGNATURE_GRADIENT }}>حفظ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
