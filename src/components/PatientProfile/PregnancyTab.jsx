import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Baby,
  Plus,
  Calendar,
  Activity,
  HeartPulse,
  CheckCircle2,
  Edit3,
  Trash2,
  X,
  RefreshCw,
  Check,
  TrendingUp,
  Clock,
  FileText,
} from "lucide-react";
import { api } from "../../api";
import {
  SIGNATURE_GRADIENT,
  QUICK_SYMPTOMS,
  computeEddFromLmp,
  computePregnancyMetrics,
  formatArDate,
  toInputDate,
} from "./obgynHelpers";

function SimpleLineChart({ title, data = [], unit = "", color = "#b83253" }) {
  if (data.length < 2) return null;
  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;
  const width = 320;
  const height = 110;
  const padX = 24;
  const padY = 18;

  const points = data.map((d, i) => {
    const x = padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - ((d.value - minVal) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-black text-slate-800">{title}</span>
        <span className="text-[11px] font-bold text-sky-700">
          آخر قراءة: {data[data.length - 1].value} {unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28 overflow-visible">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="4" fill="#fff" stroke={color} strokeWidth="2.5" />
            <text
              x={p.x}
              y={p.y - 8}
              textAnchor="middle"
              className="fill-slate-700 text-[9px] font-bold"
            >
              {p.value}
            </text>
            <text
              x={p.x}
              y={height - 2}
              textAnchor="middle"
              className="fill-slate-400 text-[8px]"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function PregnancyTab({
  patientId,
  pregnancies = [],
  onRefresh,
  isDoctor = false,
}) {
  const [selectedId, setSelectedId] = useState(() => pregnancies[0]?._id || null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [editingVisit, setEditingVisit] = useState(null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [subView, setSubView] = useState("visits"); // 'visits' | 'charts'
  const [saving, setSaving] = useState(false);

  const selectedPregnancy = useMemo(() => {
    if (!pregnancies.length) return null;
    return pregnancies.find((p) => p._id === selectedId) || pregnancies[0];
  }, [pregnancies, selectedId]);

  const metrics = useMemo(
    () => computePregnancyMetrics(selectedPregnancy),
    [selectedPregnancy],
  );

  // New pregnancy form state
  const [newPregForm, setNewPregForm] = useState({
    lmpDate: "",
    eddDate: "",
    eddSource: "LMP",
    gravida: 1,
    para: 0,
    abortions: 0,
    pregnancyType: "مفرد",
    riskLevel: "منخفضة",
    riskNotes: "",
    notes: "",
    nextFollowUpDate: "",
  });

  // Pregnancy follow-up visit form state
  const emptyVisitForm = {
    visitDate: toInputDate(new Date()),
    gestationalAgeWeeks: metrics?.weeks ?? "",
    gestationalAgeDays: metrics?.days ?? "",
    chiefComplaint: "",
    symptoms: [],
    vitals: { weightKg: "", systolicBp: "", diastolicBp: "", temperatureC: "", pulseBpm: "", edema: "" },
    fetal: { fhrBpm: "", movement: "", fundalHeightCm: "", presentation: "", fetalCount: 1 },
    ultrasound: { date: "", gaByUs: "", measurements: "", estimatedFetalWeightGrams: "", placentaState: "", amnioticFluid: "", notes: "" },
    labTests: [],
    diagnosis: "",
    treatment: "",
    instructions: "",
    nextFollowUpDate: "",
    doctorNotes: "",
  };
  const [visitForm, setVisitForm] = useState(emptyVisitForm);

  // End pregnancy form state
  const [endForm, setEndForm] = useState({
    status: "تمت الولادة",
    endDate: toInputDate(new Date()),
    outcomeType: "ولادة طبيعية",
    deliveryType: "طبيعية",
    babyWeight: "",
    babyGender: "",
    complications: "",
    notes: "",
  });

  const handleCreatePregnancy = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await api(`/patients/${patientId}/pregnancies`, {
        method: "POST",
        body: JSON.stringify(newPregForm),
      });
      setShowNewModal(false);
      setSelectedId(created._id);
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر إنشاء ملف الحمل");
    } finally {
      setSaving(false);
    }
  };

  const openNewVisitModal = () => {
    setEditingVisit(null);
    setVisitForm({
      ...emptyVisitForm,
      visitDate: toInputDate(new Date()),
      gestationalAgeWeeks: metrics?.weeks ?? "",
      gestationalAgeDays: metrics?.days ?? "",
    });
    setShowVisitModal(true);
  };

  const openEditVisitModal = (v) => {
    setEditingVisit(v);
    setVisitForm({
      visitDate: toInputDate(v.visitDate) || toInputDate(new Date()),
      gestationalAgeWeeks: v.gestationalAgeWeeks ?? "",
      gestationalAgeDays: v.gestationalAgeDays ?? "",
      chiefComplaint: v.chiefComplaint || "",
      symptoms: Array.isArray(v.symptoms) ? v.symptoms : [],
      vitals: {
        weightKg: v.vitals?.weightKg ?? "",
        systolicBp: v.vitals?.systolicBp ?? "",
        diastolicBp: v.vitals?.diastolicBp ?? "",
        temperatureC: v.vitals?.temperatureC ?? "",
        pulseBpm: v.vitals?.pulseBpm ?? "",
        edema: v.vitals?.edema || "",
      },
      fetal: {
        fhrBpm: v.fetal?.fhrBpm ?? "",
        movement: v.fetal?.movement || "",
        fundalHeightCm: v.fetal?.fundalHeightCm ?? "",
        presentation: v.fetal?.presentation || "",
        fetalCount: v.fetal?.fetalCount ?? 1,
      },
      ultrasound: {
        date: toInputDate(v.ultrasound?.date),
        gaByUs: v.ultrasound?.gaByUs || "",
        measurements: v.ultrasound?.measurements || "",
        estimatedFetalWeightGrams: v.ultrasound?.estimatedFetalWeightGrams ?? "",
        placentaState: v.ultrasound?.placentaState || "",
        amnioticFluid: v.ultrasound?.amnioticFluid || "",
        notes: v.ultrasound?.notes || "",
      },
      labTests: Array.isArray(v.labTests) ? v.labTests : [],
      diagnosis: v.diagnosis || "",
      treatment: v.treatment || "",
      instructions: v.instructions || "",
      nextFollowUpDate: toInputDate(v.nextFollowUpDate),
      doctorNotes: v.doctorNotes || "",
    });
    setShowVisitModal(true);
  };

  const cleanNumericObj = (obj) => {
    const out = {};
    for (const [k, val] of Object.entries(obj || {})) {
      if (val !== "" && val !== null && val !== undefined) {
        out[k] = val;
      }
    }
    return out;
  };

  const handleSaveVisit = async (e) => {
    e.preventDefault();
    if (!selectedPregnancy) return;
    setSaving(true);
    try {
      const payload = {
        ...visitForm,
        vitals: cleanNumericObj(visitForm.vitals),
        fetal: cleanNumericObj(visitForm.fetal),
        ultrasound: cleanNumericObj(visitForm.ultrasound),
        labTests: visitForm.labTests.filter((t) => String(t.name || "").trim()),
        nextFollowUpDate: visitForm.nextFollowUpDate || undefined,
      };
      if (editingVisit) {
        await api(`/pregnancy-visits/${editingVisit._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await api(`/pregnancies/${selectedPregnancy._id}/visits`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setShowVisitModal(false);
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر حفظ زيارة متابعة الحمل");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVisit = async (visitId) => {
    if (!window.confirm("هل تريدين حذف زيارة متابعة الحمل هذه؟")) return;
    try {
      await api(`/pregnancy-visits/${visitId}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر حذف الزيارة");
    }
  };

  const handleEndPregnancy = async (e) => {
    e.preventDefault();
    if (!selectedPregnancy) return;
    setSaving(true);
    try {
      await api(`/pregnancies/${selectedPregnancy._id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: endForm.status,
          outcome: {
            endDate: endForm.endDate,
            outcomeType: endForm.outcomeType,
            deliveryType: endForm.deliveryType,
            babyWeight: endForm.babyWeight,
            babyGender: endForm.babyGender,
            complications: endForm.complications,
            notes: endForm.notes,
          },
        }),
      });
      setShowEndModal(false);
      await onRefresh();
    } catch (err) {
      alert(err.message || "تعذر تحديث حالة الحمل");
    } finally {
      setSaving(false);
    }
  };

  const pregVisits = selectedPregnancy?.visits || [];
  const chronologicalVisits = useMemo(
    () => [...pregVisits].sort((a, b) => new Date(a.visitDate) - new Date(b.visitDate)),
    [pregVisits],
  );

  const weightChartData = useMemo(
    () =>
      chronologicalVisits
        .filter((v) => v.vitals?.weightKg)
        .map((v) => ({
          label: `${v.gestationalAgeWeeks ?? "?"}w`,
          value: Number(v.vitals.weightKg),
        })),
    [chronologicalVisits],
  );

  const bpChartData = useMemo(
    () =>
      chronologicalVisits
        .filter((v) => v.vitals?.systolicBp)
        .map((v) => ({
          label: `${v.gestationalAgeWeeks ?? "?"}w`,
          value: Number(v.vitals.systolicBp),
        })),
    [chronologicalVisits],
  );

  const fhrChartData = useMemo(
    () =>
      chronologicalVisits
        .filter((v) => v.fetal?.fhrBpm)
        .map((v) => ({
          label: `${v.gestationalAgeWeeks ?? "?"}w`,
          value: Number(v.fetal.fhrBpm),
        })),
    [chronologicalVisits],
  );

  return (
    <div className="space-y-6">
      {/* Top Bar: Pregnancy Switcher + Start New Pregnancy */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {pregnancies.map((p, idx) => {
            const active = selectedPregnancy?._id === p._id;
            return (
              <button
                key={p._id}
                type="button"
                onClick={() => setSelectedId(p._id)}
                className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-sky-600 text-white shadow-sm"
                    : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Baby size={14} />
                <span>
                  حمل #{pregnancies.length - idx} ({p.status})
                </span>
              </button>
            );
          })}
          {pregnancies.length === 0 && (
            <span className="text-xs font-semibold text-slate-500">
              لا توجد ملفات حمل مسجلة لهذه المريضة بعد.
            </span>
          )}
        </div>

        {isDoctor && (
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95"
            style={{ background: SIGNATURE_GRADIENT }}
          >
            <Plus size={15} />
            <span>بدء متابعة حمل جديد</span>
          </button>
        )}
      </div>

      {/* Selected Pregnancy Dashboard */}
      {selectedPregnancy && metrics && (
        <>
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-xs"
                  style={{ background: SIGNATURE_GRADIENT }}
                >
                  <Baby size={20} />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-slate-900">
                      لوحة متابعة الحمل — {selectedPregnancy.pregnancyType}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        selectedPregnancy.status === "حمل مستمر"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {selectedPregnancy.status}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        selectedPregnancy.riskLevel === "عالية"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : selectedPregnancy.riskLevel === "متوسطة"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-sky-50 text-sky-700 border border-sky-200"
                      }`}
                    >
                      خطورة {selectedPregnancy.riskLevel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    G{selectedPregnancy.gravida} P{selectedPregnancy.para} A{selectedPregnancy.abortions} · مصدر التاريخ: {selectedPregnancy.eddSource}
                  </p>
                </div>
              </div>

              {isDoctor && selectedPregnancy.status === "حمل مستمر" && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openNewVisitModal}
                    className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    <Plus size={14} />
                    <span>تسجيل زيارة متابعة حمل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEndModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                  >
                    <CheckCircle2 size={14} />
                    <span>إنهاء الحمل</span>
                  </button>
                </div>
              )}
            </div>

            {/* Key Pregnancy KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3">
                <span className="text-[11px] font-bold text-sky-700 block">عمر الحمل الحالي</span>
                <b className="text-base font-black text-sky-900 mt-1 block">
                  {metrics.weeks} أسبوع + {metrics.days} يوم
                </b>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] font-bold text-slate-500 block">شهر الحمل</span>
                <b className="text-base font-black text-slate-900 mt-1 block">الشهر {metrics.month}</b>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] font-bold text-slate-500 block">موعد الولادة المتوقع</span>
                <b className="text-xs font-black text-slate-900 mt-1 block">{metrics.eddFormatted}</b>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] font-bold text-slate-500 block">الأيام المتبقية</span>
                <b className="text-base font-black text-slate-900 mt-1 block">
                  {metrics.daysRemaining !== null
                    ? metrics.daysRemaining > 0
                      ? `${metrics.daysRemaining} يوم`
                      : "مكتمل"
                    : "—"}
                </b>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] font-bold text-slate-500 block">زيارات المتابعة</span>
                <b className="text-base font-black text-slate-900 mt-1 block">{pregVisits.length}</b>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="text-[11px] font-bold text-slate-500 block">المتابعة القادمة</span>
                <b className="text-xs font-black text-slate-900 mt-1 block">
                  {selectedPregnancy.nextFollowUpDate
                    ? formatArDate(selectedPregnancy.nextFollowUpDate)
                    : "غير محدد"}
                </b>
              </div>
            </div>

            {/* Trimester Timeline */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                <span>مراحل الحمل (Timeline)</span>
                <span className="text-sky-700">{metrics.trimesterLabel}</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${metrics.progressPercent}%`, background: SIGNATURE_GRADIENT }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                <div className={`rounded-xl py-1.5 ${metrics.trimester === 1 ? "bg-sky-600 text-white" : "bg-slate-50 text-slate-500"}`}>
                  الثلث الأول (1–13 أسبوع)
                </div>
                <div className={`rounded-xl py-1.5 ${metrics.trimester === 2 ? "bg-sky-600 text-white" : "bg-slate-50 text-slate-500"}`}>
                  الثلث الثاني (14–27 أسبوع)
                </div>
                <div className={`rounded-xl py-1.5 ${metrics.trimester === 3 ? "bg-sky-600 text-white" : "bg-slate-50 text-slate-500"}`}>
                  الثلث الثالث (28–40+ أسبوع)
                </div>
              </div>
            </div>

            {/* Outcome summary if ended */}
            {selectedPregnancy.status !== "حمل مستمر" && selectedPregnancy.outcome && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1">
                <div className="font-black text-slate-800">تفاصيل إنهاء الحمل:</div>
                <div className="text-slate-600">
                  التاريخ: {formatArDate(selectedPregnancy.outcome.endDate)} · النتيجة:{" "}
                  {selectedPregnancy.outcome.outcomeType || selectedPregnancy.status}
                  {selectedPregnancy.outcome.babyWeight ? ` · وزن المولود: ${selectedPregnancy.outcome.babyWeight}` : ""}
                </div>
                {selectedPregnancy.outcome.notes && (
                  <p className="text-slate-600">ملاحظات: {selectedPregnancy.outcome.notes}</p>
                )}
              </div>
            )}
          </div>

          {/* Sub-view Switcher: Visits Timeline vs Charts/Measurements */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSubView("visits")}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition ${
                subView === "visits"
                  ? "bg-sky-600 text-white shadow-2xs"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              <Clock size={14} />
              <span>سجل زيارات الحمل ({pregVisits.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView("charts")}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition ${
                subView === "charts"
                  ? "bg-sky-600 text-white shadow-2xs"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              <TrendingUp size={14} />
              <span>القياسات والرسوم البيانية</span>
            </button>
          </div>

          {subView === "visits" ? (
            <div className="space-y-4">
              {pregVisits.map((v) => (
                <div
                  key={v._id}
                  className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-1 text-xs font-black text-sky-900">
                        {v.gestationalAgeWeeks !== undefined
                          ? `${v.gestationalAgeWeeks} أسبوع + ${v.gestationalAgeDays || 0} يوم`
                          : "متابعة حمل"}
                      </span>
                      <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                        <Calendar size={13} className="text-sky-600" />
                        {formatArDate(v.visitDate, true)}
                      </span>
                    </div>
                    {isDoctor && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditVisitModal(v)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-600"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVisit(v._id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {v.vitals?.weightKg && (
                      <div className="rounded-xl bg-slate-50 p-2">
                        <span className="text-slate-400 block text-[10px]">الوزن</span>
                        <b className="text-slate-800">{v.vitals.weightKg} كجم</b>
                      </div>
                    )}
                    {(v.vitals?.systolicBp || v.vitals?.diastolicBp) && (
                      <div className="rounded-xl bg-slate-50 p-2">
                        <span className="text-slate-400 block text-[10px]">ضغط الدم</span>
                        <b className="text-slate-800">
                          {v.vitals.systolicBp}/{v.vitals.diastolicBp}
                        </b>
                      </div>
                    )}
                    {v.fetal?.fhrBpm && (
                      <div className="rounded-xl bg-sky-50/60 p-2">
                        <span className="text-sky-700 block text-[10px]">نبض الجنين (FHR)</span>
                        <b className="text-sky-900">{v.fetal.fhrBpm} نبضة/د</b>
                      </div>
                    )}
                    {v.fetal?.fundalHeightCm && (
                      <div className="rounded-xl bg-slate-50 p-2">
                        <span className="text-slate-400 block text-[10px]">ارتفاع قاع الرحم</span>
                        <b className="text-slate-800">{v.fetal.fundalHeightCm} سم</b>
                      </div>
                    )}
                  </div>

                  {v.ultrasound?.notes && (
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-xs text-slate-700">
                      <b className="text-indigo-900">السونار: </b>
                      {v.ultrasound.gaByUs ? `(${v.ultrasound.gaByUs}) ` : ""}
                      {v.ultrasound.notes}
                    </div>
                  )}

                  {(v.diagnosis || v.treatment || v.doctorNotes) && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                      {v.diagnosis && (
                        <div className="rounded-xl border border-slate-200 p-2.5">
                          <b className="text-slate-800 block mb-0.5">التشخيص/التقييم:</b>
                          <span className="text-slate-600">{v.diagnosis}</span>
                        </div>
                      )}
                      {v.treatment && (
                        <div className="rounded-xl border border-slate-200 p-2.5">
                          <b className="text-slate-800 block mb-0.5">العلاج:</b>
                          <span className="text-slate-600">{v.treatment}</span>
                        </div>
                      )}
                      {v.doctorNotes && (
                        <div className="rounded-xl border border-slate-200 p-2.5">
                          <b className="text-slate-800 block mb-0.5">ملاحظات الطبيب:</b>
                          <span className="text-slate-600">{v.doctorNotes}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {pregVisits.length === 0 && (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-400">
                  <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  لم يتم تسجيل زيارات متابعة لهذا الحمل حتى الآن.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <SimpleLineChart title="تطور وزن الأم" data={weightChartData} unit="كجم" />
                <SimpleLineChart title="تطور ضغط الدم الانقباضي" data={bpChartData} unit="mmHg" color="#992341" />
                <SimpleLineChart title="تطور نبض الجنين (FHR)" data={fhrChartData} unit="bpm" color="#d04d6d" />
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="p-3">التاريخ</th>
                      <th className="p-3">عمر الحمل</th>
                      <th className="p-3">الوزن</th>
                      <th className="p-3">الضغط</th>
                      <th className="p-3">نبض الجنين</th>
                      <th className="p-3">قاع الرحم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pregVisits.map((v) => (
                      <tr key={v._id}>
                        <td className="p-3">{formatArDate(v.visitDate)}</td>
                        <td className="p-3 font-bold">
                          {v.gestationalAgeWeeks !== undefined ? `${v.gestationalAgeWeeks}w+${v.gestationalAgeDays || 0}d` : "—"}
                        </td>
                        <td className="p-3">{v.vitals?.weightKg ? `${v.vitals.weightKg} كجم` : "—"}</td>
                        <td className="p-3">
                          {v.vitals?.systolicBp ? `${v.vitals.systolicBp}/${v.vitals.diastolicBp}` : "—"}
                        </td>
                        <td className="p-3">{v.fetal?.fhrBpm ? `${v.fetal.fhrBpm} bpm` : "—"}</td>
                        <td className="p-3">{v.fetal?.fundalHeightCm ? `${v.fetal.fundalHeightCm} سم` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal: Start New Pregnancy */}
      <AnimatePresence>
        {showNewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs overflow-y-auto">
            <motion.form
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleCreatePregnancy}
              className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 my-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-slate-900">بدء متابعة حمل جديد</h3>
                <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">أول يوم من آخر دورة (LMP)</label>
                  <input
                    type="date"
                    value={newPregForm.lmpDate}
                    onChange={(e) => {
                      const lmp = e.target.value;
                      setNewPregForm((prev) => ({
                        ...prev,
                        lmpDate: lmp,
                        eddDate: prev.eddSource === "LMP" ? computeEddFromLmp(lmp) : prev.eddDate,
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الولادة المتوقع (EDD)</label>
                  <input
                    type="date"
                    value={newPregForm.eddDate}
                    onChange={(e) => setNewPregForm({ ...newPregForm, eddDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">مصدر التاريخ المعتمد</label>
                  <select
                    value={newPregForm.eddSource}
                    onChange={(e) => setNewPregForm({ ...newPregForm, eddSource: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  >
                    <option value="LMP">حساب LMP تلقائي</option>
                    <option value="Ultrasound">السونار (Ultrasound)</option>
                    <option value="Manual">تحديد يدوي</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">عدد مرات الحمل (Gravida)</label>
                  <input
                    type="number"
                    min="0"
                    value={newPregForm.gravida}
                    onChange={(e) => setNewPregForm({ ...newPregForm, gravida: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">عدد الولادات (Para)</label>
                  <input
                    type="number"
                    min="0"
                    value={newPregForm.para}
                    onChange={(e) => setNewPregForm({ ...newPregForm, para: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">الإجهاض (Abortions)</label>
                  <input
                    type="number"
                    min="0"
                    value={newPregForm.abortions}
                    onChange={(e) => setNewPregForm({ ...newPregForm, abortions: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نوع الحمل</label>
                  <select
                    value={newPregForm.pregnancyType}
                    onChange={(e) => setNewPregForm({ ...newPregForm, pregnancyType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  >
                    <option value="مفرد">مفرد</option>
                    <option value="توأم">توأم</option>
                    <option value="متعدد">متعدد</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">تصنيف الخطورة</label>
                  <select
                    value={newPregForm.riskLevel}
                    onChange={(e) => setNewPregForm({ ...newPregForm, riskLevel: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  >
                    <option value="منخفضة">منخفضة</option>
                    <option value="متوسطة">متوسطة</option>
                    <option value="عالية">عالية</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">موعد المتابعة القادمة</label>
                  <input
                    type="date"
                    value={newPregForm.nextFollowUpDate}
                    onChange={(e) => setNewPregForm({ ...newPregForm, nextFollowUpDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ملاحظات الطبيب</label>
                <textarea
                  rows={2}
                  value={newPregForm.notes}
                  onChange={(e) => setNewPregForm({ ...newPregForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl px-5 py-2 text-xs font-bold text-white"
                  style={{ background: SIGNATURE_GRADIENT }}
                >
                  {saving ? "جارٍ الحفظ..." : "إنشاء ملف الحمل"}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Modal: Pregnancy Follow-up Visit */}
      <AnimatePresence>
        {showVisitModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-5 backdrop-blur-xs overflow-y-auto">
            <motion.form
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleSaveVisit}
              className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
                <h3 className="text-sm font-black text-slate-900">
                  {editingVisit ? "تعديل زيارة متابعة حمل" : "تسجيل زيارة متابعة حمل (حقول اختيارية منظمة)"}
                </h3>
                <button type="button" onClick={() => setShowVisitModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
                {/* General */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">تاريخ الزيارة</label>
                    <input type="date" value={visitForm.visitDate} onChange={(e) => setVisitForm({ ...visitForm, visitDate: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">الأسبوع</label>
                    <input type="number" min="0" max="45" value={visitForm.gestationalAgeWeeks} onChange={(e) => setVisitForm({ ...visitForm, gestationalAgeWeeks: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">الأيام</label>
                    <input type="number" min="0" max="6" value={visitForm.gestationalAgeDays} onChange={(e) => setVisitForm({ ...visitForm, gestationalAgeDays: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">الشكوى الحالية</label>
                    <input type="text" value={visitForm.chiefComplaint} onChange={(e) => setVisitForm({ ...visitForm, chiefComplaint: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                </div>

                {/* Vitals */}
                <div className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <div className="font-black text-slate-800 flex items-center gap-1.5"><Activity size={14} className="text-sky-600" /> القياسات الحيوية</div>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <input type="number" step="0.1" placeholder="الوزن (كجم)" value={visitForm.vitals.weightKg} onChange={(e) => setVisitForm({ ...visitForm, vitals: { ...visitForm.vitals, weightKg: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="number" placeholder="ضغط انقباضي" value={visitForm.vitals.systolicBp} onChange={(e) => setVisitForm({ ...visitForm, vitals: { ...visitForm.vitals, systolicBp: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="number" placeholder="ضغط انبساطي" value={visitForm.vitals.diastolicBp} onChange={(e) => setVisitForm({ ...visitForm, vitals: { ...visitForm.vitals, diastolicBp: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="number" step="0.1" placeholder="الحرارة (°C)" value={visitForm.vitals.temperatureC} onChange={(e) => setVisitForm({ ...visitForm, vitals: { ...visitForm.vitals, temperatureC: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="number" placeholder="النبض" value={visitForm.vitals.pulseBpm} onChange={(e) => setVisitForm({ ...visitForm, vitals: { ...visitForm.vitals, pulseBpm: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="text" placeholder="التورم (Edema)" value={visitForm.vitals.edema} onChange={(e) => setVisitForm({ ...visitForm, vitals: { ...visitForm.vitals, edema: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                  </div>
                </div>

                {/* Fetal */}
                <div className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <div className="font-black text-slate-800 flex items-center gap-1.5"><HeartPulse size={14} className="text-sky-600" /> متابعة الجنين (حسب عمر الحمل)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <input type="number" placeholder="نبض الجنين FHR" value={visitForm.fetal.fhrBpm} onChange={(e) => setVisitForm({ ...visitForm, fetal: { ...visitForm.fetal, fhrBpm: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="text" placeholder="حركة الجنين" value={visitForm.fetal.movement} onChange={(e) => setVisitForm({ ...visitForm, fetal: { ...visitForm.fetal, movement: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="number" placeholder="قاع الرحم (سم)" value={visitForm.fetal.fundalHeightCm} onChange={(e) => setVisitForm({ ...visitForm, fetal: { ...visitForm.fetal, fundalHeightCm: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="text" placeholder="وضع الجنين" value={visitForm.fetal.presentation} onChange={(e) => setVisitForm({ ...visitForm, fetal: { ...visitForm.fetal, presentation: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="number" min="1" placeholder="عدد الأجنة" value={visitForm.fetal.fetalCount} onChange={(e) => setVisitForm({ ...visitForm, fetal: { ...visitForm.fetal, fetalCount: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                  </div>
                </div>

                {/* Ultrasound */}
                <div className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <div className="font-black text-slate-800">السونار (اختياري)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input type="text" placeholder="عمر الحمل بالسونار (GA)" value={visitForm.ultrasound.gaByUs} onChange={(e) => setVisitForm({ ...visitForm, ultrasound: { ...visitForm.ultrasound, gaByUs: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="number" placeholder="وزن الجنين التقديري (جم)" value={visitForm.ultrasound.estimatedFetalWeightGrams} onChange={(e) => setVisitForm({ ...visitForm, ultrasound: { ...visitForm.ultrasound, estimatedFetalWeightGrams: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="text" placeholder="حالة المشيمة / السائل الأمنيوسي" value={visitForm.ultrasound.placentaState} onChange={(e) => setVisitForm({ ...visitForm, ultrasound: { ...visitForm.ultrasound, placentaState: e.target.value } })} className="rounded-xl border border-slate-200 p-2" />
                    <input type="text" placeholder="ملاحظات السونار..." value={visitForm.ultrasound.notes} onChange={(e) => setVisitForm({ ...visitForm, ultrasound: { ...visitForm.ultrasound, notes: e.target.value } })} className="sm:col-span-3 rounded-xl border border-slate-200 p-2" />
                  </div>
                </div>

                {/* Plan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <textarea rows={2} placeholder="التشخيص / التقييم..." value={visitForm.diagnosis} onChange={(e) => setVisitForm({ ...visitForm, diagnosis: e.target.value })} className="rounded-xl border border-slate-200 p-2.5" />
                  <textarea rows={2} placeholder="العلاج والمكملات..." value={visitForm.treatment} onChange={(e) => setVisitForm({ ...visitForm, treatment: e.target.value })} className="rounded-xl border border-slate-200 p-2.5" />
                  <textarea rows={2} placeholder="ملاحظات الطبيب..." value={visitForm.doctorNotes} onChange={(e) => setVisitForm({ ...visitForm, doctorNotes: e.target.value })} className="rounded-xl border border-slate-200 p-2.5" />
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">موعد المتابعة القادمة</label>
                    <input type="date" value={visitForm.nextFollowUpDate} onChange={(e) => setVisitForm({ ...visitForm, nextFollowUpDate: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3 bg-slate-50/70">
                <button type="button" onClick={() => setShowVisitModal(false)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold">إلغاء</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white" style={{ background: SIGNATURE_GRADIENT }}>
                  {saving ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                  <span>حفظ المتابعة</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Modal: End Pregnancy */}
      <AnimatePresence>
        {showEndModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
            <motion.form
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleEndPregnancy}
              className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-slate-900">إنهاء ملف الحمل الحالي</h3>
                <button type="button" onClick={() => setShowEndModal(false)} className="text-slate-400"><X size={16} /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">حالة الإنهاء</label>
                  <select value={endForm.status} onChange={(e) => setEndForm({ ...endForm, status: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2">
                    <option value="تمت الولادة">تمت الولادة</option>
                    <option value="إجهاض">إجهاض</option>
                    <option value="حمل منتهٍ لسبب آخر">حمل منتهٍ لسبب آخر</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">تاريخ الانتهاء</label>
                  <input type="date" value={endForm.endDate} onChange={(e) => setEndForm({ ...endForm, endDate: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                </div>
                <div>
                  <label className="font-bold block mb-1">نوع النتيجة / الولادة</label>
                  <input type="text" placeholder="ولادة طبيعية / قيصرية..." value={endForm.outcomeType} onChange={(e) => setEndForm({ ...endForm, outcomeType: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                </div>
                <div>
                  <label className="font-bold block mb-1">وزن المولود (إن انطبق)</label>
                  <input type="text" placeholder="مثال: 3.2 كجم" value={endForm.babyWeight} onChange={(e) => setEndForm({ ...endForm, babyWeight: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                </div>
              </div>
              <textarea rows={2} placeholder="ملاحظات الطبيب..." value={endForm.notes} onChange={(e) => setEndForm({ ...endForm, notes: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowEndModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">إلغاء</button>
                <button type="submit" disabled={saving} className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white">تأكيد إنهاء الحمل</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
