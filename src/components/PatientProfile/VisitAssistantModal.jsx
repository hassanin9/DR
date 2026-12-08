import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  X,
  Stethoscope,
  ChevronDown,
  FileText,
  Sparkles,
  Pill,
  AlertTriangle,
  Calendar,
  RefreshCw,
  Check,
  Plus,
} from "lucide-react";
import DiagnosisPicker from "./DiagnosisPicker";
import {
  SIGNATURE_GRADIENT,
  QUICK_SYMPTOMS,
  VISIT_STATUS_OPTIONS,
  toInputDate,
} from "./obgynHelpers";

export default function VisitAssistantModal({
  mode = "create", // 'create' | 'edit'
  initialVisit = null,
  patient,
  clinics = [],
  checkupTypes = [],
  templates = [],
  medications = [],
  activePregnancy = null,
  canEditTemplates = false,
  onToggleFavorite,
  onSubmit,
  onClose,
  loadingAction = false,
}) {
  const visitTemplates = useMemo(
    () => templates.filter((t) => t.type === "visit_template"),
    [templates],
  );

  const [formState, setFormState] = useState(() => {
    if (mode === "edit" && initialVisit) {
      return {
        visitDate: toInputDate(initialVisit.visitDate || initialVisit.createdAt) || toInputDate(new Date()),
        title: initialVisit.title || "",
        clinic: initialVisit.clinic?._id || initialVisit.clinic || patient?.clinic?._id || "",
        price: initialVisit.price ?? 0,
        status: initialVisit.status || "مكتمل",
        visitReason: initialVisit.visitReason || "",
        chiefComplaint: initialVisit.chiefComplaint || "",
        symptoms: Array.isArray(initialVisit.symptoms) ? initialVisit.symptoms : [],
        symptomDuration: initialVisit.symptomDuration || "",
        clinicalExamination: initialVisit.clinicalExamination || "",
        preliminaryDiagnosis: initialVisit.preliminaryDiagnosis || "",
        selectedDiagnoses: Array.isArray(initialVisit.selectedDiagnoses)
          ? initialVisit.selectedDiagnoses
          : [],
        diagnosis: initialVisit.diagnosis || initialVisit.notes || "",
        treatmentPlan: initialVisit.treatmentPlan || "",
        prescribedMedications: Array.isArray(initialVisit.prescribedMedications)
          ? initialVisit.prescribedMedications
          : [],
        instructions: initialVisit.instructions || "",
        clinicalNotes: initialVisit.clinicalNotes || "",
        nextFollowUpDate: toInputDate(initialVisit.nextFollowUpDate),
        pregnancy: initialVisit.pregnancy || "",
        isPregnancyFollowUp: Boolean(initialVisit.isPregnancyFollowUp),
      };
    }

    return {
      visitDate: toInputDate(new Date()),
      title: checkupTypes[0]?.name || "",
      clinic: patient?.clinic?._id || clinics[0]?._id || "",
      price: "",
      status: "مكتمل",
      visitReason: "",
      chiefComplaint: "",
      symptoms: [],
      symptomDuration: "",
      clinicalExamination: "",
      preliminaryDiagnosis: "",
      selectedDiagnoses: [],
      diagnosis: "",
      treatmentPlan: "",
      prescribedMedications: [],
      instructions: "",
      clinicalNotes: "",
      nextFollowUpDate: "",
      pregnancy: activePregnancy?._id || "",
      isPregnancyFollowUp: false,
    };
  });

  const [otherSymptom, setOtherSymptom] = useState("");
  const [medSearch, setMedSearch] = useState("");

  const patientAllergies = useMemo(
    () =>
      (patient?.obgynHistory?.allergies || [])
        .map((a) => String(a.text || "").trim())
        .filter(Boolean),
    [patient],
  );

  const toggleSymptom = (sym) => {
    setFormState((prev) => {
      const exists = prev.symptoms.includes(sym);
      return {
        ...prev,
        symptoms: exists
          ? prev.symptoms.filter((s) => s !== sym)
          : [...prev.symptoms, sym],
      };
    });
  };

  const addCustomSymptom = () => {
    const clean = otherSymptom.trim();
    if (!clean) return;
    if (!formState.symptoms.includes(clean)) {
      setFormState((prev) => ({ ...prev, symptoms: [...prev.symptoms, clean] }));
    }
    setOtherSymptom("");
  };

  // Apply visit template safely without overwriting existing doctor text
  const applyVisitTemplate = (templateId) => {
    const tpl = visitTemplates.find((t) => t._id === templateId);
    if (!tpl || !tpl.templateFields) return;
    const f = tpl.templateFields;

    setFormState((prev) => {
      const mergedSymptoms = Array.from(
        new Set([...(prev.symptoms || []), ...(f.symptoms || [])]),
      );
      return {
        ...prev,
        chiefComplaint: prev.chiefComplaint.trim()
          ? prev.chiefComplaint
          : f.chiefComplaint || "",
        symptomDuration: prev.symptomDuration.trim()
          ? prev.symptomDuration
          : f.symptomDuration || "",
        symptoms: mergedSymptoms,
        clinicalExamination: prev.clinicalExamination.trim()
          ? `${prev.clinicalExamination}\n${f.clinicalExamination || ""}`.trim()
          : f.clinicalExamination || "",
        preliminaryDiagnosis: prev.preliminaryDiagnosis.trim()
          ? prev.preliminaryDiagnosis
          : f.preliminaryDiagnosis || "",
        diagnosis: prev.diagnosis.trim()
          ? prev.diagnosis
          : f.finalDiagnosis || "",
        treatmentPlan: prev.treatmentPlan.trim()
          ? `${prev.treatmentPlan}\n${f.treatmentPlan || ""}`.trim()
          : f.treatmentPlan || "",
        instructions: prev.instructions.trim()
          ? `${prev.instructions}\n${f.instructions || ""}`.trim()
          : f.instructions || "",
      };
    });
  };

  const handleDiagnosesChange = (nextList) => {
    setFormState((prev) => {
      const summaryNames = nextList.map((d) => d.nameAr).join("، ");
      return {
        ...prev,
        selectedDiagnoses: nextList,
        // Only auto-fill text diagnosis if empty or previously derived from picker
        diagnosis:
          !prev.diagnosis.trim() ||
          prev.diagnosis === prev.selectedDiagnoses.map((d) => d.nameAr).join("، ")
            ? summaryNames
            : prev.diagnosis,
      };
    });
  };

  const filteredMedications = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    if (!q) return medications.slice(0, 8);
    return medications
      .filter(
        (m) =>
          String(m.name || "").toLowerCase().includes(q) ||
          String(m.scientificName || "").toLowerCase().includes(q) ||
          String(m.tradeName || "").toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [medications, medSearch]);

  const addMedication = (med) => {
    setFormState((prev) => {
      if (prev.prescribedMedications.some((m) => m.name === med.name)) {
        return prev;
      }
      return {
        ...prev,
        prescribedMedications: [
          ...prev.prescribedMedications,
          {
            medicationId: med._id,
            name: med.name,
            scientificName: med.scientificName || "",
            instructions: med.instructions || "",
            notes: med.warnings || "",
            pregnancySafe: med.pregnancySafe,
            lactationSafe: med.lactationSafe,
          },
        ],
      };
    });
  };

  const removeMedication = (idx) => {
    setFormState((prev) => ({
      ...prev,
      prescribedMedications: prev.prescribedMedications.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formState,
      price: Number(formState.price) || 0,
      pregnancy: formState.isPregnancyFollowUp ? formState.pregnancy || undefined : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-5 backdrop-blur-xs overflow-y-auto">
      <motion.form
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        onSubmit={handleSubmit}
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-xs"
              style={{ background: SIGNATURE_GRADIENT }}
            >
              <Stethoscope size={17} />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                {mode === "edit" ? "تعديل بيانات الزيارة الطبية" : "المساعد الذكي لتسجيل زيارة جديدة"}
              </h3>
              <p className="text-[11px] font-medium text-slate-400">
                حقول منظمة مرنة — جميع الحقول الإضافية اختيارية حسب حالة المريضة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Quick Visit Template Selector */}
          {visitTemplates.length > 0 && (
            <div className="rounded-2xl border border-sky-200/70 bg-sky-50/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-900">
                <Sparkles size={15} className="text-sky-600 shrink-0" />
                <span>تعبئة سريعة من قالب زيارة جاهز (لا يستبدل ملاحظاتك المكتوبة):</span>
              </div>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) applyVisitTemplate(e.target.value);
                  e.target.value = "";
                }}
                className="rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
              >
                <option value="">اختر قالباً...</option>
                {visitTemplates.map((tpl) => (
                  <option key={tpl._id} value={tpl._id}>
                    {tpl.nameAr}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Section 1: Visit Basics */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-800 border-b border-slate-100 pb-2">
              1. بيانات الزيارة الأساسية
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  نوع الكشف <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 pr-3 pl-8 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
                  >
                    <option value="" disabled>اختر نوع الكشف...</option>
                    {checkupTypes.map((type) => (
                      <option key={type._id} value={type.name}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute left-2.5 top-3 h-3.5 w-3.5 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  العيادة / الفرع <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    value={formState.clinic}
                    onChange={(e) => setFormState({ ...formState, clinic: e.target.value })}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 pr-3 pl-8 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
                  >
                    {clinics.map((clinic) => (
                      <option key={clinic._id} value={clinic._id}>
                        {clinic.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute left-2.5 top-3 h-3.5 w-3.5 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  تاريخ الزيارة
                </label>
                <input
                  type="date"
                  value={formState.visitDate}
                  onChange={(e) => setFormState({ ...formState, visitDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  سعر الكشف (ج)
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="0"
                  value={formState.price}
                  onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  الشكوى الرئيسية
                </label>
                <input
                  type="text"
                  value={formState.chiefComplaint}
                  onChange={(e) => setFormState({ ...formState, chiefComplaint: e.target.value })}
                  placeholder="مثال: متابعة حمل / ألم أسفل البطن / تأخر الدورة..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  سبب الزيارة
                </label>
                <input
                  type="text"
                  value={formState.visitReason}
                  onChange={(e) => setFormState({ ...formState, visitReason: e.target.value })}
                  placeholder="كشف جديد / استشارة / متابعة..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  حالة الزيارة
                </label>
                <select
                  value={formState.status}
                  onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
                >
                  {VISIT_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activePregnancy && (
              <label className="flex items-center gap-2 rounded-xl border border-sky-100 bg-sky-50/50 px-3 py-2 text-xs font-bold text-sky-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.isPregnancyFollowUp}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      isPregnancyFollowUp: e.target.checked,
                      pregnancy: e.target.checked ? activePregnancy._id : "",
                    })
                  }
                  className="rounded border-sky-300 text-sky-600 focus:ring-sky-500"
                />
                <span>ربط هذه الزيارة بملف الحمل الحالي (بدون تكرار مالي)</span>
              </label>
            )}
          </div>

          {/* Section 2: Symptoms & Examination (Optional) */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-800 border-b border-slate-100 pb-2">
              2. الأعراض والفحص السريري (اختياري)
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SYMPTOMS.map((sym) => {
                const active = formState.symptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-sky-600 bg-sky-600 text-white shadow-2xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-sky-300"
                    }`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={otherSymptom}
                  onChange={(e) => setOtherSymptom(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomSymptom();
                    }
                  }}
                  placeholder="أعراض أخرى..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={addCustomSymptom}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div>
                <input
                  type="text"
                  value={formState.symptomDuration}
                  onChange={(e) => setFormState({ ...formState, symptomDuration: e.target.value })}
                  placeholder="مدة الأعراض (مثال: منذ 3 أيام)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <input
                  type="text"
                  value={formState.clinicalExamination}
                  onChange={(e) => setFormState({ ...formState, clinicalExamination: e.target.value })}
                  placeholder="ملخص الفحص السريري / السونار..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Diagnosis Assistant */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-800 border-b border-slate-100 pb-2">
              3. مساعد التشخيص الطبي
            </h4>

            <DiagnosisPicker
              templates={templates}
              selectedDiagnoses={formState.selectedDiagnoses}
              onChange={handleDiagnosesChange}
              onToggleFavorite={onToggleFavorite}
              canEditTemplates={canEditTemplates}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  التشخيص المبدئي (اختياري)
                </label>
                <input
                  type="text"
                  value={formState.preliminaryDiagnosis}
                  onChange={(e) =>
                    setFormState({ ...formState, preliminaryDiagnosis: e.target.value })
                  }
                  placeholder="التشخيص المبدئي..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-sky-900">
                  التشخيص النهائي (نص حر أو من المكتبة)
                </label>
                <input
                  type="text"
                  value={formState.diagnosis}
                  onChange={(e) => setFormState({ ...formState, diagnosis: e.target.value })}
                  placeholder="التشخيص النهائي للزيارة..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Medications, Treatment & Follow-up */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-slate-800 border-b border-slate-100 pb-2">
              4. الخطة العلاجية، الأدوية، والمتابعة
            </h4>

            {/* Medication Picker */}
            {medications.length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Pill size={14} className="text-sky-600" />
                    اختيار من مكتبة الأدوية (يراجعها الطبيب ويعتمدها):
                  </span>
                  <input
                    type="text"
                    value={medSearch}
                    onChange={(e) => setMedSearch(e.target.value)}
                    placeholder="ابحث عن دواء..."
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-500 sm:w-56"
                  />
                </div>

                {(activePregnancy || patientAllergies.length > 0) && (
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {activePregnancy && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 font-bold text-amber-800">
                        <AlertTriangle size={12} />
                        تنبيه: المريضة حامل — يُرجى مراجعة أمان الأدوية للحمل
                      </span>
                    )}
                    {patientAllergies.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 px-2 py-0.5 font-bold text-rose-800">
                        <AlertTriangle size={12} />
                        حساسية مسجلة: {patientAllergies.join("، ")}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {filteredMedications.map((med) => (
                    <button
                      key={med._id}
                      type="button"
                      onClick={() => addMedication(med)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-sky-400 hover:bg-sky-50 transition"
                    >
                      <Plus size={12} className="text-sky-600" />
                      <span>{med.name}</span>
                      {med.pregnancySafe === "ممنوع" && (
                        <span className="rounded bg-rose-100 px-1 text-[9px] font-black text-rose-700">
                          ممنوع بالحمل
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {formState.prescribedMedications.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200">
                    {formState.prescribedMedications.map((m, idx) => (
                      <div
                        key={`${m.name}-${idx}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-sky-200 bg-white p-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-900">{m.name}</div>
                          <input
                            type="text"
                            value={m.instructions || ""}
                            onChange={(e) => {
                              const next = [...formState.prescribedMedications];
                              next[idx] = { ...next[idx], instructions: e.target.value };
                              setFormState({ ...formState, prescribedMedications: next });
                            }}
                            placeholder="الجرعة أو التعليمات التي يحددها الطبيب..."
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] outline-none focus:border-sky-400"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMedication(idx)}
                          className="self-end sm:self-center rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <FileText size={13} className="text-sky-600" />
                  <span>العلاج والوصفة الطبية</span>
                </label>
                <textarea
                  rows={3}
                  value={formState.treatmentPlan}
                  onChange={(e) => setFormState({ ...formState, treatmentPlan: e.target.value })}
                  placeholder="تفاصيل العلاج والجرعات..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <span>التعليمات والإرشادات للمريضة</span>
                </label>
                <textarea
                  rows={3}
                  value={formState.instructions}
                  onChange={(e) => setFormState({ ...formState, instructions: e.target.value })}
                  placeholder="التعليمات، الراحة، علامات الخطر..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  ملاحظات الطبيب الحرة
                </label>
                <textarea
                  rows={2}
                  value={formState.clinicalNotes}
                  onChange={(e) => setFormState({ ...formState, clinicalNotes: e.target.value })}
                  placeholder="ملاحظات سريرية خاصة لا تتأثر بتغيير القوالب..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Calendar size={13} className="text-sky-600" />
                  <span>موعد المتابعة القادمة (اختياري)</span>
                </label>
                <input
                  type="date"
                  value={formState.nextFollowUpDate}
                  onChange={(e) => setFormState({ ...formState, nextFollowUpDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/60 px-6 py-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={loadingAction}
            className="inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
            style={{ background: SIGNATURE_GRADIENT }}
          >
            {loadingAction ? <RefreshCw size={15} className="animate-spin" /> : <Check size={15} />}
            <span>{mode === "edit" ? "حفظ التعديلات" : "حفظ واعتماد الزيارة"}</span>
          </button>
        </div>
      </motion.form>
    </div>
  );
}
