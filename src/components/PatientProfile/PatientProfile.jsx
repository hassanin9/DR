import { useContext, useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Calendar,
  Phone,
  Building2,
  FileText,
  Clock,
  Edit3,
  Stethoscope,
  X,
  BadgeDollarSign,
  Printer,
  RefreshCw,
  MessageSquare,
  ShieldCheck,
  AlertCircle,
  Search,
  Baby,
  HeartPulse,
  FlaskConical,
  Pill,
  Bell,
  Sparkles,
  FileCheck2,
  Trash2,
} from "lucide-react";
import { api } from "../../api";
import { AuthContext } from "../../AuthProvider";
import { playSuccessSound } from "../../utils/audio";
import { isDocpointOrDoctor, getEffectiveRole } from "../../utils/auth";
import {
  SIGNATURE_GRADIENT,
  getInitials,
  formatArDate,
  computePregnancyMetrics,
} from "./obgynHelpers";
import VisitAssistantModal from "./VisitAssistantModal";
import PregnancyTab from "./PregnancyTab";
import MedicalHistoryTab from "./MedicalHistoryTab";
import TestsTab from "./TestsTab";
import MedicationsTab from "./MedicationsTab";
import AlertsTab from "./AlertsTab";
import ClinicalSummaryAssistant from "./ClinicalSummaryAssistant";
import ReportsTab from "./ReportsTab";

export default function PatientProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { admin, effectiveRole } = useContext(AuthContext);

  const isDoctor = useMemo(() => {
    const role = effectiveRole || getEffectiveRole(admin);
    return isDocpointOrDoctor(role);
  }, [admin, effectiveRole]);

  /* ─── Core Data State ─── */
  const [data, setData] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [checkupTypes, setCheckupTypes] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [medications, setMedications] = useState([]);
  const [pregnancies, setPregnancies] = useState([]);
  const [tests, setTests] = useState([]);
  const [alertsData, setAlertsData] = useState({ storedAlerts: [], dynamicAlerts: [] });

  const [loading, setLoading] = useState(true);
  const [loadingAction, setLoadingAction] = useState(false);
  const [message, setMessage] = useState("");

  /* ─── Navigation & Modals ─── */
  const [activeTab, setActiveTab] = useState("visits");
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [editingVisit, setEditingVisit] = useState(null);
  const [editingNotes, setEditingNotes] = useState(false);
  const [editingPatient, setEditingPatient] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  /* ─── Visit Search ─── */
  const [visitSearch, setVisitSearch] = useState("");

  /* ─── Load All Patient & OB/GYN Data ─── */
  const load = useCallback(async () => {
    setLoading((prev) => (data ? prev : true));
    try {
      const [patientRes, pregRes, testRes, alertRes] = await Promise.all([
        api(`/patients/${id}`),
        api(`/patients/${id}/pregnancies`).catch(() => []),
        api(`/patients/${id}/tests`).catch(() => []),
        api(`/patients/${id}/alerts`).catch(() => ({ storedAlerts: [], dynamicAlerts: [] })),
      ]);
      setData(patientRes);
      setPregnancies(Array.isArray(pregRes) ? pregRes : []);
      setTests(Array.isArray(testRes) ? testRes : []);
      setAlertsData(alertRes || { storedAlerts: [], dynamicAlerts: [] });
    } catch (error) {
      setMessage(error.message || "تعذر تحميل ملف المريضة");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadLibraries = useCallback(async () => {
    try {
      const [tplRes, medRes] = await Promise.all([
        api("/obgyn/templates").catch(() => []),
        api("/obgyn/medications").catch(() => []),
      ]);
      setTemplates(Array.isArray(tplRes) ? tplRes : []);
      setMedications(Array.isArray(medRes) ? medRes : []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    load();
    loadLibraries();
    api("/clinics")
      .then((res) => setClinics(Array.isArray(res) ? res : []))
      .catch(() => setClinics([]));
    api("/checkup-types")
      .then((res) => setCheckupTypes(Array.isArray(res) ? res : []))
      .catch(() => setCheckupTypes([]));
  }, [load, loadLibraries]);

  const activePregnancy = useMemo(
    () => pregnancies.find((p) => p.status === "حمل مستمر") || null,
    [pregnancies],
  );
  const activePregMetrics = useMemo(
    () => computePregnancyMetrics(activePregnancy),
    [activePregnancy],
  );

  const activeAlertsCount = useMemo(() => {
    const storedActive = (alertsData.storedAlerts || []).filter((a) => a.status === "active").length;
    const dynCount = (alertsData.dynamicAlerts || []).length;
    return storedActive + dynCount;
  }, [alertsData]);

  /* ─── Filtered Visits ─── */
  const filteredVisits = useMemo(() => {
    if (!data?.visits) return [];
    if (!visitSearch.trim()) return data.visits;
    const q = visitSearch.trim().toLowerCase();
    return data.visits.filter((v) => {
      const title = String(v.title || "").toLowerCase();
      const diag = String(v.diagnosis || v.notes || "").toLowerCase();
      const plan = String(v.treatmentPlan || "").toLowerCase();
      const complaint = String(v.chiefComplaint || "").toLowerCase();
      const clinic = String(v.clinic?.name || "").toLowerCase();
      return (
        title.includes(q) ||
        diag.includes(q) ||
        plan.includes(q) ||
        complaint.includes(q) ||
        clinic.includes(q)
      );
    });
  }, [data?.visits, visitSearch]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[450px] flex-col items-center justify-center gap-3 p-8 text-center" dir="rtl">
        <RefreshCw className="h-8 w-8 animate-spin text-sky-600" />
        <p className="text-sm font-bold text-slate-700">جارٍ تحميل الملف الطبي للمريضة...</p>
        <p className="text-xs text-slate-400">يرجى الانتظار لحظات</p>
      </div>
    );
  }

  if (!data?.patient) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center" dir="rtl">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
          <AlertCircle size={28} />
        </div>
        <h3 className="text-base font-black text-slate-900">تعذر العثور على ملف المريضة</h3>
        <p className="text-xs text-slate-400 max-w-sm">
          {message || "المريضة المطلوبة غير موجودة أو ربما تم حذفها من قاعدة البيانات."}
        </p>
        <button
          type="button"
          onClick={() => navigate("/search")}
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-slate-800 transition"
        >
          العودة لدليل المرضى
        </button>
      </div>
    );
  }

  const { patient, visits = [] } = data;
  const totalPrice = visits.reduce(
    (sum, v) => sum + Number(v.price ?? v.cost ?? v.amount ?? 0),
    0,
  );
  const initials = getInitials(patient.fullName);

  const handleToggleFavoriteTemplate = async (tpl) => {
    try {
      await api(`/obgyn/templates/${tpl._id}`, {
        method: "PUT",
        body: JSON.stringify({ isFavorite: !tpl.isFavorite }),
        showLoading: false,
      });
      await loadLibraries();
    } catch {
      // ignore
    }
  };

  /* ─── Create Visit ─── */
  const handleCreateVisit = async (payload) => {
    setLoadingAction(true);
    try {
      await api(`/patients/${id}/visits`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setShowVisitModal(false);
      playSuccessSound();
      await Promise.all([load(), loadLibraries()]);
    } catch (error) {
      alert(error.message || "تعذر تسجيل الزيارة");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Update Visit ─── */
  const handleUpdateVisit = async (payload) => {
    if (!editingVisit) return;
    setLoadingAction(true);
    try {
      await api(`/visits/${editingVisit._id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setEditingVisit(null);
      playSuccessSound();
      await Promise.all([load(), loadLibraries()]);
    } catch (error) {
      alert(error.message || "تعذر تحديث بيانات الكشف");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Update Medical Notes ─── */
  const handleUpdateNotes = async (e) => {
    e.preventDefault();
    setLoadingAction(true);
    const medicalNotes = new FormData(e.currentTarget).get("medicalNotes");
    try {
      await api(`/patients/${id}`, {
        method: "PUT",
        body: JSON.stringify({ medicalNotes }),
      });
      setEditingNotes(false);
      playSuccessSound();
      await load();
    } catch (error) {
      alert(error.message || "تعذر تحديث الملاحظات");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Update Patient Info ─── */
  const handleUpdatePatient = async (event) => {
    event.preventDefault();
    setLoadingAction(true);
    const form = new FormData(event.currentTarget);
    try {
      await api(`/patients/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          fullName: form.get("fullName"),
          age: Number(form.get("age")),
          nationality: form.get("nationality"),
          nationalId: form.get("nationalId"),
          birthDate: form.get("birthDate") || null,
          phone: form.get("phone"),
          clinic: form.get("clinic"),
        }),
      });
      setEditingPatient(false);
      playSuccessSound();
      await load();
    } catch (error) {
      alert(error.message || "تعذر حفظ بيانات المريض");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Delete Patient Profile ─── */
  const handleDeletePatient = async () => {
    setLoadingAction(true);
    try {
      await api(`/patients/${id}`, { method: "DELETE" });
      playSuccessSound();
      navigate("/search", { replace: true });
    } catch (error) {
      alert(error.message || "تعذر حذف ملف المريضة");
    } finally {
      setLoadingAction(false);
      setShowDeleteConfirm(false);
    }
  };

  /* ─── WhatsApp Quick Message ─── */
  const handleWhatsApp = () => {
    const rawPhone = patient.phone || "";
    let cleanPhone = rawPhone.replace(/\D/g, "");
    if (cleanPhone.startsWith("01")) cleanPhone = "20" + cleanPhone.slice(1);
    else if (!cleanPhone.startsWith("20") && cleanPhone.length === 10) cleanPhone = "20" + cleanPhone;
    const clinicName = patient.clinic?.name || "عيادة Docpoint";
    const messageText = `مرحباً أستاذ/ة ${patient.fullName}،\nنتواصل معكم من فريق ${clinicName} للاطمئنان عليكم ومتابعة حالتكم الصحية.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`, "_blank");
  };

  const TABS = [
    { id: "visits", label: `الزيارات (${visits.length})`, icon: Clock },
    { id: "pregnancy", label: `متابعة الحمل (${pregnancies.length})`, icon: Baby },
    { id: "history", label: "التاريخ الطبي", icon: HeartPulse },
    { id: "tests", label: `التحاليل (${tests.length})`, icon: FlaskConical },
    { id: "medications", label: "الأدوية", icon: Pill },
    { id: "alerts", label: `التنبيهات (${activeAlertsCount})`, icon: Bell },
    { id: "assistant", label: "المساعد الملخص", icon: Sparkles },
    { id: "reports", label: "التقارير الطبية", icon: FileCheck2 },
  ];

  const allergiesList = (patient.obgynHistory?.allergies || []).map((a) => a.text).filter(Boolean);

  return (
    <section className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8" dir="rtl">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-obgyn-report, #printable-obgyn-report * { visibility: visible; }
          #printable-obgyn-report { position: absolute; left: 0; top: 0; width: 100%; border: none; box-shadow: none; }
        }
      `}</style>

      <div className="mx-auto max-w-7xl space-y-5">
        {/* ── 1. Hero Patient Header & Quick Actions ── */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="print:hidden relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-5 sm:p-7 shadow-sm shadow-slate-200/50 backdrop-blur-md"
        >
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-sky-100/50 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4 min-w-0">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-white font-black text-lg shadow-sm"
                style={{ background: SIGNATURE_GRADIENT }}
              >
                {initials}
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-black text-slate-900 sm:text-2xl truncate">
                    {patient.fullName}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-sky-50 px-3 py-0.5 text-xs font-bold text-sky-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    ملف النساء والتوليد
                  </span>
                  {activePregnancy && activePregMetrics && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-800">
                      <Baby size={13} />
                      حامل ({activePregMetrics.weeks}w+{activePregMetrics.days}d)
                    </span>
                  )}
                  {allergiesList.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                      حساسية: {allergiesList.join("، ")}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-semibold text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-sky-600" />
                    {patient.age} سنة
                  </span>
                  {patient.phone && (
                    <span className="flex items-center gap-1 font-semibold text-slate-700" dir="ltr">
                      <Phone className="h-3.5 w-3.5 text-sky-600" />
                      {patient.phone}
                    </span>
                  )}
                  {patient.clinic?.name && (
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <Building2 className="h-3.5 w-3.5 text-sky-600" />
                      {patient.clinic.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {patient.phone && (
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
                >
                  <MessageSquare size={14} />
                  <span>واتساب</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab("reports")}
                className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                <Printer size={14} />
                <span className="hidden sm:inline">التقرير</span>
              </button>
              {isDoctor && (
                <button
                  type="button"
                  onClick={() => setEditingPatient(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  <Edit3 size={14} />
                  <span>تعديل البيانات</span>
                </button>
              )}
              {isDoctor && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                >
                  <Trash2 size={14} />
                  <span>حذف الملف</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowVisitModal(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-2xl px-4 text-xs font-bold text-white shadow-sm transition active:scale-95"
                style={{ background: SIGNATURE_GRADIENT }}
              >
                <Plus size={15} />
                <span>تسجيل زيارة جديدة</span>
              </button>
            </div>
          </div>
        </motion.header>

        {/* ── 2. Quick Medical Summary KPIs ── */}
        <div className="print:hidden grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>إجمالي الكشوفات</span>
              <Stethoscope size={16} className="text-sky-600" />
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">{visits.length}</div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>إجمالي أسعار الكشوفات</span>
              <BadgeDollarSign size={16} className="text-sky-600" />
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {totalPrice.toLocaleString("ar-EG")} <span className="text-xs font-medium text-slate-400">ج.م</span>
            </div>
          </div>

          <div
            onClick={() => setActiveTab("pregnancy")}
            className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs hover:border-sky-300 transition"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>ملف الحمل</span>
              <Baby size={16} className="text-sky-600" />
            </div>
            <div className="mt-1.5 text-sm font-black text-slate-900">
              {activePregnancy && activePregMetrics
                ? `${activePregMetrics.weeks} أسبوع + ${activePregMetrics.days} يوم`
                : pregnancies.length > 0
                ? `${pregnancies.length} حمل سابق`
                : "لا يوجد حمل نشط"}
            </div>
          </div>

          <div
            onClick={() => setActiveTab("alerts")}
            className={`cursor-pointer rounded-2xl border p-4 shadow-2xs transition ${
              activeAlertsCount > 0 ? "border-amber-200 bg-amber-50/40" : "border-slate-200/80 bg-white"
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>التنبيهات والمتابعة</span>
              <Bell size={16} className={activeAlertsCount > 0 ? "text-amber-600" : "text-sky-600"} />
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">{activeAlertsCount}</div>
          </div>
        </div>

        {/* ── 3. Section Tabs Navigation ── */}
        <div className="print:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold transition ${
                  active
                    ? "text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100"
                }`}
                style={active ? { background: SIGNATURE_GRADIENT } : undefined}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── 4. Active Tab Content ── */}
        {activeTab === "visits" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
            {/* Sidebar Panels */}
            <aside className="space-y-6">
              {/* General Medical Notes */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <FileText className="h-4 w-4 text-sky-600" />
                    <span>الملاحظات الطبية العامة</span>
                  </div>
                  {!editingNotes && isDoctor && (
                    <button
                      type="button"
                      onClick={() => setEditingNotes(true)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-800"
                    >
                      <Edit3 size={12} />
                      <span>تعديل</span>
                    </button>
                  )}
                </div>

                {editingNotes ? (
                  <form onSubmit={handleUpdateNotes} className="space-y-3">
                    <textarea
                      name="medicalNotes"
                      defaultValue={patient.medicalNotes || ""}
                      placeholder="اكتب الملاحظات الطبية العامة..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-800 outline-none focus:border-sky-500 focus:bg-white"
                      rows={4}
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={loadingAction}
                        className="flex-1 rounded-xl py-2 text-xs font-bold text-white"
                        style={{ background: SIGNATURE_GRADIENT }}
                      >
                        حفظ التعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNotes(false)}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                      >
                        إلغاء
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-600">
                    {patient.medicalNotes || "لا توجد ملاحظات طبية عامة مسجلة حتى الآن."}
                  </p>
                )}
              </div>

              {/* Registration Info */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-xs font-bold text-slate-800">
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                  <span>بيانات التسجيل</span>
                </div>
                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">سُجل بواسطة:</span>
                    <b className="text-slate-800">{patient.createdBy?.name || patient.createdBy?.username || "سجل عام"}</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">تاريخ التسجيل:</span>
                    <span className="font-semibold">{formatArDate(patient.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">الجنسية:</span>
                    <span className="font-semibold">{patient.nationality || "مصري"}</span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Visits Timeline */}
            <div className="lg:col-span-2 rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2 font-black text-slate-900">
                  <Clock className="h-5 w-5 text-sky-600" />
                  <span>السجل الطبي وتاريخ الزيارات ({visits.length})</span>
                </div>

                {visits.length > 0 && (
                  <div className="relative min-w-[210px]">
                    <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={visitSearch}
                      onChange={(e) => setVisitSearch(e.target.value)}
                      placeholder="بحث في التشخيص أو الكشوفات..."
                      className="h-8 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-8 pl-7 text-xs outline-none focus:border-sky-500 focus:bg-white"
                    />
                    {visitSearch && (
                      <button
                        type="button"
                        onClick={() => setVisitSearch("")}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {filteredVisits.length > 0 ? (
                <div className="relative space-y-5 border-r-2 border-sky-100 pr-5 mr-2">
                  {filteredVisits.map((visit) => {
                    const visitPrice = Number(visit.price ?? visit.cost ?? visit.amount ?? 0);
                    return (
                      <div
                        key={visit._id}
                        className="relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 transition hover:border-sky-200 hover:bg-white"
                      >
                        <div className="absolute -right-[27px] top-6 h-3.5 w-3.5 rounded-full border-2 border-white bg-sky-600 shadow-2xs" />

                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-black text-slate-900">{visit.title}</h4>
                              {visit.isPregnancyFollowUp && (
                                <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                                  متابعة حمل
                                </span>
                              )}
                              {isDoctor && (
                                <button
                                  type="button"
                                  onClick={() => setEditingVisit(visit)}
                                  className="rounded-lg p-1 text-slate-400 hover:bg-sky-50 hover:text-sky-600"
                                  title="تعديل تفاصيل الزيارة"
                                >
                                  <Edit3 size={14} />
                                </button>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span className="flex items-center gap-1 font-semibold">
                                <Calendar size={12} className="text-sky-600" />
                                {formatArDate(visit.visitDate || visit.createdAt, true)}
                              </span>
                              {visit.clinic?.name && (
                                <span className="flex items-center gap-1">
                                  <Building2 size={12} className="text-sky-600" />
                                  {visit.clinic.name}
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="self-start rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-900">
                            سعر الكشف: {visitPrice.toLocaleString("ar-EG")} ج
                          </span>
                        </div>

                        {/* Symptoms & Chief Complaint */}
                        {(visit.chiefComplaint || (visit.symptoms && visit.symptoms.length > 0)) && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                            {visit.chiefComplaint && (
                              <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 font-bold text-slate-700">
                                الشكوى: {visit.chiefComplaint}
                              </span>
                            )}
                            {visit.symptoms?.map((s, i) => (
                              <span key={i} className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-800">
                                {s}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                          <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3 text-slate-700">
                            <div className="font-bold text-sky-800 mb-1">التشخيص الطبي:</div>
                            <p className="leading-relaxed">{visit.diagnosis || visit.notes || "لم يُسجل تشخيص"}</p>
                          </div>
                          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3 text-slate-700">
                            <div className="font-bold text-indigo-800 mb-1">العلاج والوصفة:</div>
                            <p className="leading-relaxed">{visit.treatmentPlan || "لا توجد وصفة مسجلة"}</p>
                          </div>
                          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-slate-700">
                            <div className="font-bold text-slate-800 mb-1">ملاحظات طبية:</div>
                            <p className="leading-relaxed">{visit.clinicalNotes || "لا توجد ملاحظات"}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-400">
                  <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  <p>{visitSearch ? `لا توجد نتائج تطابق "${visitSearch}".` : "لا توجد زيارات مسجلة للمريضة حتى الآن."}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "pregnancy" && (
          <PregnancyTab
            patientId={id}
            pregnancies={pregnancies}
            onRefresh={load}
            isDoctor={isDoctor}
          />
        )}

        {activeTab === "history" && (
          <MedicalHistoryTab patient={patient} onRefresh={load} isDoctor={isDoctor} />
        )}

        {activeTab === "tests" && (
          <TestsTab
            patientId={id}
            tests={tests}
            visits={visits}
            pregnancies={pregnancies}
            onRefresh={load}
            isDoctor={isDoctor}
          />
        )}

        {activeTab === "medications" && (
          <MedicationsTab
            medications={medications}
            patient={patient}
            activePregnancy={activePregnancy}
            onRefreshMedications={loadLibraries}
            isDoctor={isDoctor}
          />
        )}

        {activeTab === "alerts" && (
          <AlertsTab
            patientId={id}
            alertsData={alertsData}
            onRefresh={load}
            isDoctor={isDoctor}
          />
        )}

        {activeTab === "assistant" && (
          <ClinicalSummaryAssistant
            patient={patient}
            visits={visits}
            pregnancies={pregnancies}
            tests={tests}
          />
        )}

        {activeTab === "reports" && (
          <ReportsTab
            patient={patient}
            visits={visits}
            pregnancies={pregnancies}
            tests={tests}
          />
        )}
      </div>

      {/* ── Smart Visit Modal (Create / Edit) ── */}
      <AnimatePresence>
        {(showVisitModal || editingVisit) && (
          <VisitAssistantModal
            mode={editingVisit ? "edit" : "create"}
            initialVisit={editingVisit}
            patient={patient}
            clinics={clinics}
            checkupTypes={checkupTypes}
            templates={templates}
            medications={medications}
            activePregnancy={activePregnancy}
            canEditTemplates={isDoctor}
            onToggleFavorite={handleToggleFavoriteTemplate}
            onSubmit={editingVisit ? handleUpdateVisit : handleCreateVisit}
            onClose={() => {
              setShowVisitModal(false);
              setEditingVisit(null);
            }}
            loadingAction={loadingAction}
          />
        )}
      </AnimatePresence>

      {/* ── Modal: Edit Patient Info ── */}
      <AnimatePresence>
        {editingPatient && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.form
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleUpdatePatient}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h3 className="text-sm font-black text-slate-900">تعديل بيانات المريضة</h3>
                <button type="button" onClick={() => setEditingPatient(false)} className="text-slate-400">
                  <X size={16} />
                </button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <label className="font-bold block mb-1">الاسم الكامل</label>
                  <input required name="fullName" defaultValue={patient.fullName} className="w-full rounded-2xl border border-slate-200 p-2.5" />
                </div>
                <div>
                  <label className="font-bold block mb-1">رقم الهاتف</label>
                  <input required name="phone" defaultValue={patient.phone} className="w-full rounded-2xl border border-slate-200 p-2.5" />
                </div>
                <div>
                  <label className="font-bold block mb-1">العمر</label>
                  <input required type="number" name="age" defaultValue={patient.age} className="w-full rounded-2xl border border-slate-200 p-2.5" />
                </div>
                <div>
                  <label className="font-bold block mb-1">الجنسية</label>
                  <input required name="nationality" defaultValue={patient.nationality} className="w-full rounded-2xl border border-slate-200 p-2.5" />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">الرقم القومي (اختياري)</label>
                  <input name="nationalId" defaultValue={patient.nationalId || ""} className="w-full rounded-2xl border border-slate-200 p-2.5" />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">الفرع / العيادة</label>
                  <select name="clinic" defaultValue={patient.clinic?._id || ""} className="w-full rounded-2xl border border-slate-200 p-2.5">
                    {clinics.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-5 flex gap-2.5">
                <button type="submit" disabled={loadingAction} className="flex-1 rounded-2xl py-2.5 text-xs font-bold text-white" style={{ background: SIGNATURE_GRADIENT }}>
                  حفظ التعديلات
                </button>
                <button type="button" onClick={() => setEditingPatient(false)} className="rounded-2xl border border-slate-200 px-5 text-xs font-bold">
                  إلغاء
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ── Modal: Confirm Delete Patient ── */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
                <Trash2 size={22} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-black text-slate-900">
                  تأكيد حذف ملف المريضة
                </h3>
                <p className="text-xs leading-relaxed text-slate-500">
                  هل أنت متأكد من حذف ملف{" "}
                  <b className="text-slate-800">{patient.fullName}</b>؟ سيتم حذف جميع الزيارات، ملفات الحمل، التحاليل، والتنبيهات المرتبطة به نهائيًا ولا يمكن التراجع عن هذا الإجراء.
                </p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={loadingAction}
                  className="flex-1 rounded-2xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleDeletePatient}
                  disabled={loadingAction}
                  className="flex-1 rounded-2xl bg-rose-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 transition disabled:opacity-50"
                >
                  {loadingAction ? "جارٍ الحذف..." : "تأكيد الحذف النهائي"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
