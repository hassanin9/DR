import { useContext, useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  User,
  Calendar,
  Phone,
  Globe2,
  Building2,
  FileText,
  Wallet,
  Clock,
  Edit3,
  Check,
  Stethoscope,
  ChevronDown,
  X,
  CreditCard,
  CheckCircle2,
  Receipt,
  BadgeDollarSign,
  Printer,
  RefreshCw,
  MessageSquare,
  ShieldCheck,
  AlertCircle,
  Search,
  ClipboardList,
  Sparkles,
  Trash2,
  ArrowRightLeft,
  Smile,
  Layers,
  Info,
  Maximize2,
  Minimize2,
  Activity,
} from "lucide-react";
import { api } from "../../api";
import { AuthContext } from "../../AuthProvider";
import { playSuccessSound } from "../../utils/audio";
import AnatomicalTooth, { getToothInfo } from "./AnatomicalTooth";

/* ─── Signature Clinical Gradient ─── */
const SIGNATURE_GRADIENT =
  "linear-gradient(135deg, rgb(3, 105, 161) 0%, rgb(2, 132, 199) 50%, rgb(14, 165, 233) 100%)";

/* ─── Tooth Anatomical Names Dictionary (FDI 32 Teeth) ─── */
const FDI_TEETH_NAMES = {
  // Upper Right (Quadrant 1)
  18: "الضرس الثالث العلوي الأيمن (عقل)",
  17: "الضرس الثاني العلوي الأيمن",
  16: "الضرس الأول العلوي الأيمن",
  15: "الضاحك الثاني العلوي الأيمن",
  14: "الضاحك الأول العلوي الأيمن",
  13: "الناب العلوي الأيمن",
  12: "القاطع الجانبي العلوي الأيمن",
  11: "القاطع المركزي العلوي الأيمن",

  // Upper Left (Quadrant 2)
  21: "القاطع المركزي العلوي الأيسر",
  22: "القاطع الجانبي العلوي الأيسر",
  23: "الناب العلوي الأيسر",
  24: "الضاحك الأول العلوي الأيسر",
  25: "الضاحك الثاني العلوي الأيسر",
  26: "الضرس الأول العلوي الأيسر",
  27: "الضرس الثاني العلوي الأيسر",
  28: "الضرس الثالث العلوي الأيسر (عقل)",

  // Lower Right (Quadrant 4)
  48: "الضرس الثالث السفلي الأيمن (عقل)",
  47: "الضرس الثاني السفلي الأيمن",
  46: "الضرس الأول السفلي الأيمن",
  45: "الضاحك الثاني السفلي الأيمن",
  44: "الضاحك الأول السفلي الأيمن",
  43: "الناب السفلي الأيمن",
  42: "القاطع الجانبي السفلي الأيمن",
  41: "القاطع المركزي السفلي الأيمن",

  // Lower Left (Quadrant 3)
  31: "القاطع المركزي السفلي الأيسر",
  32: "القاطع الجانبي السفلي الأيسر",
  33: "الناب السفلي الأيسر",
  34: "الضاحك الأول السفلي الأيسر",
  35: "الضاحك الثاني السفلي الأيسر",
  36: "الضرس الأول السفلي الأيسر",
  37: "الضرس الثاني السفلي الأيسر",
  38: "الضرس الثالث السفلي الأيسر (عقل)",
};

/* ─── Tooth Short Clinical Names ─── */
const TOOTH_SHORT_NAMES = {
  // Upper Right (Quadrant 1)
  18: "عقل",
  17: "ضرس 2",
  16: "ضرس 1",
  15: "ضاحك 2",
  14: "ضاحك 1",
  13: "ناب",
  12: "قاطع 2",
  11: "قاطع 1",
  // Upper Left (Quadrant 2)
  21: "قاطع 1",
  22: "قاطع 2",
  23: "ناب",
  24: "ضاحك 1",
  25: "ضاحك 2",
  26: "ضرس 1",
  27: "ضرس 2",
  28: "عقل",
  // Lower Right (Quadrant 4)
  48: "عقل",
  47: "ضرس 2",
  46: "ضرس 1",
  45: "ضاحك 2",
  44: "ضاحك 1",
  43: "ناب",
  42: "قاطع 2",
  41: "قاطع 1",
  // Lower Left (Quadrant 3)
  31: "قاطع 1",
  32: "قاطع 2",
  33: "ناب",
  34: "ضاحك 1",
  35: "ضاحك 2",
  36: "ضرس 1",
  37: "ضرس 2",
  38: "عقل",
};

/* ─── Tooth Quick Procedure Presets ─── */
const TOOTH_PROCEDURE_PRESETS = [
  "حشو عصب جذري",
  "حشو تجميلي كومبوزيت",
  "خلع جراحي",
  "تنظيف جير وتلميع",
  "طربوش زيركون",
  "طربوش إيماكس",
  "زراعة أسنان",
  "علاج لثة وجذور",
  "تبييض سن منفرد",
  "تقويم تعديل وضع",
];

/* Procedure Presets */
const PROCEDURE_PRESETS = [
  "حشو عصب (Endodontics)",
  "حشو تجميلي (Composite Filling)",
  "خلع جراحي (Surgical Extraction)",
  "تنظيف جير وتلميع (Scaling & Polishing)",
  "تركيب زيركون (Zirconia Crown)",
  "تقويم أسنان (Orthodontics)",
  "تبييض أسنان (Teeth Whitening)",
  "زراعة أسنان (Dental Implant)",
  "علاج لثة (Periodontal Therapy)",
  "طربوش إيماكس (E-Max Crown)",
];

/* ─── Helpers ─── */
function getInitials(name) {
  if (!name) return "؟";
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2);
}

/* ─── Patient History Status Mapping Helpers ─── */
const mapPlanEnumToArabic = (status) => {
  if (status === "pending" || status === "لم نصل") return "لم نصل";
  if (status === "in-progress" || status === "نعمل عليه") return "نعمل عليه";
  if (status === "completed" || status === "تم") return "تم";
  return "لم نصل";
};

const mapPlanArabicToEnum = (status) => {
  if (status === "لم نصل" || status === "pending") return "pending";
  if (status === "نعمل عليه" || status === "in-progress") return "in-progress";
  if (status === "تم" || status === "completed") return "completed";
  return "pending";
};

const mapToothEnumToArabic = (status) => {
  if (status === "healthy" || status === "سليم") return "سليم";
  if (status === "planned" || status === "لم نصل") return "لم نصل";
  if (status === "active" || status === "نعمل عليه") return "نعمل عليه";
  if (status === "completed" || status === "تم") return "تم";
  return "سليم";
};

const mapToothArabicToEnum = (status) => {
  if (status === "سليم" || status === "healthy") return "healthy";
  if (status === "لم نصل" || status === "planned") return "planned";
  if (status === "نعمل عليه" || status === "active") return "active";
  if (status === "تم" || status === "completed") return "completed";
  return "healthy";
};

export default function PatientProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { admin } = useContext(AuthContext);

  /* ─── Core Data State ─── */
  const [data, setData] = useState(null);
  const [patientHistory, setPatientHistory] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [checkupTypes, setCheckupTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [message, setMessage] = useState("");

  /* ─── Clinical Module Navigation Tabs ─── */
  const [activeTab, setActiveTab] = useState("timeline"); // 'timeline' | 'treatment_plan' | 'dental_chart'

  /* ─── Form & Modals State ─── */
  const [showForm, setShowForm] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [editingPatient, setEditingPatient] = useState(false);
  const [editingVisit, setEditingVisit] = useState(null);
  const [showDebtModal, setShowDebtModal] = useState(false);
  const [debtAmount, setDebtAmount] = useState("");

  /* ─── Treatment Plan & Dental Chart States ─── */
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlanIndex, setEditingPlanIndex] = useState(null);
  const [planForm, setPlanForm] = useState({
    procedureName: "",
    targetTooth: "عام",
    targetTeeth: [],
    estimatedCost: 0,
    sessions: 1,
    notes: "",
    notesSpi: "",
    status: "لم نصل",
  });

  /* Tooth Inspector Drawer State */
  const [selectedToothNum, setSelectedToothNum] = useState(null);
  const [toothDrawerNotes, setToothDrawerNotes] = useState("");
  const [savedToothDrawerNotes, setSavedToothDrawerNotes] = useState("");
  const [toothDrawerNotesSpi, setToothDrawerNotesSpi] = useState("");
  const [toothDrawerStatus, setToothDrawerStatus] = useState("سليم");
  const [toothDrawerProcedure, setToothDrawerProcedure] = useState("");
  const [newProcedureNote, setNewProcedureNote] = useState("");
  const [newProcedureNotesSpi, setNewProcedureNotesSpi] = useState("");
  const [linkedPlansNotesMap, setLinkedPlansNotesMap] = useState({});
  const [linkedPlansNotesSpiMap, setLinkedPlansNotesSpiMap] = useState({});
  const [linkedPlansStatusMap, setLinkedPlansStatusMap] = useState({});
  const [isDentalExpanded, setIsDentalExpanded] = useState(false);
  const [confirmDeleteIndex, setConfirmDeleteIndex] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  /* ─── History Notes State ─── */
  const [historyNotes, setHistoryNotes] = useState(""); // ملاحظات سريرية معممة
  const [historyNotesSpi, setHistoryNotesSpi] = useState(""); // ملاحظات تخصصية إضافية
  const [savingHistoryNotes, setSavingHistoryNotes] = useState(false);
  const [historyNotesSaved, setHistoryNotesSaved] = useState(false);

  /* ─── Add Visit Calculated Inputs ─── */
  const [newTotalCost, setNewTotalCost] = useState("");
  const [newPaidAmount, setNewPaidAmount] = useState("");

  /* ─── Visit Search / Filter ─── */
  const [visitSearch, setVisitSearch] = useState("");

  const handleTotalCostChange = (val) => {
    setNewTotalCost(val);
    const costNum = Number(val) || 0;
    const paidNum = Number(newPaidAmount) || 0;
    if (paidNum > costNum) {
      setNewPaidAmount(val);
    }
  };

  const handlePaidAmountChange = (val) => {
    const costNum = Number(newTotalCost) || 0;
    const paidNum = Number(val) || 0;
    if (val !== "" && paidNum > costNum) {
      setNewPaidAmount(newTotalCost);
    } else {
      setNewPaidAmount(val);
    }
  };

  /* ─── Load Data ─── */
  const load = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      try {
        const [res, historyRes] = await Promise.all([
          api(`/patients/${id}`),
          api(`/patient-history/${id}`).catch(() => null),
        ]);
        setData(res);
        if (historyRes) {
          setPatientHistory(historyRes);
          setHistoryNotes(historyRes.notes || "");
          setHistoryNotesSpi(historyRes.notesSpi || "");
        }
      } catch (error) {
        setMessage(error.message || "تعذر تحميل ملف المريض");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id],
  );

  useEffect(() => {
    load();
    api("/clinics")
      .then((res) => setClinics(Array.isArray(res) ? res : []))
      .catch(() => setClinics([]));
    api("/checkup-types")
      .then((res) => setCheckupTypes(Array.isArray(res) ? res : []))
      .catch(() => setCheckupTypes([]));
  }, [load]);

  /* ─── Dental Chart Map Conversion Helper ─── */
  const dentalChartData = useMemo(() => {
    const rawChart = patientHistory?.dentalChart || data?.patient?.dentalChart;
    if (!rawChart) return {};
    let chartObj = {};
    if (rawChart instanceof Map) {
      chartObj = Object.fromEntries(rawChart);
    } else if (typeof rawChart === "object") {
      chartObj = rawChart;
    }

    const normalized = {};
    Object.keys(chartObj).forEach((key) => {
      const item = chartObj[key];
      if (item) {
        const mapped = {
          ...item,
          status: mapToothEnumToArabic(item.status),
          procedureName:
            Array.isArray(item.procedures) && item.procedures.length > 0
              ? item.procedures.join(" + ")
              : item.procedureName || "",
        };
        normalized[key] = mapped;
        normalized[Number(key)] = mapped;
        normalized[String(key)] = mapped;
      }
    });

    return normalized;
  }, [patientHistory?.dentalChart, data?.patient?.dentalChart]);

  /* ─── Filtered Visits ─── */
  const filteredVisits = useMemo(() => {
    if (!data?.visits) return [];
    if (!visitSearch.trim()) return data.visits;
    const q = visitSearch.trim().toLowerCase();
    return data.visits.filter((v) => {
      const title = String(v.title || "").toLowerCase();
      const diag = String(v.diagnosis || v.notes || "").toLowerCase();
      const plan = String(v.treatmentPlan || "").toLowerCase();
      const clinic = String(v.clinic?.name || "").toLowerCase();
      return (
        title.includes(q) ||
        diag.includes(q) ||
        plan.includes(q) ||
        clinic.includes(q)
      );
    });
  }, [data?.visits, visitSearch]);

  /* ─── Treatment Plans List ─── */
  const treatmentPlans = useMemo(() => {
    const rawPlans =
      patientHistory?.treatmentPlans || data?.patient?.treatmentPlans || [];
    return rawPlans.map((plan) => {
      let targetTeeth = Array.isArray(plan.targetTeeth)
        ? plan.targetTeeth.map(Number)
        : [];
      let targetTooth = plan.targetTooth || "عام";
      if (targetTeeth.length > 0) {
        targetTooth = targetTeeth.join(", ");
      } else if (targetTooth && targetTooth !== "عام") {
        targetTeeth = targetTooth
          .split(",")
          .map((t) => Number(t.trim()))
          .filter((t) => !isNaN(t) && t > 0);
      }

      return {
        ...plan,
        targetTeeth,
        targetTooth,
        status: mapPlanEnumToArabic(plan.status),
        notes: plan.notes || "",
        notesSpi: plan.notesSpi || plan.notes || "",
        estimatedCost:
          plan.cost !== undefined ? plan.cost : plan.estimatedCost || 0,
        cost: plan.cost !== undefined ? plan.cost : plan.estimatedCost || 0,
      };
    });
  }, [patientHistory?.treatmentPlans, data?.patient?.treatmentPlans]);

  /* ─── Linked Procedures for Selected Tooth in Drawer ─── */
  const linkedProceduresForSelectedTooth = useMemo(() => {
    if (!selectedToothNum || !treatmentPlans) return [];
    const toothStr = String(selectedToothNum);
    return treatmentPlans
      .map((plan, index) => ({ plan, index }))
      .filter(({ plan }) => {
        const targetTeeth = Array.isArray(plan.targetTeeth)
          ? plan.targetTeeth.map((t) => String(t).trim())
          : [];
        const singleTarget = String(plan.targetTooth || "").trim();
        return (
          targetTeeth.includes(toothStr) ||
          singleTarget === toothStr ||
          singleTarget
            .split(",")
            .map((s) => s.trim())
            .includes(toothStr)
        );
      });
  }, [selectedToothNum, treatmentPlans]);

  /* ─── Dynamically Computed Tooth Status in Drawer based on all linked procedures ─── */
  const computedToothDrawerStatus = useMemo(() => {
    if (!selectedToothNum) return toothDrawerStatus;
    if (
      !linkedProceduresForSelectedTooth ||
      linkedProceduresForSelectedTooth.length === 0
    ) {
      return toothDrawerStatus;
    }
    const statuses = linkedProceduresForSelectedTooth.map(
      ({ plan, index }) =>
        linkedPlansStatusMap[index] || plan.status || "لم نصل",
    );
    const hasActive = statuses.some((s) => s === "نعمل عليه");
    const hasPending = statuses.some((s) => s === "لم نصل");
    const allCompleted =
      statuses.length > 0 && statuses.every((s) => s === "تم");

    if (hasActive) return "نعمل عليه";
    if (hasPending) return "لم نصل";
    if (allCompleted) return "تم";
    return toothDrawerStatus;
  }, [
    selectedToothNum,
    toothDrawerStatus,
    linkedProceduresForSelectedTooth,
    linkedPlansStatusMap,
  ]);

  /* ─── Centralized Tooth Computed State Derivation & Invariants ─── */
  const getToothComputedState = useCallback(
    (toothNumber) => {
      const num = Number(toothNumber);
      const relatedPlans = treatmentPlans.filter((p) => {
        const targetTeeth = Array.isArray(p.targetTeeth)
          ? p.targetTeeth.map(Number)
          : [];
        return targetTeeth.includes(num);
      });

      const existingEntry =
        dentalChartData[num] || dentalChartData[String(num)] || {};

      if (!relatedPlans.length) {
        return {
          status: existingEntry.status || "سليم",
          enumStatus: existingEntry.status
            ? mapToothArabicToEnum(existingEntry.status)
            : "healthy",
          plans: [],
          notes: existingEntry.notes || "",
          notesSpi: existingEntry.notesSpi || "",
          diagnosis: existingEntry.diagnosis || "",
          procedures:
            existingEntry.procedures ||
            (existingEntry.procedureName ? [existingEntry.procedureName] : []),
        };
      }

      // Priority order: in-progress ("نعمل عليه") > pending ("لم نصل") > completed ("تم") > healthy ("سليم")
      const hasActive = relatedPlans.some(
        (p) => p.status === "نعمل عليه" || p.status === "in-progress",
      );
      const hasPending = relatedPlans.some(
        (p) => p.status === "لم نصل" || p.status === "pending",
      );
      const allCompleted = relatedPlans.every(
        (p) => p.status === "تم" || p.status === "completed",
      );

      let status = "لم نصل";
      let enumStatus = "planned";

      if (hasActive) {
        status = "نعمل عليه";
        enumStatus = "active";
      } else if (hasPending) {
        status = "لم نصل";
        enumStatus = "planned";
      } else if (allCompleted) {
        status = "تم";
        enumStatus = "completed";
      }

      const procedures = relatedPlans
        .map((p) => p.procedureName || p.title)
        .filter(Boolean);

      return {
        status,
        enumStatus,
        plans: relatedPlans,
        notes: existingEntry.notes || "",
        notesSpi: existingEntry.notesSpi || "",
        diagnosis: existingEntry.diagnosis || "",
        procedures,
      };
    },
    [treatmentPlans, dentalChartData],
  );

  /* ─── Dental Chart Statistics ─── */
  const dentalStats = useMemo(() => {
    let healthy = 0;
    let planned = 0;
    let inProgress = 0;
    let completed = 0;

    const allTeeth = [
      18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28, 48, 47,
      46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
    ];

    allTeeth.forEach((num) => {
      const computed = getToothComputedState(num);
      const st = computed.status;
      if (st === "تم") completed++;
      else if (st === "نعمل عليه") inProgress++;
      else if (st === "لم نصل") planned++;
      else healthy++;
    });

    return { total: 32, healthy, planned, inProgress, completed };
  }, [getToothComputedState]);

  /* ─── Treatment Plan Metrics ─── */
  const treatmentPlanStats = useMemo(() => {
    const total = treatmentPlans.length;
    let completed = 0;
    let inProgress = 0;
    let notStarted = 0;
    let totalSessions = 0;

    treatmentPlans.forEach((item) => {
      if (item.status === "تم") completed++;
      else if (item.status === "نعمل عليه") inProgress++;
      else notStarted++;

      totalSessions += Number(item.sessions || 1);
    });

    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return {
      total,
      completed,
      inProgress,
      notStarted,
      totalSessions,
      percent,
    };
  }, [treatmentPlans]);

  if (loading && !data) {
    return (
      <div
        className="flex min-h-[450px] flex-col items-center justify-center gap-3 p-8 text-center"
        dir="rtl"
      >
        <RefreshCw className="h-8 w-8 animate-spin text-sky-600" />
        <p className="text-sm font-bold text-slate-700">
          جارٍ تحميل الملف الطبي للمريض...
        </p>
        <p className="text-xs text-slate-400">يرجى الانتظار لحظات</p>
      </div>
    );
  }

  if (!data?.patient) {
    return (
      <div
        className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center"
        dir="rtl"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
          <AlertCircle size={28} />
        </div>
        <h3 className="text-base font-black text-slate-900">
          تعذر العثور على ملف المريض
        </h3>
        <p className="text-xs text-slate-400 max-w-sm">
          {message ||
            "المريض المطلوب غير موجود أو ربما تم حذفه من قاعدة البيانات."}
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

  const totalCost = visits.reduce(
    (sum, v) => sum + Number(v.cost ?? v.amount ?? 0),
    0,
  );
  const totalPaid = visits.reduce((sum, v) => sum + Number(v.amount || 0), 0);
  const totalRemaining = Math.max(0, totalCost - totalPaid);
  const isFemale = patient.gender === "أنثى";
  const initials = getInitials(patient.fullName);

  /* ─── Add Visit ─── */
  const addVisit = async (event) => {
    event.preventDefault();
    setLoadingAction(true);
    const form = new FormData(event.currentTarget);
    const cost = Number(form.get("cost")) || 0;
    const amount = Number(form.get("amount")) || 0;

    try {
      await api(`/patients/${id}/visits`, {
        method: "POST",
        body: JSON.stringify({
          title: form.get("title"),
          diagnosis: form.get("diagnosis"),
          treatmentPlan: form.get("treatmentPlan"),
          clinicalNotes: form.get("clinicalNotes"),
          financialNotes: form.get("financialNotes"),
          cost: cost,
          amount: amount,
          clinic: form.get("clinic"),
          status: "مكتمل",
        }),
      });
      setShowForm(false);
      setNewTotalCost("");
      setNewPaidAmount("");
      playSuccessSound();
      await load(true);
    } catch (error) {
      alert(error.message || "تعذر تسجيل الزيارة");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Update Visit ─── */
  const handleUpdateVisit = async (e) => {
    e.preventDefault();
    if (!editingVisit) return;
    setLoadingAction(true);

    try {
      await api(`/visits/${editingVisit._id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editingVisit.title,
          diagnosis: editingVisit.diagnosis,
          treatmentPlan: editingVisit.treatmentPlan,
          clinicalNotes: editingVisit.clinicalNotes,
          financialNotes: editingVisit.financialNotes,
          cost: Number(editingVisit.cost || 0),
          amount: Number(editingVisit.amount || 0),
        }),
      });
      setEditingVisit(null);
      playSuccessSound();
      await load(true);
    } catch (error) {
      alert(error.message || "تعذر تحديث بيانات الكشف");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Pay Debt ─── */
  const handlePayDebt = async (e) => {
    e.preventDefault();
    const payVal = Number(debtAmount);
    if (!payVal || payVal <= 0) return;
    setLoadingAction(true);

    try {
      await api(`/patients/${id}/pay-debt`, {
        method: "POST",
        body: JSON.stringify({ amount: payVal }),
      });
      setShowDebtModal(false);
      setDebtAmount("");
      playSuccessSound();
      await load(true);
    } catch (error) {
      alert(error.message || "تعذر تسجيل سداد المبلغ");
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
      await Promise.all([
        api(`/patients/${id}`, {
          method: "PUT",
          body: JSON.stringify({ medicalNotes }),
        }),
        api(`/patient-history/${id}/general-notes`, {
          method: "PUT",
          body: JSON.stringify({ generalNotes: medicalNotes }),
        }).catch(() => null),
      ]);
      setEditingNotes(false);
      playSuccessSound();
      await load(true);
    } catch (error) {
      alert(error.message || "تعذر تحديث الملاحظات");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Save Clinical Notes & Specialized Notes to PatientHistory ─── */
  const handleSaveHistoryNotes = async () => {
    setSavingHistoryNotes(true);
    try {
      const res = await api(`/patient-history/${id}/general-notes`, {
        method: "PUT",
        body: JSON.stringify({
          notes: historyNotes,
          notesSpi: historyNotesSpi,
        }),
      });
      setPatientHistory(res.patientHistory || patientHistory);
      setHistoryNotesSaved(true);
      setTimeout(() => setHistoryNotesSaved(false), 2500);
    } catch (error) {
      alert(error.message || "تعذر حفظ الملاحظات");
    } finally {
      setSavingHistoryNotes(false);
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
          gender: form.get("gender"),
          nationality: form.get("nationality"),
          nationalId: form.get("nationalId"),
          birthDate: form.get("birthDate") || null,
          phone: form.get("phone"),
          clinic: form.get("clinic"),
        }),
      });
      setEditingPatient(false);
      playSuccessSound();
      await load(true);
    } catch (error) {
      alert(error.message || "تعذر حفظ بيانات المريض");
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Treatment Plan API Operations ─── */
  const handleSaveTreatmentPlan = async (
    updatedPlans,
    { focusToothChart = false, planIndex } = {},
  ) => {
    const formattedPlans = updatedPlans.map((plan) => {
      let teeth = [];
      if (Array.isArray(plan.targetTeeth) && plan.targetTeeth.length > 0) {
        teeth = plan.targetTeeth
          .map((t) => Number(t))
          .filter((t) => !isNaN(t) && t > 0);
      } else if (
        typeof plan.targetTooth === "string" &&
        plan.targetTooth !== "عام"
      ) {
        teeth = plan.targetTooth
          .split(",")
          .map((t) => Number(t.trim()))
          .filter((t) => !isNaN(t) && t > 0);
      }
      return {
        procedureName: plan.procedureName || "",
        targetTeeth: teeth,
        targetTooth: teeth.length > 0 ? teeth.join(", ") : "عام",
        cost: Number(
          plan.cost !== undefined ? plan.cost : plan.estimatedCost || 0,
        ),
        estimatedCost: Number(
          plan.cost !== undefined ? plan.cost : plan.estimatedCost || 0,
        ),
        notes: plan.notes || "",
        notesSpi:
          plan.notesSpi !== undefined ? plan.notesSpi : plan.notes || "",
        status: mapPlanArabicToEnum(plan.status),
      };
    });

    setLoadingAction(true);
    try {
      const res = await api(`/patient-history/${id}/treatment-plan`, {
        method: "PUT",
        body: JSON.stringify({
          treatmentPlans: formattedPlans,
          notesSourcePlanIndex: planIndex,
        }),
      });
      if (res.patientHistory) {
        setPatientHistory(res.patientHistory);
      }
      if (
        focusToothChart &&
        (planIndex === undefined ||
          formattedPlans[planIndex]?.targetTeeth.length > 0)
      ) {
        setActiveTab("dental_chart");
      }
      playSuccessSound();
      setShowPlanModal(false);
      setEditingPlanIndex(null);
      setMessage("تم حفظ الإجراء وتحديث خريطة الأسنان بنجاح.");
      setTimeout(() => setMessage(""), 4000);
      load(true);
    } catch (err) {
      setMessage(err.message || "فشل حفظ الخطة العلاجية");
      setTimeout(() => setMessage(""), 4000);
      load(true);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleAddOrEditPlanItem = (e) => {
    e.preventDefault();
    if (!planForm.procedureName.trim()) return;

    const newPlans = [...treatmentPlans];
    if (editingPlanIndex !== null) {
      newPlans[editingPlanIndex] = { ...planForm };
    } else {
      newPlans.push({ ...planForm });
    }
    handleSaveTreatmentPlan(newPlans, {
      focusToothChart: true,
      planIndex: editingPlanIndex ?? newPlans.length - 1,
    });
  };

  const handleTogglePlanStatus = (index) => {
    const newPlans = [...treatmentPlans];
    const currentStatus = newPlans[index].status || "لم نصل";
    let nextStatus = "لم نصل";
    if (currentStatus === "لم نصل") nextStatus = "نعمل عليه";
    else if (currentStatus === "نعمل عليه") nextStatus = "تم";
    else nextStatus = "لم نصل";

    newPlans[index].status = nextStatus;

    const plan = newPlans[index];
    const targetTeeth =
      Array.isArray(plan.targetTeeth) && plan.targetTeeth.length > 0
        ? plan.targetTeeth
            .map(Number)
            .filter((tooth) => Number.isInteger(tooth) && tooth > 0)
        : String(plan.targetTooth || "")
            .split(",")
            .map((tooth) => Number(tooth.trim()))
            .filter((tooth) => Number.isInteger(tooth) && tooth > 0);

    if (targetTeeth.length === 1) {
      const toothNumber = targetTeeth[0];
      const toothData = dentalChartData[toothNumber] || {};
      const procedures = Array.isArray(toothData.procedures)
        ? toothData.procedures
        : toothData.procedureName
          ? toothData.procedureName.split(" + ")
          : [];

      setLoadingAction(true);
      api(`/patient-history/${id}/dental-chart`, {
        method: "PUT",
        body: JSON.stringify({
          toothNumber,
          status: mapToothArabicToEnum(nextStatus),
          notes: toothData.notes || "",
          procedures,
          procedureName: procedures.join(" + "),
        }),
      })
        .then((res) => {
          if (res.patientHistory) setPatientHistory(res.patientHistory);
          if (selectedToothNum === toothNumber)
            setToothDrawerStatus(nextStatus);
          setActiveTab("dental_chart");
          playSuccessSound();
        })
        .catch((error) => alert(error.message || "تعذر تحديث حالة السن"))
        .finally(() => setLoadingAction(false));
      return;
    }

    handleSaveTreatmentPlan(newPlans, {
      focusToothChart: true,
      planIndex: index,
    });
  };

  const handleDeletePlanItem = (index) => {
    const selectedPlan = treatmentPlans[index];
    if (!selectedPlan) return;

    // Build the new plans list without the selected item (only this item, by index)
    const newPlans = treatmentPlans.filter(
      (_, planIndex) => planIndex !== index,
    );

    // Find teeth that were exclusively referenced by the deleted plan
    // (i.e., not referenced by any remaining plan)
    const remainingTeethSet = new Set(
      newPlans.flatMap((p) => (p.targetTeeth || []).map(Number)),
    );
    const exclusiveTeeth = (selectedPlan.targetTeeth || [])
      .map(Number)
      .filter((t) => Number.isInteger(t) && t > 0 && !remainingTeethSet.has(t));

    handleSaveTreatmentPlan(newPlans, {
      focusToothChart: exclusiveTeeth.length > 0,
    });
    setConfirmDeleteIndex(null);
    setMessage(
      `تم حذف الإجراء "${selectedPlan.procedureName || "الإجراء"}" من الخطة العلاجية.`,
    );
    setTimeout(() => setMessage(""), 4000);
  };

  /* ─── Dental Chart Tooth Inspection API Operations ─── */
  const handleOpenToothDrawer = (toothNum) => {
    const computed = getToothComputedState(toothNum);
    const dentalChart = patientHistory?.dentalChart;
    const toothRecord =
      dentalChart instanceof Map
        ? dentalChart.get(String(toothNum))
        : dentalChart?.[String(toothNum)];
    const existing =
      dentalChartData[toothNum] || dentalChartData[String(toothNum)] || {};
    setSelectedToothNum(toothNum);
    setToothDrawerStatus(computed.status || existing.status || "سليم");
    setToothDrawerNotes(toothRecord?.notes || "");
    setSavedToothDrawerNotes(toothRecord?.notes || "");
    setToothDrawerNotesSpi(existing.notesSpi || computed.notesSpi || "");
    setToothDrawerProcedure("");
    setNewProcedureNote("");
    setShowResetConfirm(false);

    // Initialize individual notes, notesSpi, and status map for each linked treatment plan on this tooth
    const initialNotesMap = {};
    const initialNotesSpiMap = {};
    const initialStatusMap = {};
    const toothStr = String(toothNum);
    treatmentPlans.forEach((plan, index) => {
      const targetTeeth = Array.isArray(plan.targetTeeth)
        ? plan.targetTeeth.map((t) => String(t).trim())
        : [];
      const singleTarget = String(plan.targetTooth || "").trim();
      const isTargeted =
        targetTeeth.includes(toothStr) ||
        singleTarget === toothStr ||
        singleTarget
          .split(",")
          .map((s) => s.trim())
          .includes(toothStr);

      if (isTargeted) {
        initialNotesMap[index] = plan.notes || "";
        initialNotesSpiMap[index] = plan.notesSpi || plan.notes || "";
        initialStatusMap[index] = plan.status || "لم نصل";
      }
    });
    setLinkedPlansNotesMap(initialNotesMap);
    setLinkedPlansNotesSpiMap(initialNotesSpiMap);
    setLinkedPlansStatusMap(initialStatusMap);
  };

  const handleSaveToothNotes = async () => {
    if (!selectedToothNum) return;

    const notesToSave = toothDrawerNotes;
    setLoadingAction(true);
    try {
      const res = await api(
        `/patient-history/${id}/dental-chart/${selectedToothNum}/notes`,
        {
          method: "PUT",
          body: JSON.stringify({ notes: notesToSave }),
        },
      );
      if (res.patientHistory) setPatientHistory(res.patientHistory);
      setSavedToothDrawerNotes(notesToSave);
      setMessage(`تم تحديث ملاحظات السن #${selectedToothNum} بنجاح.`);
      setTimeout(() => setMessage(""), 3000);
      playSuccessSound();
    } catch (error) {
      setMessage(error.message || "تعذر تحديث ملاحظات السن");
      setTimeout(() => setMessage(""), 4000);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSaveToothData = async () => {
    if (!selectedToothNum) return;

    setLoadingAction(true);
    try {
      // Build individual updates for each linked treatment plan with independent status & notesSpi decisions
      const linkedUpdates = Object.entries(linkedPlansStatusMap).map(
        ([idxStr, planStatus]) => {
          const planIdx = Number(idxStr);
          const plan = treatmentPlans[planIdx];
          const noteVal = linkedPlansNotesMap[planIdx] ?? plan?.notes ?? "";
          const noteSpiVal =
            linkedPlansNotesSpiMap[planIdx] ?? plan?.notesSpi ?? noteVal;
          return {
            index: planIdx,
            id: plan?._id,
            notes: noteVal,
            notesSpi: noteSpiVal,
            status: mapPlanArabicToEnum(planStatus),
          };
        },
      );

      const res = await api(`/patient-history/${id}/dental-chart`, {
        method: "PUT",
        body: JSON.stringify({
          toothNumber: Number(selectedToothNum),
          status: mapToothArabicToEnum(computedToothDrawerStatus),
          // Tooth-level notes stay with the tooth record only
          notes: toothDrawerNotes,
          notesSpi: toothDrawerNotesSpi,
          procedureName: toothDrawerProcedure.trim(),
          procedures: toothDrawerProcedure.trim()
            ? [toothDrawerProcedure.trim()]
            : [],
          // New treatment plan item gets its own independent note and notesSpi
          treatmentPlan: toothDrawerProcedure.trim()
            ? {
                procedureName: toothDrawerProcedure.trim(),
                notes: newProcedureNote.trim(),
                notesSpi:
                  newProcedureNotesSpi.trim() || newProcedureNote.trim(),
              }
            : undefined,
          linkedPlansUpdates: linkedUpdates,
        }),
      });
      if (res.patientHistory) {
        setPatientHistory(res.patientHistory);
      }
      playSuccessSound();
      setMessage(
        `تم حفظ بيانات السن #${selectedToothNum} وتحديث حالات الإجراءات بنجاح.`,
      );
      setTimeout(() => setMessage(""), 4000);
      setSelectedToothNum(null);
      setNewProcedureNote("");
      setLinkedPlansNotesMap({});
      setLinkedPlansStatusMap({});
    } catch (err) {
      setMessage(err.message || "تعذر حفظ حالة السن");
      setTimeout(() => setMessage(""), 4000);
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── Reset Tooth to Healthy + Remove from Chart & All Treatment Plans ─── */
  const handleResetTooth = async () => {
    if (!selectedToothNum) return;
    setLoadingAction(true);
    setShowResetConfirm(false);
    try {
      const res = await api(`/patient-history/${id}/dental-chart`, {
        method: "PUT",
        body: JSON.stringify({
          toothNumber: Number(selectedToothNum),
          status: "healthy",
          notes: "",
          procedureName: "",
          procedures: [],
        }),
      });
      if (res.patientHistory) {
        setPatientHistory(res.patientHistory);
      }
      playSuccessSound();
      setMessage(
        `تمت إعادة ضبط السن #${selectedToothNum} ومسح بياناته من الخطة والخريطة.`,
      );
      setTimeout(() => setMessage(""), 4000);
      setSelectedToothNum(null);
    } catch (err) {
      setMessage(err.message || "تعذر إعادة ضبط السن");
      setTimeout(() => setMessage(""), 4000);
    } finally {
      setLoadingAction(false);
    }
  };

  /* ─── WhatsApp Quick Message ─── */
  const handleWhatsApp = () => {
    const rawPhone = patient.phone || "";
    let cleanPhone = rawPhone.replace(/\D/g, "");
    if (cleanPhone.startsWith("01")) {
      cleanPhone = "20" + cleanPhone.slice(1);
    } else if (!cleanPhone.startsWith("20") && cleanPhone.length === 10) {
      cleanPhone = "20" + cleanPhone;
    }

    const clinicName = patient.clinic?.name || "عيادة Docpoint";
    const messageText = `مرحباً أستاذ/ة ${patient.fullName}،\nنتواصل معكم من فريق ${clinicName} للاطمئنان عليكم ومتابعة حالتكم الصحية.\nنتمنى لكم دوام الصحة والعافية!`;

    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`,
      "_blank",
    );
  };

  return (
    <section
      className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8"
      dir="rtl"
    >
      {/* ── Print Specific Styles ── */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-patient-record, #printable-patient-record * { visibility: visible; }
          #printable-patient-record { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div
        className="mx-auto max-w-7xl space-y-6"
        id="printable-patient-record"
      >
        {/* ── Hero Profile Header Card ── */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm shadow-slate-200/50 backdrop-blur-md md:p-8"
        >
          {/* Subtle Ambient Radial Accents */}
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-sky-100/50 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-indigo-100/40 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            {/* Patient Info */}
            <div className="flex items-start gap-4 min-w-0">
              {/* Avatar */}
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-white font-black text-lg shadow-sm ${
                  isFemale
                    ? "bg-gradient-to-tr from-rose-500 via-indigo-500 to-sky-500"
                    : "bg-gradient-to-tr from-sky-600 via-indigo-600 to-sky-500"
                }`}
              >
                {initials}
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-slate-900 md:text-3xl truncate">
                    {patient.fullName}
                  </h1>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-100 bg-sky-50 px-3 py-0.5 text-xs font-bold text-sky-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#38C698] animate-pulse" />
                    ملف طبي رقمي
                  </span>

                  {totalRemaining > 0 ? (
                    <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                      متبقي مديونية
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      الحساب مسدد بالكامل
                    </span>
                  )}
                </div>

                {/* Sub-details pills */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 md:text-sm">
                  <span className="flex items-center gap-1 font-semibold text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-sky-600" />
                    {patient.gender} · {patient.age} سنة
                  </span>

                  {patient.phone && (
                    <span
                      className="flex items-center gap-1 font-semibold text-slate-700"
                      dir="ltr"
                    >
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

                  {patient.nationalId && (
                    <span className="flex items-center gap-1 font-mono text-xs text-slate-500">
                      الرقم القومي: {patient.nationalId}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* WhatsApp Quick */}
              {patient.phone && (
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  title="مراسلة واتساب"
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-700 shadow-2xs transition hover:bg-emerald-100 active:scale-95"
                >
                  <MessageSquare size={14} className="text-emerald-600" />
                  <span>تواصل واتساب</span>
                </button>
              )}

              {/* Print */}
              <button
                type="button"
                onClick={() => window.print()}
                title="طباعة الملف الطبي"
                className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white px-3 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-95"
              >
                <Printer size={14} className="text-slate-600" />
                <span className="hidden sm:inline">طباعة</span>
              </button>

              {/* Edit Patient */}

              <button
                type="button"
                onClick={() => setEditingPatient(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-95"
              >
                <Edit3 size={14} className="text-slate-600" />
                <span>تعديل البيانات</span>
              </button>

              {/* Add Visit Primary CTA */}
              <button
                type="button"
                onClick={() => setShowForm(!showForm)}
                className="inline-flex h-10 items-center gap-1.5 rounded-2xl px-4 text-xs font-bold text-white shadow-sm shadow-sky-600/20 transition active:scale-95"
                style={{ background: SIGNATURE_GRADIENT }}
              >
                {showForm ? <X size={15} /> : <Plus size={15} />}
                <span>{showForm ? "إغلاق النموذج" : "تسجيل كشف جديد"}</span>
              </button>
            </div>
          </div>
        </motion.header>

        {/* ── Metric Cards ── */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4">
          {/* Card 1: Total Visits */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-2xs shadow-slate-200/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">
                إجمالي الكشوفات
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
                <Stethoscope size={16} />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                {visits.length}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                زيارة طبية
              </span>
            </div>
          </motion.div>

          {/* Card 2: Total Cost */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-2xs shadow-slate-200/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">
                إجمالي التكلفة
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Receipt size={16} />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-900">
                {totalCost.toLocaleString("ar-EG")}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                ج.م
              </span>
            </div>
          </motion.div>

          {/* Card 3: Total Paid */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-2xs shadow-slate-200/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">
                المبلغ المسدد
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                <CheckCircle2 size={16} />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-emerald-700">
                {totalPaid.toLocaleString("ar-EG")}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                ج.م
              </span>
            </div>
          </motion.div>

          {/* Card 4: Remaining Debt */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            onClick={() => {
              if (totalRemaining > 0) {
                setDebtAmount(totalRemaining);
                setShowDebtModal(true);
              }
            }}
            className={`rounded-2xl border p-4 shadow-2xs transition ${
              totalRemaining > 0
                ? "cursor-pointer border-rose-200 bg-rose-50/40 hover:shadow-md"
                : "border-slate-200/80 bg-white/95"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">
                المتبقي على المريض
              </span>
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                  totalRemaining > 0
                    ? "bg-rose-100/80 text-rose-700 border-rose-200"
                    : "bg-emerald-50 text-emerald-600 border-emerald-100"
                }`}
              >
                <Wallet size={16} />
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span
                className={`text-2xl font-black ${
                  totalRemaining > 0 ? "text-rose-600" : "text-slate-800"
                }`}
              >
                {totalRemaining.toLocaleString("ar-EG")}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                {totalRemaining > 0 ? "ج.م (اضغط للسداد)" : "ج.م"}
              </span>
            </div>
          </motion.div>
        </div>

        {/* ── Add Visit Form (Expandable) ── */}
        <AnimatePresence>
          {showForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={addVisit}
              className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm shadow-slate-200/50 backdrop-blur-md md:p-8"
            >
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    <Stethoscope size={16} />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      تسجيل كشف أو زيارة طبية جديدة
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400">
                      إضافة التشخيص الطبي، الوصفة العلاجية، والملاحظات المالية
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 transition"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    نوع الكشف
                  </label>
                  <div className="relative">
                    <select
                      required
                      name="title"
                      defaultValue=""
                      className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50/60 p-3 pr-4 pl-10 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                    >
                      <option value="" disabled>
                        اختر نوع الكشف الطبي...
                      </option>
                      {checkupTypes.map((type) => (
                        <option key={type._id} value={type.name}>
                          {type.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    الفرع / العيادة
                  </label>
                  <div className="relative">
                    <select
                      required
                      name="clinic"
                      defaultValue={patient.clinic?._id || ""}
                      className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50/60 p-3 pr-4 pl-10 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                    >
                      {clinics.map((clinic) => (
                        <option key={clinic._id} value={clinic._id}>
                          {clinic.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    سعر الكشف الإجمالي (ج)
                  </label>
                  <input
                    required
                    name="cost"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={newTotalCost}
                    onChange={(e) => handleTotalCostChange(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      المبلغ المدفوع الآن (ج)
                    </label>
                    {Number(newTotalCost) > 0 && (
                      <span className="text-[10px] font-bold text-slate-500">
                        المتبقي:{" "}
                        <b className="text-rose-600">
                          {Math.max(
                            0,
                            (Number(newTotalCost) || 0) -
                              (Number(newPaidAmount) || 0),
                          )}{" "}
                          ج
                        </b>
                      </span>
                    )}
                  </div>
                  <input
                    required
                    name="amount"
                    type="number"
                    min="0"
                    max={newTotalCost || undefined}
                    placeholder="0"
                    value={newPaidAmount}
                    onChange={(e) => handlePaidAmountChange(e.target.value)}
                    className={`w-full rounded-2xl border p-3 text-xs text-slate-900 outline-none transition focus:bg-white focus:ring-4 ${
                      Number(newPaidAmount) > Number(newTotalCost)
                        ? "border-rose-400 bg-rose-50/50 focus:border-rose-500 focus:ring-rose-100"
                        : "border-slate-200 bg-slate-50/60 focus:border-sky-500 focus:ring-sky-100"
                    }`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    المتبقي
                  </label>
                  <div className="flex items-center h-[42px] rounded-2xl border border-slate-200 bg-slate-100/70 px-4 text-xs font-bold text-rose-600">
                    {Math.max(
                      0,
                      (Number(newTotalCost) || 0) -
                        (Number(newPaidAmount) || 0),
                    )}{" "}
                    ج.م
                  </div>
                </div>

                <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-sky-800">
                      <Stethoscope size={14} className="text-sky-600" />
                      <span>التشخيص الطبي:</span>
                    </label>
                    <textarea
                      name="diagnosis"
                      rows={3}
                      placeholder="التشخيص النهائي للحالة..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-sky-800">
                      <FileText size={14} className="text-sky-600" />
                      <span>العلاج والوصفة الطبية:</span>
                    </label>
                    <textarea
                      name="treatmentPlan"
                      rows={3}
                      placeholder="الأدوية، الجرعات، والتعليمات العلاجية..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-sky-800">
                      <Edit3 size={14} className="text-sky-600" />
                      <span>ملاحظات طبية خاصة:</span>
                    </label>
                    <textarea
                      name="clinicalNotes"
                      rows={3}
                      placeholder="نتائج الفحص، الحساسية، موعد المتابعة..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <BadgeDollarSign size={14} className="text-emerald-600" />
                      <span>ملاحظات الحسابات والمال:</span>
                    </label>
                    <textarea
                      name="financialNotes"
                      rows={2}
                      placeholder="تفاصيل طريقة الدفع، خصومات، كاش/فيزا، مواعيد سداد المتبقي..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>
                </div>

                <div className="pt-2 md:col-span-3">
                  <button
                    type="submit"
                    disabled={loadingAction}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    {loadingAction ? (
                      <RefreshCw size={15} className="animate-spin" />
                    ) : (
                      <Check size={16} />
                    )}
                    <span>حفظ واعتماد الكشف الطبي</span>
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* ── CLINICAL MODULES TAB SWITCHER ── */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            {/* Tab 1: Timeline / Visits */}
            <button
              type="button"
              onClick={() => setActiveTab("timeline")}
              className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                activeTab === "timeline"
                  ? "bg-sky-600 text-white shadow-sm shadow-sky-600/30"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
              }`}
            >
              <Clock size={16} />
              <span>سجل الكشوفات ({visits.length})</span>
            </button>

            {/* Tab 2: Treatment Plans Engine */}
            {(admin?.username === "docpoint" ||
              admin?.role === "doctor" ||
              admin?.role === "developer") && (
              <>
                {/* Tab 2: الخطة العلاجية */}
                <button
                  type="button"
                  onClick={() => setActiveTab("treatment_plan")}
                  className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition relative ${
                    activeTab === "treatment_plan"
                      ? "bg-sky-600 text-white shadow-sm shadow-sky-600/30"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                  }`}
                >
                  <ClipboardList size={16} />
                  <span>الخطة العلاجية للمريض</span>
                  {treatmentPlans?.length > 0 && (
                    <span className="mr-1 rounded-full bg-sky-100 text-sky-800 px-2 py-0.5 text-[10px] font-black">
                      {treatmentPlans.length}
                    </span>
                  )}
                </button>

                {/* Tab 3: مخطط الأسنان */}
                <button
                  type="button"
                  onClick={() => setActiveTab("dental_chart")}
                  className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                    activeTab === "dental_chart"
                      ? "bg-sky-600 text-white shadow-sm shadow-sky-600/30"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                  }`}
                >
                  <Stethoscope size={16} />
                  <span>مخطط وخريطة الأسنان (FDI 32)</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── Main Layout ── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
          {/* ════════════ Left Column (Sidebar Panels) ════════════ */}
          {!(activeTab === "dental_chart" && isDentalExpanded) && (
            <aside className="space-y-6">
              {/* Panel 1: Financial & Debts Summary */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm shadow-slate-200/50 backdrop-blur-md"
              >
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Wallet className="h-4 w-4 text-sky-600" />
                    <span>ملخص الحسابات والمديونيات</span>
                  </div>
                  {totalRemaining > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDebtAmount(totalRemaining);
                        setShowDebtModal(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                    >
                      <CreditCard size={12} />
                      <span>سداد</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                    <span className="text-xs font-semibold text-slate-500">
                      عدد الكشوفات
                    </span>
                    <b className="text-sm font-black text-slate-800">
                      {visits.length}
                    </b>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                    <span className="text-xs font-semibold text-slate-500">
                      إجمالي التكلفة
                    </span>
                    <b className="text-sm font-black text-slate-900">
                      {totalCost.toLocaleString("ar-EG")} ج
                    </b>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-sky-50/60 p-3">
                    <span className="text-xs font-semibold text-sky-700">
                      إجمالي المدفوع
                    </span>
                    <b className="text-sm font-black text-sky-900">
                      {totalPaid.toLocaleString("ar-EG")} ج
                    </b>
                  </div>

                  <div
                    className={`flex items-center justify-between rounded-2xl border p-3 ${
                      totalRemaining > 0
                        ? "border-rose-200 bg-rose-50/70 text-rose-700"
                        : "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                    }`}
                  >
                    <span className="text-xs font-semibold">
                      المتبقي على المريض
                    </span>
                    <b className="text-sm font-black">
                      {totalRemaining.toLocaleString("ar-EG")} ج
                    </b>
                  </div>

                  {totalRemaining > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDebtAmount(totalRemaining);
                        setShowDebtModal(true);
                      }}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
                      style={{ background: SIGNATURE_GRADIENT }}
                    >
                      <CheckCircle2 size={14} />
                      <span>تسجيل دفعة سداد للمتبقي</span>
                    </button>
                  )}
                </div>
              </motion.div>

              {/* Panel 2: General Medical Notes */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm shadow-slate-200/50 backdrop-blur-md"
              >
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <FileText className="h-4 w-4 text-sky-600" />
                    <span>الملاحظات الطبية العامة</span>
                  </div>
                  {!editingNotes &&
                    (admin?.username === "docpoint" ||
                      admin?.role === "doctor" ||
                      admin?.role === "developer") && (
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
                      placeholder="اكتب الملاحظات الطبية، الحساسية، الأمراض المزمنة..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                      rows={4}
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={loadingAction}
                        className="flex-1 rounded-xl py-2 text-xs font-bold text-white shadow-sm transition active:scale-95"
                        style={{ background: SIGNATURE_GRADIENT }}
                      >
                        {loadingAction ? (
                          <RefreshCw
                            size={13}
                            className="animate-spin mx-auto"
                          />
                        ) : (
                          "حفظ التعديل"
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNotes(false)}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                      >
                        إلغاء
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-600">
                    {patient.medicalNotes ||
                      "لا توجد ملاحظات طبية عامة مسجلة في ملف المريض حتى الآن."}
                  </p>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm shadow-slate-200/50 backdrop-blur-md"
              >
                <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3 text-xs font-bold text-slate-800">
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                  <span>بيانات التسجيل والاعتماد</span>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">سُجل بواسطة:</span>
                    <span className="font-bold text-slate-800">
                      {patient.createdBy?.name ||
                        patient.createdBy?.username ||
                        "سجل عام"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">تاريخ التسجيل:</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(patient.createdAt).toLocaleDateString("ar-EG", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">الجنسية:</span>
                    <span className="font-semibold text-slate-700">
                      {patient.nationality || "مصري"}
                    </span>
                  </div>
                </div>
              </motion.div>
            </aside>
          )}

          {/* ════════════ Right Column (Active Tab Content) ════════════ */}
          <div
            className={`space-y-6 ${
              activeTab === "dental_chart" && isDentalExpanded
                ? "lg:col-span-3"
                : "lg:col-span-2"
            }`}
          >
            {/* ── TAB 1: VISITS TIMELINE ── */}
            {activeTab === "timeline" && (
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm shadow-slate-200/50 backdrop-blur-md"
              >
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2 font-black text-slate-900">
                    <Clock className="h-5 w-5 text-sky-600" />
                    <span>السجل الطبي وتاريخ الزيارات ({visits.length})</span>
                  </div>

                  {visits.length > 0 && (
                    <div className="relative min-w-[200px]">
                      <Search
                        size={14}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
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
                  <div className="space-y-4">
                    <div className="relative space-y-6 border-r-2 border-sky-100 pr-5 mr-2">
                      {filteredVisits.map((visit) => {
                        const cost = Number(visit.cost ?? visit.amount ?? 0);
                        const paid = Number(visit.amount || 0);
                        const remaining = Math.max(0, cost - paid);

                        return (
                          <motion.div
                            key={visit._id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5 transition hover:border-sky-200 hover:bg-white hover:shadow-xs"
                          >
                            <div className="absolute -right-[27px] top-6 h-3.5 w-3.5 rounded-full border-2 border-white bg-sky-600 shadow-2xs" />

                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="text-sm font-black text-slate-900">
                                    {visit.title}
                                  </h4>
                                  {(admin?.username === "docpoint" ||
                                    admin?.role === "doctor" ||
                                    admin?.role === "developer") && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const parsedCost = Number(cost) || 0;
                                        const parsedPaid = Number(paid) || 0;

                                        // ضبط المدفوع بحيث لا يتجاوز التكلفة الإجمالية نهائياً
                                        const validAmount =
                                          parsedCost > 0
                                            ? Math.min(parsedPaid, parsedCost)
                                            : parsedPaid;

                                        setEditingVisit({
                                          ...visit,
                                          cost: cost,
                                          amount: validAmount,
                                          diagnosis:
                                            visit.diagnosis ||
                                            visit.notes ||
                                            "",
                                          treatmentPlan:
                                            visit.treatmentPlan || "",
                                          clinicalNotes:
                                            visit.clinicalNotes || "",
                                          financialNotes:
                                            visit.financialNotes || "",
                                        });
                                      }}
                                      className="rounded-lg p-1 text-slate-400 hover:bg-sky-50 hover:text-sky-600 transition"
                                      title="تعديل تفاصيل الكشف والملاحظات"
                                    >
                                      <Edit3 size={14} />
                                    </button>
                                  )}
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                                  <span className="flex items-center gap-1 font-semibold text-slate-600">
                                    <Calendar
                                      size={12}
                                      className="text-sky-600"
                                    />
                                    {new Date(
                                      visit.visitDate || visit.createdAt,
                                    ).toLocaleDateString("ar-EG", {
                                      weekday: "long",
                                      day: "numeric",
                                      month: "long",
                                      year: "numeric",
                                    })}
                                  </span>
                                  {visit.clinic?.name && (
                                    <span className="flex items-center gap-1 font-medium text-slate-500">
                                      <Building2
                                        size={12}
                                        className="text-sky-600"
                                      />
                                      {visit.clinic.name}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 shadow-2xs">
                                  السعر: {cost.toLocaleString("ar-EG")} ج
                                </span>
                                <span className="rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 font-bold text-sky-900">
                                  المدفوع: {paid.toLocaleString("ar-EG")} ج
                                </span>
                                {remaining > 0 ? (
                                  <span className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 font-bold text-rose-600">
                                    المتبقي: {remaining.toLocaleString("ar-EG")}{" "}
                                    ج
                                  </span>
                                ) : (
                                  <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                                    مسدد بالكامل
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                              <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3 text-slate-700">
                                <div className="flex items-center gap-1.5 font-bold text-sky-800 mb-1">
                                  <Stethoscope
                                    size={13}
                                    className="text-sky-600"
                                  />
                                  <span>التشخيص الطبي:</span>
                                </div>
                                <p className="leading-relaxed">
                                  {visit.diagnosis || visit.notes || (
                                    <span className="text-slate-400 italic">
                                      لم يُسجل تشخيص
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3 text-slate-700">
                                <div className="flex items-center gap-1.5 font-bold text-indigo-800 mb-1">
                                  <FileText
                                    size={13}
                                    className="text-indigo-600"
                                  />
                                  <span>العلاج والوصفة:</span>
                                </div>
                                <p className="leading-relaxed">
                                  {visit.treatmentPlan || (
                                    <span className="text-slate-400 italic">
                                      لا توجد وصفة مسجلة
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-slate-700">
                                <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                                  <Edit3 size={13} className="text-slate-600" />
                                  <span>ملاحظات طبية خاصة:</span>
                                </div>
                                <p className="leading-relaxed">
                                  {visit.clinicalNotes || (
                                    <span className="text-slate-400 italic">
                                      لا توجد ملاحظات خاصة
                                    </span>
                                  )}
                                </p>
                              </div>

                              {visit.financialNotes && (
                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 text-slate-700 md:col-span-3">
                                  <div className="flex items-center gap-1.5 font-bold text-emerald-800 mb-1">
                                    <BadgeDollarSign
                                      size={14}
                                      className="text-emerald-600"
                                    />
                                    <span>ملاحظات الحسابات والمال:</span>
                                  </div>
                                  <p className="leading-relaxed">
                                    {visit.financialNotes}
                                  </p>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="py-14 text-center text-xs text-slate-400">
                    <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    <p>
                      {visitSearch
                        ? `لا توجد نتائج تطابق بحثك عن "${visitSearch}".`
                        : "لا توجد زيارات مسجلة للمريض حتى الآن."}
                    </p>
                  </div>
                )}
              </motion.section>
            )}

            {/* ── TAB 2: TREATMENT PLANS SYSTEM ── */}
            {activeTab === "treatment_plan" && (
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 sm:p-7 shadow-sm shadow-slate-200/50 backdrop-blur-md space-y-6"
              >
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                      <ClipboardList className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">
                        الخطة العلاجية والمنهجية للمريض
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        إدارة الإجراءات الطبية المستقبلية، السن المستهدف،
                        ومتابعة مراحل إنجاز الجلسات
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlanIndex(null);
                      setPlanForm({
                        procedureName: "",
                        targetTooth: "عام",
                        targetTeeth: [],
                        estimatedCost: 0,
                        sessions: 1,
                        notes: "",
                        notesSpi: "",
                        status: "لم نصل",
                      });
                      setShowPlanModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-600 px-4 py-2.5 text-xs font-black text-white shadow-sm shadow-sky-600/30 hover:bg-sky-700 transition active:scale-95"
                  >
                    <Plus size={16} />
                    <span>إضافة إجراء خطة علاجي</span>
                  </button>
                </div>

                {/* Executive Progress & Metrics Card */}
                {treatmentPlans.length > 0 && (
                  <div className="rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-sky-50/30 to-slate-50 p-4 sm:p-5 shadow-2xs space-y-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-sky-600" />
                        <span className="text-xs font-black text-slate-800">
                          مستوى تقدم الخطة العلاجية للمريض:
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-sky-100 text-sky-800 px-3 py-0.5 text-xs font-black">
                          {treatmentPlanStats.percent}% إنجاز
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          ({treatmentPlanStats.completed} من{" "}
                          {treatmentPlanStats.total} إجراء)
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/80 p-0.5 shadow-inner">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${treatmentPlanStats.percent}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className="h-full rounded-full shadow-sm"
                        style={{
                          background:
                            "linear-gradient(90deg, rgb(14, 165, 233) 0%, rgb(16, 185, 129) 100%)",
                        }}
                      />
                    </div>

                    {/* Key Plan Metrics Grid */}
                    <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                      <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-2.5 shadow-2xs">
                        <span className="text-[10px] font-bold text-slate-400 block">
                          إجمالي الإجراءات
                        </span>
                        <b className="text-sm font-black text-slate-800">
                          {treatmentPlanStats.total}
                        </b>
                      </div>
                      <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-2.5 shadow-2xs">
                        <span className="text-[10px] font-bold text-emerald-700 block">
                          مكتمل (تم)
                        </span>
                        <b className="text-sm font-black text-emerald-800">
                          {treatmentPlanStats.completed}
                        </b>
                      </div>
                      <div className="rounded-2xl border border-sky-200/70 bg-sky-50/70 p-2.5 shadow-2xs">
                        <span className="text-[10px] font-bold text-sky-700 block">
                          جاري العمل
                        </span>
                        <b className="text-sm font-black text-sky-800">
                          {treatmentPlanStats.inProgress}
                        </b>
                      </div>
                    </div>
                  </div>
                )}

                {/* Plan Items List */}
                {treatmentPlans.length > 0 ? (
                  <div className="space-y-3">
                    {treatmentPlans.map((plan, index) => {
                      const targetTeethList =
                        Array.isArray(plan.targetTeeth) &&
                        plan.targetTeeth.length > 0
                          ? plan.targetTeeth
                              .map((t) => String(t).trim())
                              .filter(Boolean)
                          : plan.targetTooth && plan.targetTooth !== "عام"
                            ? [String(plan.targetTooth).trim()]
                            : [];

                      const isSpecificTooth = targetTeethList.length > 0;
                      const firstToothNum = isSpecificTooth
                        ? targetTeethList[0]
                        : null;

                      return (
                        <div
                          key={index}
                          className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 transition hover:bg-white hover:border-sky-300 hover:shadow-xs sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            {/* Tooth Graphic or General Badge */}
                            {isSpecificTooth ? (
                              <div className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs">
                                <AnatomicalTooth
                                  toothNumber={firstToothNum}
                                  status={plan.status || "لم نصل"}
                                  size="sm"
                                />
                                <span className="text-[10px] font-black text-sky-800 mt-0.5">
                                  #{firstToothNum}
                                  {targetTeethList.length > 1
                                    ? ` +${targetTeethList.length - 1}`
                                    : ""}
                                </span>
                              </div>
                            ) : (
                              <div className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 text-sky-700 shadow-2xs">
                                <Layers size={20} />
                                <span className="text-[9px] font-black mt-1">
                                  عام
                                </span>
                              </div>
                            )}

                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-black text-slate-900 text-sm truncate">
                                  {plan.procedureName}
                                </h4>

                                {isSpecificTooth ? (
                                  <div className="flex flex-wrap items-center gap-1">
                                    {targetTeethList.map((tNum) => (
                                      <span
                                        key={tNum}
                                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold"
                                      >
                                        <span>#{tNum}</span>
                                        <span className="opacity-75 font-medium">
                                          (
                                          {TOOTH_SHORT_NAMES[tNum] ||
                                            `سن ${tNum}`}
                                          )
                                        </span>
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                                    إجراء عام
                                  </span>
                                )}

                                {/* Status Badge */}
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                    plan.status === "تم"
                                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200/90"
                                      : plan.status === "نعمل عليه"
                                        ? "bg-sky-50 text-sky-800 border border-sky-200/90"
                                        : "bg-amber-50 text-amber-800 border border-amber-200/90"
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      plan.status === "تم"
                                        ? "bg-emerald-500"
                                        : plan.status === "نعمل عليه"
                                          ? "bg-sky-500 animate-pulse"
                                          : "bg-amber-500"
                                    }`}
                                  />
                                  {plan.status === "تم"
                                    ? "مكتمل"
                                    : plan.status || "لم نصل"}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                {plan.sessions > 1 && (
                                  <span>
                                    العدد المتوقع: {plan.sessions} جلسات
                                  </span>
                                )}
                              </div>
                              {plan.notes && (
                                <div className="mt-1.5 rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-1.5">
                                  <span className="text-[10px] font-black text-slate-400 block mb-0.5">
                                    ملاحظات عامة (notes):
                                  </span>
                                  <p className="text-[11px] text-slate-600 leading-relaxed">
                                    {plan.notes}
                                  </p>
                                </div>
                              )}
                              {plan.notesSpi &&
                                plan.notesSpi !== plan.notes && (
                                  <div className="mt-1.5 rounded-xl border border-violet-100 bg-violet-50/60 px-2.5 py-1.5">
                                    <span className="text-[10px] font-black text-violet-700 block mb-0.5">
                                      ملاحظات وتوصيات خاصة (notesSpi):
                                    </span>
                                    <p className="text-[11px] text-violet-900 leading-relaxed">
                                      {plan.notesSpi}
                                    </p>
                                  </div>
                                )}
                            </div>
                          </div>

                          {/* Actions & Status Badge Toggle */}
                          {(admin?.username === "docpoint" ||
                            admin?.role === "doctor" ||
                            admin?.role === "developer") && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPlanIndex(index);
                                  setPlanForm({
                                    procedureName: plan.procedureName || "",
                                    targetTooth: plan.targetTooth || "عام",
                                    targetTeeth: targetTeethList,
                                    estimatedCost: plan.estimatedCost || 0,
                                    sessions: plan.sessions || 1,
                                    notes: plan.notes || "",
                                    notesSpi: plan.notesSpi || plan.notes || "",
                                    status: plan.status || "لم نصل",
                                  });
                                  setShowPlanModal(true);
                                }}
                                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition"
                                title="تعديل تفاصيل الإجراء"
                              >
                                <Edit3 size={14} />
                              </button>

                              {confirmDeleteIndex === index ? (
                                <div className="flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2 py-1">
                                  <span className="text-[10px] font-black text-rose-700 whitespace-nowrap">
                                    حذف هذا الإجراء؟
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePlanItem(index)}
                                    className="rounded-lg bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white hover:bg-rose-700 transition"
                                  >
                                    نعم
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteIndex(null)}
                                    className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-black text-slate-600 hover:bg-slate-50 transition"
                                  >
                                    لا
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteIndex(index)}
                                  className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 transition"
                                  title="حذف من الخطة"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-14 text-center text-xs text-slate-400">
                    <ClipboardList className="mx-auto mb-2 h-10 w-10 text-slate-300" />
                    <p className="font-bold text-slate-600 text-sm">
                      لم يتم تسجيل خطة علاجية لهذا المريض حتى الآن.
                    </p>
                    <p className="mt-1">
                      يمكنك إضافة الإجراءات المطلوبة وربطها بأسنان المريض
                      لمتابعة حالة تنفيذ كل جلسة.
                    </p>
                  </div>
                )}
              </motion.section>
            )}

            {/* ── TAB 3: INTERACTIVE DENTAL ODONTOGRAM CHART (FDI 32 TEETH) ── */}
            {activeTab === "dental_chart" && (
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 sm:p-7 shadow-sm shadow-slate-200/50 backdrop-blur-md space-y-6"
              >
                {/* Header & Controls */}
                <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">
                        مخطط وخريطة الأسنان التشريحية (FDI Adult Dentition)
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        رسم تشريحي واقعي للأسنان (32 سن) — التيجان تلتقي عند خط
                        الإطباق والجذور تتجه للفك
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsDentalExpanded(!isDentalExpanded)}
                      className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition border ${
                        isDentalExpanded
                          ? "bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-600/30"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                      title={
                        isDentalExpanded
                          ? "استعادة العرض العادي"
                          : "توسيع المخطط على كامل الشاشة"
                      }
                    >
                      {isDentalExpanded ? (
                        <Minimize2 size={14} />
                      ) : (
                        <Maximize2 size={14} />
                      )}
                      <span>
                        {isDentalExpanded ? "عرض عادي" : "توسيع الشاشة"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Clinical Intelligence Stats Bar */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {/* Healthy */}
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3 shadow-2xs">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="h-3.5 w-3.5 rounded-full border border-slate-300 bg-white" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-slate-500 block truncate">
                        سليم (Normal)
                      </span>
                      <b className="text-base font-black text-slate-800">
                        {dentalStats.healthy}
                      </b>
                      <span className="text-[10px] text-slate-400 mr-1">
                        سن
                      </span>
                    </div>
                  </div>

                  {/* Planned */}
                  <div className="flex items-center gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/60 p-3 shadow-2xs">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
                      <span className="h-3.5 w-3.5 rounded-full bg-amber-500" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-amber-700 block truncate">
                        في الخطة (لم نصل)
                      </span>
                      <b className="text-base font-black text-amber-900">
                        {dentalStats.planned}
                      </b>
                      <span className="text-[10px] text-amber-600 mr-1">
                        سن
                      </span>
                    </div>
                  </div>

                  {/* In Progress */}
                  <div className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50/60 p-3 shadow-2xs">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 border border-sky-200">
                      <span className="h-3.5 w-3.5 rounded-full bg-sky-500 animate-pulse" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-sky-700 block truncate">
                        نعمل عليه (Active)
                      </span>
                      <b className="text-base font-black text-sky-900">
                        {dentalStats.inProgress}
                      </b>
                      <span className="text-[10px] text-sky-500 mr-1">سن</span>
                    </div>
                  </div>

                  {/* Completed */}
                  <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 shadow-2xs">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200">
                      <span className="h-3.5 w-3.5 rounded-full bg-emerald-500" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-emerald-700 block truncate">
                        تم العلاج (Done)
                      </span>
                      <b className="text-base font-black text-emerald-900">
                        {dentalStats.completed}
                      </b>
                      <span className="text-[10px] text-emerald-500 mr-1">
                        سن
                      </span>
                    </div>
                  </div>
                </div>

                {/* ODONTOGRAM ARCH CONTAINER */}
                <div className="overflow-x-auto pb-4 pt-1">
                  <div className="min-w-[760px] space-y-4">
                    {/* UPPER JAW (MAXILLA) */}
                    <div className="rounded-3xl border border-slate-200/90 bg-gradient-to-b from-slate-50/90 via-white to-slate-50/50 p-4 sm:p-5 shadow-xs">
                      {/* Header of Upper Jaw */}
                      <div className="mb-3 flex items-center justify-between px-2">
                        <span className="rounded-full bg-sky-100/80 text-sky-800 border border-sky-200 px-3 py-1 text-[11px] font-black">
                          الفك العلوي (Maxilla) — الأسنان 18 إلى 28
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          الجذور متجهة لأعلى ↑ والتيجان لأسفل عند خط الإطباق ↓
                        </span>
                      </div>

                      {/* Upper Jaw Quadrants 1 & 2 */}
                      <div className="flex items-stretch gap-2" dir="ltr">
                        {/* Quadrant 1 (Upper Right: 18 -> 11) */}
                        <div className="grid grid-cols-8 gap-1.5 flex-1">
                          {[18, 17, 16, 15, 14, 13, 12, 11].map((toothNum) => {
                            const computed = getToothComputedState(toothNum);
                            const toothData =
                              dentalChartData[toothNum] ||
                              dentalChartData[String(toothNum)] ||
                              {};
                            const st =
                              computed.status || toothData.status || "سليم";
                            const hasDetails = Boolean(
                              computed.procedures?.length > 0 ||
                              computed.notes ||
                              toothData.procedureName ||
                              toothData.notes,
                            );

                            let cardClass =
                              "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:shadow-xs";
                            let badgeClass =
                              "bg-slate-100 text-slate-600 border border-slate-200";
                            let statusChipClass =
                              "text-slate-500 bg-slate-50 border border-slate-200/60";

                            if (st === "لم نصل") {
                              cardClass =
                                "bg-red-50/70 border-red-200/90 text-red-950 shadow-2xs hover:border-red-400 hover:shadow-xs";
                              badgeClass =
                                "bg-red-100/90 text-red-800 border border-red-200";
                              statusChipClass =
                                "text-red-800 bg-red-100/70 border border-red-200/80";
                            } else if (st === "نعمل عليه") {
                              cardClass =
                                "bg-sky-50/70 border-sky-300 text-sky-950 shadow-2xs hover:border-sky-500 hover:shadow-xs";
                              badgeClass =
                                "bg-sky-100/90 text-sky-800 border border-sky-200";
                              statusChipClass =
                                "text-sky-800 bg-sky-100/70 border border-sky-200/80";
                            } else if (st === "تم") {
                              cardClass =
                                "bg-emerald-50/70 border-emerald-200/90 text-emerald-950 shadow-2xs hover:border-emerald-400 hover:shadow-xs";
                              badgeClass =
                                "bg-emerald-100/90 text-emerald-800 border border-emerald-200";
                              statusChipClass =
                                "text-emerald-800 bg-emerald-100/70 border border-emerald-200/80";
                            }

                            return (
                              <motion.button
                                key={toothNum}
                                type="button"
                                whileHover={{ y: -3, scale: 1.02 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => handleOpenToothDrawer(toothNum)}
                                className={`group relative flex flex-col items-center justify-between rounded-2xl border p-2 transition-all min-h-[110px] select-none ${cardClass}`}
                              >
                                {/* Top Row: Tooth Number & Indicator */}
                                <div className="w-full flex items-center justify-between text-[10px] font-black opacity-90 px-0.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md ${badgeClass}`}
                                  >
                                    #{toothNum}
                                  </span>
                                  {hasDetails && (
                                    <span
                                      className="flex h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white"
                                      title="يوجد تشخيص أو ملاحظات"
                                    />
                                  )}
                                </div>

                                {/* Anatomical Tooth SVG */}
                                <div className="my-1 flex items-center justify-center">
                                  <AnatomicalTooth
                                    toothNumber={toothNum}
                                    status={st}
                                    size="md"
                                  />
                                </div>

                                {/* Bottom Row: Arabic Short Name & Status Chip */}
                                <div className="w-full text-center mt-0.5">
                                  <span className="text-[10px] font-bold block truncate max-w-full text-slate-700">
                                    {TOOTH_SHORT_NAMES[toothNum] ||
                                      `سن ${toothNum}`}
                                  </span>
                                  <span
                                    className={`text-[9px] font-black mt-0.5 inline-block px-1.5 py-0.5 rounded-md truncate max-w-full ${statusChipClass}`}
                                  >
                                    {st}
                                  </span>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>

                        {/* Vertical Midline Marker */}
                        <div className="flex flex-col items-center justify-center px-1 text-slate-400 select-none">
                          <div className="h-full w-px border-r-2 border-dashed border-sky-300 my-1" />
                          <span className="text-[9px] font-black text-sky-700 bg-sky-50 px-1 py-1 rounded-md border border-sky-200 whitespace-nowrap writing-vertical-lr">
                            المنتصف
                          </span>
                          <div className="h-full w-px border-r-2 border-dashed border-sky-300 my-1" />
                        </div>

                        {/* Quadrant 2 (Upper Left: 21 -> 28) */}
                        <div className="grid grid-cols-8 gap-1.5 flex-1">
                          {[21, 22, 23, 24, 25, 26, 27, 28].map((toothNum) => {
                            const computed = getToothComputedState(toothNum);
                            const toothData =
                              dentalChartData[toothNum] ||
                              dentalChartData[String(toothNum)] ||
                              {};
                            const st =
                              computed.status || toothData.status || "سليم";
                            const hasDetails = Boolean(
                              computed.procedures?.length > 0 ||
                              computed.notes ||
                              toothData.procedureName ||
                              toothData.notes,
                            );

                            let cardClass =
                              "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:shadow-xs";
                            let badgeClass =
                              "bg-slate-100 text-slate-600 border border-slate-200";
                            let statusChipClass =
                              "text-slate-500 bg-slate-50 border border-slate-200/60";

                            if (st === "لم نصل") {
                              cardClass =
                                "bg-amber-50/70 border-amber-200/90 text-amber-950 shadow-2xs hover:border-amber-400 hover:shadow-xs";
                              badgeClass =
                                "bg-amber-100/90 text-amber-800 border border-amber-200";
                              statusChipClass =
                                "text-amber-800 bg-amber-100/70 border border-amber-200/80";
                            } else if (st === "نعمل عليه") {
                              cardClass =
                                "bg-sky-50/70 border-sky-300 text-sky-950 shadow-2xs hover:border-sky-500 hover:shadow-xs";
                              badgeClass =
                                "bg-sky-100/90 text-sky-800 border border-sky-200";
                              statusChipClass =
                                "text-sky-800 bg-sky-100/70 border border-sky-200/80";
                            } else if (st === "تم") {
                              cardClass =
                                "bg-emerald-50/70 border-emerald-200/90 text-emerald-950 shadow-2xs hover:border-emerald-400 hover:shadow-xs";
                              badgeClass =
                                "bg-emerald-100/90 text-emerald-800 border border-emerald-200";
                              statusChipClass =
                                "text-emerald-800 bg-emerald-100/70 border border-emerald-200/80";
                            }

                            return (
                              <motion.button
                                key={toothNum}
                                type="button"
                                whileHover={{ y: -3, scale: 1.02 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => handleOpenToothDrawer(toothNum)}
                                className={`group relative flex flex-col items-center justify-between rounded-2xl border p-2 transition-all min-h-[110px] select-none ${cardClass}`}
                              >
                                {/* Top Row */}
                                <div className="w-full flex items-center justify-between text-[10px] font-black opacity-90 px-0.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md ${badgeClass}`}
                                  >
                                    #{toothNum}
                                  </span>
                                  {hasDetails && (
                                    <span
                                      className="flex h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white"
                                      title="يوجد تشخيص أو ملاحظات"
                                    />
                                  )}
                                </div>

                                {/* Anatomical Tooth SVG */}
                                <div className="my-1 flex items-center justify-center">
                                  <AnatomicalTooth
                                    toothNumber={toothNum}
                                    status={st}
                                    size="md"
                                  />
                                </div>

                                {/* Bottom Row */}
                                <div className="w-full text-center mt-0.5">
                                  <span className="text-[10px] font-bold block truncate max-w-full text-slate-700">
                                    {TOOTH_SHORT_NAMES[toothNum] ||
                                      `سن ${toothNum}`}
                                  </span>
                                  <span
                                    className={`text-[9px] font-black mt-0.5 inline-block px-1.5 py-0.5 rounded-md truncate max-w-full ${statusChipClass}`}
                                  >
                                    {st}
                                  </span>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* OCCLUSAL BITE PLANE SEPARATOR */}
                    <div className="relative flex items-center justify-center my-3">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t-2 border-dashed border-sky-200" />
                      </div>
                      <div className="relative flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-5 py-1.5 text-xs font-black text-sky-800 shadow-2xs backdrop-blur-xs">
                        <Activity size={14} className="text-sky-600" />
                        <span>مستوى الإطباق السني — Occlusal Bite Plane</span>
                      </div>
                    </div>

                    {/* LOWER JAW (MANDIBLE) */}
                    <div className="rounded-3xl border border-slate-200/90 bg-gradient-to-b from-slate-50/50 via-white to-slate-50/90 p-4 sm:p-5 shadow-xs">
                      {/* Header of Lower Jaw */}
                      <div className="mb-3 flex items-center justify-between px-2">
                        <span className="rounded-full bg-sky-100/80 text-sky-800 border border-sky-200 px-3 py-1 text-[11px] font-black">
                          الفك السفلي (Mandible) — الأسنان 48 إلى 38
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          التيجان متجهة لأعلى عند خط الإطباق ↑ والجذور لأسفل ↓
                        </span>
                      </div>

                      {/* Lower Jaw Quadrants 4 & 3 */}
                      <div className="flex items-stretch gap-2" dir="ltr">
                        {/* Quadrant 4 (Lower Right: 48 -> 41) */}
                        <div className="grid grid-cols-8 gap-1.5 flex-1">
                          {[48, 47, 46, 45, 44, 43, 42, 41].map((toothNum) => {
                            const computed = getToothComputedState(toothNum);
                            const toothData =
                              dentalChartData[toothNum] ||
                              dentalChartData[String(toothNum)] ||
                              {};
                            const st =
                              computed.status || toothData.status || "سليم";
                            const hasDetails = Boolean(
                              computed.procedures?.length > 0 ||
                              computed.notes ||
                              toothData.procedureName ||
                              toothData.notes,
                            );

                            let cardClass =
                              "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:shadow-xs";
                            let badgeClass =
                              "bg-slate-100 text-slate-600 border border-slate-200";
                            let statusChipClass =
                              "text-slate-500 bg-slate-50 border border-slate-200/60";

                            if (st === "لم نصل") {
                              cardClass =
                                "bg-amber-50/70 border-amber-200/90 text-amber-950 shadow-2xs hover:border-amber-400 hover:shadow-xs";
                              badgeClass =
                                "bg-amber-100/90 text-amber-800 border border-amber-200";
                              statusChipClass =
                                "text-amber-800 bg-amber-100/70 border border-amber-200/80";
                            } else if (st === "نعمل عليه") {
                              cardClass =
                                "bg-sky-50/70 border-sky-300 text-sky-950 shadow-2xs hover:border-sky-500 hover:shadow-xs";
                              badgeClass =
                                "bg-sky-100/90 text-sky-800 border border-sky-200";
                              statusChipClass =
                                "text-sky-800 bg-sky-100/70 border border-sky-200/80";
                            } else if (st === "تم") {
                              cardClass =
                                "bg-emerald-50/70 border-emerald-200/90 text-emerald-950 shadow-2xs hover:border-emerald-400 hover:shadow-xs";
                              badgeClass =
                                "bg-emerald-100/90 text-emerald-800 border border-emerald-200";
                              statusChipClass =
                                "text-emerald-800 bg-emerald-100/70 border border-emerald-200/80";
                            }

                            return (
                              <motion.button
                                key={toothNum}
                                type="button"
                                whileHover={{ y: -3, scale: 1.02 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => handleOpenToothDrawer(toothNum)}
                                className={`group relative flex flex-col items-center justify-between rounded-2xl border p-2 transition-all min-h-[110px] select-none ${cardClass}`}
                              >
                                {/* Top Row */}
                                <div className="w-full flex items-center justify-between text-[10px] font-black opacity-90 px-0.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md ${badgeClass}`}
                                  >
                                    #{toothNum}
                                  </span>
                                  {hasDetails && (
                                    <span
                                      className="flex h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white"
                                      title="يوجد تشخيص أو ملاحظات"
                                    />
                                  )}
                                </div>

                                {/* Anatomical Tooth SVG */}
                                <div className="my-1 flex items-center justify-center">
                                  <AnatomicalTooth
                                    toothNumber={toothNum}
                                    status={st}
                                    size="md"
                                  />
                                </div>

                                {/* Bottom Row */}
                                <div className="w-full text-center mt-0.5">
                                  <span className="text-[10px] font-bold block truncate max-w-full text-slate-700">
                                    {TOOTH_SHORT_NAMES[toothNum] ||
                                      `سن ${toothNum}`}
                                  </span>
                                  <span
                                    className={`text-[9px] font-black mt-0.5 inline-block px-1.5 py-0.5 rounded-md truncate max-w-full ${statusChipClass}`}
                                  >
                                    {st}
                                  </span>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>

                        {/* Vertical Midline Marker */}
                        <div className="flex flex-col items-center justify-center px-1 text-slate-400 select-none">
                          <div className="h-full w-px border-r-2 border-dashed border-sky-300 my-1" />
                          <span className="text-[9px] font-black text-sky-700 bg-sky-50 px-1 py-1 rounded-md border border-sky-200 whitespace-nowrap writing-vertical-lr">
                            المنتصف
                          </span>
                          <div className="h-full w-px border-r-2 border-dashed border-sky-300 my-1" />
                        </div>

                        {/* Quadrant 3 (Lower Left: 31 -> 38) */}
                        <div className="grid grid-cols-8 gap-1.5 flex-1">
                          {[31, 32, 33, 34, 35, 36, 37, 38].map((toothNum) => {
                            const computed = getToothComputedState(toothNum);
                            const toothData =
                              dentalChartData[toothNum] ||
                              dentalChartData[String(toothNum)] ||
                              {};
                            const st =
                              computed.status || toothData.status || "سليم";
                            const hasDetails = Boolean(
                              computed.procedures?.length > 0 ||
                              computed.notes ||
                              toothData.procedureName ||
                              toothData.notes,
                            );

                            let cardClass =
                              "bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:shadow-xs";
                            let badgeClass =
                              "bg-slate-100 text-slate-600 border border-slate-200";
                            let statusChipClass =
                              "text-slate-500 bg-slate-50 border border-slate-200/60";

                            if (st === "لم نصل") {
                              cardClass =
                                "bg-amber-50/70 border-amber-200/90 text-amber-950 shadow-2xs hover:border-amber-400 hover:shadow-xs";
                              badgeClass =
                                "bg-amber-100/90 text-amber-800 border border-amber-200";
                              statusChipClass =
                                "text-amber-800 bg-amber-100/70 border border-amber-200/80";
                            } else if (st === "نعمل عليه") {
                              cardClass =
                                "bg-sky-50/70 border-sky-300 text-sky-950 shadow-2xs hover:border-sky-500 hover:shadow-xs";
                              badgeClass =
                                "bg-sky-100/90 text-sky-800 border border-sky-200";
                              statusChipClass =
                                "text-sky-800 bg-sky-100/70 border border-sky-200/80";
                            } else if (st === "تم") {
                              cardClass =
                                "bg-emerald-50/70 border-emerald-200/90 text-emerald-950 shadow-2xs hover:border-emerald-400 hover:shadow-xs";
                              badgeClass =
                                "bg-emerald-100/90 text-emerald-800 border border-emerald-200";
                              statusChipClass =
                                "text-emerald-800 bg-emerald-100/70 border border-emerald-200/80";
                            }

                            return (
                              <motion.button
                                key={toothNum}
                                type="button"
                                whileHover={{ y: -3, scale: 1.02 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => handleOpenToothDrawer(toothNum)}
                                className={`group relative flex flex-col items-center justify-between rounded-2xl border p-2 transition-all min-h-[110px] select-none ${cardClass}`}
                              >
                                {/* Top Row */}
                                <div className="w-full flex items-center justify-between text-[10px] font-black opacity-90 px-0.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md ${badgeClass}`}
                                  >
                                    #{toothNum}
                                  </span>
                                  {hasDetails && (
                                    <span
                                      className="flex h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white"
                                      title="يوجد تشخيص أو ملاحظات"
                                    />
                                  )}
                                </div>

                                {/* Anatomical Tooth SVG */}
                                <div className="my-1 flex items-center justify-center">
                                  <AnatomicalTooth
                                    toothNumber={toothNum}
                                    status={st}
                                    size="md"
                                  />
                                </div>

                                {/* Bottom Row */}
                                <div className="w-full text-center mt-0.5">
                                  <span className="text-[10px] font-bold block truncate max-w-full text-slate-700">
                                    {TOOTH_SHORT_NAMES[toothNum] ||
                                      `سن ${toothNum}`}
                                  </span>
                                  <span
                                    className={`text-[9px] font-black mt-0.5 inline-block px-1.5 py-0.5 rounded-md truncate max-w-full ${statusChipClass}`}
                                  >
                                    {st}
                                  </span>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.section>
            )}
          </div>
        </div>
      </div>

     {/* ── MODAL: TREATMENT PLAN ITEM FORM ── */}
<AnimatePresence>
  {showPlanModal && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
      <motion.form
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onSubmit={handleAddOrEditPlanItem}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-[28px] sm:rounded-[36px] border border-white/80 bg-white/95 p-5 sm:p-7 shadow-2xl shadow-slate-900/20 backdrop-blur-2xl antialiased text-slate-800 my-auto"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-xs"
              style={{ background: SIGNATURE_GRADIENT }}
            >
              <ClipboardList size={18} />
            </span>
            <div>
              <h4 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {editingPlanIndex !== null
                  ? "تعديل إجراء في الخطة العلاجية"
                  : "إضافة إجراء جديد للخطة العلاجية"}
              </h4>
              <span className="text-xs font-semibold text-slate-400 block mt-0.5">
                DocPoint Treatment Planner
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPlanModal(false)}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1 pl-1">
          {/* Procedure Name & Smart Presets */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-800 flex items-center justify-between">
              <span>
                اسم الإجراء الطبي <span className="text-rose-500">*</span>
              </span>
              <span className="text-[11px] font-normal text-slate-400">
                اختر من المقترحات أو اكتب يدوياً
              </span>
            </label>

            <input
              required
              value={planForm.procedureName}
              onChange={(e) =>
                setPlanForm({ ...planForm, procedureName: e.target.value })
              }
              placeholder="مثال: حشو عصب وإعادة بناء السن..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-bold text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-100"
            />

            {/* Quick Presets Pills */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PROCEDURE_PRESETS.map((preset, pIdx) => {
                const isSelected = planForm.procedureName === preset;
                return (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() =>
                      setPlanForm({ ...planForm, procedureName: preset })
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                        : "bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    + {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Tooth & Sessions & Status Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            {/* Target Tooth Selection Card */}
            <div className="md:col-span-6 rounded-2xl border border-slate-200/70 bg-slate-50/50 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800">
                  السن المستهدف (FDI Dentition)
                </label>
                {planForm.targetTooth && planForm.targetTooth !== "عام" && (
                  <span className="text-[11px] font-black text-sky-700 bg-sky-50 border border-sky-200/60 px-2 py-0.5 rounded-full">
                    {TOOTH_SHORT_NAMES[planForm.targetTooth] ||
                      `سن #${planForm.targetTooth}`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={planForm.targetTooth}
                  onChange={(e) => {
                    const val = e.target.value;
                    const teethArr = val !== "عام" ? [Number(val)] : [];
                    setPlanForm({
                      ...planForm,
                      targetTooth: val,
                      targetTeeth: teethArr,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 outline-none transition focus:border-sky-500"
                >
                  <option value="عام">إجراء عام (بدون سن محدد)</option>
                  {Object.keys(FDI_TEETH_NAMES).map((num) => (
                    <option key={num} value={num}>
                      #{num} — {FDI_TEETH_NAMES[num]}
                    </option>
                  ))}
                </select>

                {planForm.targetTooth && planForm.targetTooth !== "عام" && (
                  <div className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-1 shadow-2xs">
                    <AnatomicalTooth
                      toothNumber={planForm.targetTooth}
                      status={planForm.status}
                      size="xs"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Sessions */}
            <div className="md:col-span-3 rounded-2xl border border-slate-200/70 bg-slate-50/50 p-3.5 space-y-2">
              <label className="text-xs font-black text-slate-800 block">
                الجلسات المتوقعة
              </label>
              <input
                type="number"
                min="1"
                value={planForm.sessions}
                onChange={(e) =>
                  setPlanForm({
                    ...planForm,
                    sessions: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none transition focus:border-sky-500 text-center"
              />
            </div>

            {/* Execution Status */}
            <div className="md:col-span-3 rounded-2xl border border-slate-200/70 bg-slate-50/50 p-3.5 space-y-2">
              <label className="text-xs font-black text-slate-800 block">
                حالة التنفيذ
              </label>
              <select
                value={planForm.status}
                onChange={(e) =>
                  setPlanForm({ ...planForm, status: e.target.value })
                }
                className={`w-full rounded-xl border px-3 py-2.5 text-xs font-black outline-none transition ${
                  planForm.status === "تم"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                    : planForm.status === "نعمل عليه"
                    ? "bg-sky-50 text-sky-800 border-sky-300"
                    : "bg-amber-50 text-amber-800 border-amber-300"
                }`}
              >
                <option value="لم نصل">لم نصل (في الخطة)</option>
                <option value="نعمل عليه">نعمل عليه (جاري العمل)</option>
                <option value="تم">تم العلاج (مكتمل)</option>
              </select>
            </div>
          </div>

          {/* ── Wide Expanded Textareas (Two-Column Grid with Manual Resize) ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* ملاحظات عامة للإجراء */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 space-y-2 shadow-2xs flex flex-col">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                  <FileText size={15} className="text-sky-600" />
                  <span>ملاحظات عامة للإجراء (notes)</span>
                </label>
                <span className="text-[10px] font-bold text-slate-400">
                  قابلة للتوسيع ↕
                </span>
              </div>
              <textarea
                rows={6}
                value={planForm.notes || ""}
                onChange={(e) =>
                  setPlanForm({ ...planForm, notes: e.target.value })
                }
                placeholder="المواد المستخدمة، تاريخ الجلسة القادمة، تفاصيل التحضير، أي ملاحظات أخرى..."
                className="w-full min-h-[140px] resize-y rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-100"
              />
            </div>

            {/* توصيات خاصة ومستقلة */}
            <div className="rounded-3xl border border-purple-200/80 bg-white p-4 space-y-2 shadow-2xs flex flex-col">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-black text-purple-700">
                  <span className="h-2 w-2 rounded-full bg-purple-500" />
                  <span>توصيات خاصة ومستقلة (notesSpi)</span>
                </label>
                <span className="text-[10px] font-bold text-purple-400">
                  قابلة للتوسيع ↕
                </span>
              </div>
              <textarea
                rows={6}
                value={planForm.notesSpi || ""}
                onChange={(e) =>
                  setPlanForm({ ...planForm, notesSpi: e.target.value })
                }
                placeholder="توصيات الطبيب المستقلة، قياسات القنوات، مواصفات المعمل، قياسات الطربوش..."
                className="w-full min-h-[140px] resize-y rounded-2xl border border-purple-200/90 bg-purple-50/40 p-3.5 text-sm leading-relaxed text-slate-800 placeholder:text-purple-300 outline-none transition focus:border-purple-400 focus:bg-white focus:ring-2 focus:ring-purple-100"
              />
            </div>
          </div>
        </div>

        {/* ── Action Buttons ── */}
        <div className="flex items-center gap-3 pt-4 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => setShowPlanModal(false)}
            className="rounded-2xl border border-slate-200 bg-white px-6 py-2.5 text-xs font-black text-slate-700 hover:bg-slate-100 transition shadow-2xs"
          >
            إلغاء
          </button>

          <button
            type="submit"
            disabled={loadingAction}
            className="flex-1 rounded-2xl bg-slate-900 hover:bg-slate-800 py-3 text-xs font-black text-white shadow-sm transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loadingAction ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <Check size={16} />
            )}
            <span>
              {planForm.targetTooth && planForm.targetTooth !== "عام"
                ? "حفظ ومزامنة مع المخطط التشريحي"
                : "حفظ الإجراء في الخطة"}
            </span>
          </button>
        </div>
      </motion.form>
    </div>
  )}
</AnimatePresence>

      {/* ── MODAL / DRAWER: TOOTH INSPECTOR (FDI DENTAL CHART) ── */}
      <AnimatePresence>
        {selectedToothNum !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/40 backdrop-blur-xl transition-all">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-[32px] border border-white/80 bg-white/95 shadow-2xl shadow-slate-900/15 backdrop-blur-2xl overflow-hidden text-slate-800 antialiased"
            >
              {/* ── Apple-Grade Header with Frosted Treatment ── */}
              <div className="flex items-center justify-between border-b border-slate-100/80 bg-slate-50/70 px-5 py-4 sm:px-7 sm:py-4.5 shrink-0">
                <div className="flex items-center gap-3.5 sm:gap-4.5">
                  {/* Anatomical Tooth Preview Card */}
                  <div className="flex h-14 w-12 sm:h-16 sm:w-14 items-center justify-center rounded-2xl bg-white p-2 border border-slate-200/60 shadow-xs shadow-slate-200/50 shrink-0">
                    <AnatomicalTooth
                      toothNumber={selectedToothNum}
                      status={computedToothDrawerStatus}
                      size="md"
                    />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white tracking-wide">
                        FDI #{selectedToothNum}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-white border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-2xs">
                        {TOOTH_SHORT_NAMES[selectedToothNum] ||
                          `سن ${selectedToothNum}`}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          computedToothDrawerStatus === "تم"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                            : computedToothDrawerStatus === "نعمل عليه"
                              ? "bg-sky-50 text-sky-700 border border-sky-200/80"
                              : computedToothDrawerStatus === "لم نصل"
                                ? "bg-amber-50 text-amber-700 border border-amber-200/80"
                                : "bg-slate-100 text-slate-600 border border-slate-200/60"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            computedToothDrawerStatus === "تم"
                              ? "bg-emerald-500"
                              : computedToothDrawerStatus === "نعمل عليه"
                                ? "bg-sky-500 animate-pulse"
                                : computedToothDrawerStatus === "لم نصل"
                                  ? "bg-amber-500"
                                  : "bg-slate-400"
                          }`}
                        />
                        {computedToothDrawerStatus === "تم"
                          ? "مكتمل"
                          : computedToothDrawerStatus}
                      </span>
                    </div>

                    <h4 className="text-base sm:text-lg font-black text-slate-900 mt-1 tracking-tight">
                      {FDI_TEETH_NAMES[selectedToothNum] ||
                        `السن #${selectedToothNum}`}
                    </h4>

                    <span className="text-[11px] font-medium text-slate-400 block">
                      {selectedToothNum <= 18
                        ? "الفك العلوي — الربع الأول (Upper Right)"
                        : selectedToothNum <= 28
                          ? "الفك العلوي — الربع الثاني (Upper Left)"
                          : selectedToothNum <= 38
                            ? "الفك السفلي — الربع الثالث (Lower Left)"
                            : "الفك السفلي — الربع الرابع (Lower Right)"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedToothNum(null);
                    setShowResetConfirm(false);
                  }}
                  className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition active:scale-95 border border-transparent"
                >
                  <X size={18} />
                </button>
              </div>

              {/* ── Scrollable Body with Clean Contrast ── */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* ════ Left Column: Tooth Status & Notes ════ */}
                  <div className="lg:col-span-6 space-y-5">
                    {/* Status Selection Box */}
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/50 p-4 sm:p-5 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Activity size={14} className="text-sky-600" />
                          <span>حالة السن في المخطط:</span>
                        </label>
                        <span className="text-[10.5px] font-bold text-slate-400 bg-white border border-slate-200/60 px-2 py-0.5 rounded-full">
                          {linkedProceduresForSelectedTooth.length > 0
                            ? `${linkedProceduresForSelectedTooth.length} إجراء مرتبط`
                            : "تحديد يدوي"}
                        </span>
                      </div>

                      {linkedProceduresForSelectedTooth.length > 0 ? (
                        <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-700">
                              الحالة المحسوبة تلقائياً:
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-black shadow-2xs ${
                                computedToothDrawerStatus === "تم"
                                  ? "bg-emerald-600 text-white"
                                  : computedToothDrawerStatus === "نعمل عليه"
                                    ? "bg-sky-600 text-white"
                                    : "bg-amber-500 text-white"
                              }`}
                            >
                              {computedToothDrawerStatus === "تم"
                                ? "تم العلاج بالكامل"
                                : computedToothDrawerStatus}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                            {computedToothDrawerStatus === "تم"
                              ? "✓ جميع الإجراءات مكتملة، يظهر السن على الخريطة كمعالج."
                              : "• يمكنك تحديث حالة كل إجراء من القائمة. يكتمل السن عند إنجاز جميع الإجراءات."}
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            {
                              id: "سليم",
                              label: "سليم",
                              sub: "طبيعي وبحالة ممتازة",
                              active:
                                "bg-white border-slate-400 text-slate-900 ring-2 ring-slate-300 shadow-xs",
                              idle: "bg-white/80 border-slate-200/80 text-slate-600 hover:bg-white hover:border-slate-300",
                            },
                            {
                              id: "لم نصل",
                              label: "في الخطة",
                              sub: "مجدول بالانتظار",
                              active:
                                "bg-amber-50/80 border-amber-400 text-amber-900 ring-2 ring-amber-200 shadow-xs",
                              idle: "bg-white/80 border-slate-200/80 text-amber-700 hover:bg-amber-50/40",
                            },
                            {
                              id: "نعمل عليه",
                              label: "نعمل عليه",
                              sub: "جلسات جارية",
                              active:
                                "bg-sky-50/80 border-sky-400 text-sky-900 ring-2 ring-sky-200 shadow-xs",
                              idle: "bg-white/80 border-slate-200/80 text-sky-700 hover:bg-sky-50/40",
                            },
                            {
                              id: "تم",
                              label: "تم الانتهاء",
                              sub: "مكتمل وناجح",
                              active:
                                "bg-emerald-50/80 border-emerald-400 text-emerald-900 ring-2 ring-emerald-200 shadow-xs",
                              idle: "bg-white/80 border-slate-200/80 text-emerald-700 hover:bg-emerald-50/40",
                            },
                          ].map((st) => {
                            const isActive = toothDrawerStatus === st.id;
                            return (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => setToothDrawerStatus(st.id)}
                                className={`flex flex-col items-start p-3 rounded-xl border text-right transition-all duration-150 ${
                                  isActive ? st.active : st.idle
                                }`}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className="text-xs font-black">
                                    {st.label}
                                  </span>
                                  {isActive ? (
                                    <CheckCircle2
                                      size={14}
                                      className="text-current shrink-0"
                                    />
                                  ) : (
                                    <div className="w-3 h-3 rounded-full border border-slate-300 shrink-0" />
                                  )}
                                </div>
                                <span className="text-[10px] opacity-70 mt-0.5 font-medium">
                                  {st.sub}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Tooth-Level Clinical Notes */}
                    <div className="rounded-2xl border border-slate-200/70 bg-white p-4 sm:p-5 space-y-2.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <FileText size={14} className="text-sky-600" />
                          <span>
                            ملاحظات سريرية عامة للسن #{selectedToothNum}:
                          </span>
                        </label>

                        {toothDrawerNotes !== savedToothDrawerNotes && (
                          <button
                            type="button"
                            onClick={handleSaveToothNotes}
                            disabled={loadingAction}
                            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                          >
                            {loadingAction ? (
                              <RefreshCw size={11} className="animate-spin" />
                            ) : (
                              <Check size={12} />
                            )}
                            حفظ الملاحظة
                          </button>
                        )}
                      </div>

                      <textarea
                        rows={3}
                        value={toothDrawerNotes}
                        onChange={(e) => setToothDrawerNotes(e.target.value)}
                        placeholder={`سجل تشخيص السن #${selectedToothNum} أو ملاحظات الكشف...`}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 outline-none transition resize-none focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-100"
                      />
                    </div>
                  </div>

                  {/* ════ Right Column: Linked Procedures & New Action ════ */}
                  <div className="lg:col-span-6 space-y-5">
                    {/* Linked Procedures Section */}
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/50 p-4 sm:p-5 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                          <ClipboardList size={15} className="text-sky-600" />
                          <span>
                            الخطط المرتبطة (
                            {linkedProceduresForSelectedTooth.length}):
                          </span>
                        </div>
                      </div>

                      {linkedProceduresForSelectedTooth.length > 0 ? (
                        <div className="space-y-2.5">
                          {linkedProceduresForSelectedTooth.map(
                            ({ plan, index }) => {
                              const currentPlanStatus =
                                linkedPlansStatusMap[index] ||
                                plan.status ||
                                "لم نصل";
                              return (
                                <div
                                  key={index}
                                  className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs space-y-2.5"
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 text-slate-700 text-[10px] font-black shrink-0">
                                        {index + 1}
                                      </span>
                                      <span className="text-xs font-black text-slate-900 truncate">
                                        {plan.procedureName}
                                      </span>
                                    </div>

                                    {/* Status Toggle Segment */}
                                    <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-200/60 shrink-0 self-start sm:self-auto">
                                      {[
                                        {
                                          id: "لم نصل",
                                          label: "في الخطة",
                                          cls: "bg-amber-500 text-white shadow-2xs font-bold",
                                        },
                                        {
                                          id: "نعمل عليه",
                                          label: "نعمل عليه",
                                          cls: "bg-sky-600 text-white shadow-2xs font-bold",
                                        },
                                        {
                                          id: "تم",
                                          label: "تم",
                                          cls: "bg-emerald-600 text-white shadow-2xs font-bold",
                                        },
                                      ].map((stOpt) => {
                                        const isSelected =
                                          currentPlanStatus === stOpt.id;
                                        return (
                                          <button
                                            key={stOpt.id}
                                            type="button"
                                            onClick={() =>
                                              setLinkedPlansStatusMap(
                                                (prev) => ({
                                                  ...prev,
                                                  [index]: stOpt.id,
                                                }),
                                              )
                                            }
                                            className={`px-2 py-0.5 rounded-md text-[10.5px] transition-all ${
                                              isSelected
                                                ? stOpt.cls
                                                : "text-slate-500 hover:text-slate-800"
                                            }`}
                                          >
                                            {stOpt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Individual Procedure Notes */}
                                  <textarea
                                    rows={1}
                                    value={
                                      linkedPlansNotesSpiMap[index] ??
                                      plan.notesSpi ??
                                      plan.notes ??
                                      ""
                                    }
                                    onChange={(e) =>
                                      setLinkedPlansNotesSpiMap((prev) => ({
                                        ...prev,
                                        [index]: e.target.value,
                                      }))
                                    }
                                    placeholder={`ملاحظات خاصة بإجراء ${plan.procedureName}...`}
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50/40 p-2 text-[11px] outline-none focus:border-slate-400 focus:bg-white resize-none transition"
                                  />
                                </div>
                              );
                            },
                          )}
                        </div>
                      ) : (
                        <div className="py-5 text-center rounded-xl border border-dashed border-slate-200 bg-white/60">
                          <p className="text-xs font-semibold text-slate-500">
                            لا توجد إجراءات مجدولة لهذا السن.
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            أضف إجراءً أدناه لربطه بالسن تلقائياً.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Add New Procedure Form */}
                    <div className="rounded-2xl border border-slate-200/70 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Plus size={14} className="text-sky-600" />
                        <span>إضافة إجراء جديد لهذا السن:</span>
                      </label>

                      {/* Quick Presets */}
                      <div className="flex flex-wrap gap-1.5">
                        {TOOTH_PROCEDURE_PRESETS.map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setToothDrawerProcedure(preset)}
                            className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold transition ${
                              toothDrawerProcedure === preset
                                ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>

                      <input
                        value={toothDrawerProcedure}
                        onChange={(e) =>
                          setToothDrawerProcedure(e.target.value)
                        }
                        placeholder="اسم الإجراء (مثال: حشو عصب، طربوش زيركون...)"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs outline-none focus:border-slate-400 focus:bg-white transition"
                      />

                      {toothDrawerProcedure.trim() && (
                        <input
                          value={newProcedureNotesSpi}
                          onChange={(e) =>
                            setNewProcedureNotesSpi(e.target.value)
                          }
                          placeholder="توصيات خاصة بالإجراء الجديد..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/30 p-2.5 text-xs outline-none focus:border-slate-400 focus:bg-white transition"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Frosted Sticky Footer with Actions ── */}
              <div className="border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-7 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                {/* Secondary: Reset Tooth */}
                <div className="w-full sm:w-auto">
                  {showResetConfirm ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1"
                    >
                      <AlertCircle
                        size={14}
                        className="text-rose-600 shrink-0"
                      />
                      <span className="text-[11px] font-bold text-rose-800 whitespace-nowrap">
                        مسح بيانات السن #{selectedToothNum}؟
                      </span>
                      <button
                        type="button"
                        onClick={handleResetTooth}
                        disabled={loadingAction}
                        className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700 transition active:scale-95 disabled:opacity-50"
                      >
                        {loadingAction ? (
                          <RefreshCw size={11} className="animate-spin" />
                        ) : (
                          "مسح"
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowResetConfirm(false)}
                        className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition"
                      >
                        إلغاء
                      </button>
                    </motion.div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm(true)}
                      disabled={loadingAction}
                      className="w-full sm:w-auto rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      <Trash2 size={13} />
                      <span>إعادة ضبط السن</span>
                    </button>
                  )}
                </div>

                {/* Primary: Save & Close */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedToothNum(null);
                      setShowResetConfirm(false);
                    }}
                    className="flex-1 sm:flex-initial rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs"
                  >
                    إلغاء
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToothData}
                    disabled={loadingAction}
                    className="flex-1 sm:flex-initial rounded-full bg-slate-900 hover:bg-slate-800 px-5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {loadingAction ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : (
                      <Check size={14} />
                    )}
                    <span>
                      {toothDrawerProcedure.trim()
                        ? "حفظ ومزامنة الإجراء الجديد"
                        : "حفظ التعديلات"}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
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
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl md:p-7"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    <Edit3 size={15} />
                  </span>
                  <h3 className="text-sm font-black text-slate-900">
                    تعديل بيانات المريض
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPatient(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-600 transition"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    الاسم الكامل
                  </label>
                  <input
                    required
                    name="fullName"
                    defaultValue={patient.fullName}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    رقم الهاتف
                  </label>
                  <input
                    required
                    name="phone"
                    defaultValue={patient.phone}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    العمر
                  </label>
                  <input
                    required
                    min="0"
                    max="150"
                    type="number"
                    name="age"
                    defaultValue={patient.age}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    النوع / الجنس
                  </label>
                  <select
                    name="gender"
                    defaultValue={patient.gender}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  >
                    <option value="ذكر">ذكر</option>
                    <option value="أنثى">أنثى</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    الجنسية
                  </label>
                  <input
                    required
                    name="nationality"
                    defaultValue={patient.nationality}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    الرقم القومي
                  </label>
                  <input
                    name="nationalId"
                    defaultValue={patient.nationalId || ""}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    الفرع / العيادة
                  </label>
                  <select
                    name="clinic"
                    defaultValue={patient.clinic?._id || ""}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  >
                    {clinics.map((clinic) => (
                      <option key={clinic._id} value={clinic._id}>
                        {clinic.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-6 flex gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  disabled={loadingAction}
                  className="flex-1 rounded-2xl py-3 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
                  style={{ background: SIGNATURE_GRADIENT }}
                >
                  {loadingAction ? (
                    <RefreshCw size={14} className="animate-spin mx-auto" />
                  ) : (
                    "حفظ التعديلات"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPatient(false)}
                  className="rounded-2xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ── Modal: Pay Debt ── */}
      <AnimatePresence>
        {showDebtModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    <Receipt size={16} />
                  </span>
                  <h4 className="text-sm font-black text-slate-900">
                    سداد مديونية جلسات سابقة
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDebtModal(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-600 transition"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handlePayDebt} className="mt-4 space-y-4">
                <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
                  <span className="text-xs font-semibold text-slate-600 block">
                    إجمالي المبلغ المستحق على المريض:
                  </span>
                  <b className="mt-1 block text-2xl font-black text-rose-600">
                    {totalRemaining.toLocaleString("ar-EG")} ج.م
                  </b>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    المبلغ المراد سداده الآن (ج)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    max={totalRemaining}
                    value={debtAmount}
                    onChange={(e) => setDebtAmount(e.target.value)}
                    placeholder="أدخل المبلغ المدفوع..."
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="submit"
                    disabled={loadingAction}
                    className="flex-1 rounded-2xl py-3 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    {loadingAction ? (
                      <RefreshCw size={14} className="animate-spin mx-auto" />
                    ) : (
                      "تأكيد السداد وتحديث الكشوفات"
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDebtModal(false)}
                    className="rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Modal: Edit Visit ── */}
      <AnimatePresence>
        {editingVisit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    <Edit3 size={15} />
                  </span>
                  <h4 className="text-sm font-black text-slate-900">
                    تعديل تفاصيل الكشف والحسابات
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingVisit(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-600 transition"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleUpdateVisit} className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    عنوان الكشف
                  </label>
                  <input
                    required
                    value={editingVisit.title}
                    onChange={(e) =>
                      setEditingVisit({
                        ...editingVisit,
                        title: e.target.value,
                      })
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {/* السعر الإجمالي */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      السعر الإجمالي
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={editingVisit.cost}
                      onChange={(e) => {
                        const newCost = e.target.value;
                        const costNum = Number(newCost) || 0;
                        const currentAmount = Number(editingVisit.amount) || 0;

                        setEditingVisit({
                          ...editingVisit,
                          cost: newCost,
                          // إذا أصبح السعر الإجمالي الجديد أقل من المدفوع، يتم تقليل المدفوع تلقائياً
                          amount:
                            currentAmount > costNum
                              ? newCost
                              : editingVisit.amount,
                        });
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                    />
                  </div>

                  {/* المدفوع */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      المدفوع
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      max={editingVisit.cost || undefined}
                      value={editingVisit.amount}
                      onChange={(e) => {
                        const val = e.target.value;
                        const costNum = Number(editingVisit.cost) || 0;
                        const amountNum = Number(val) || 0;

                        // إذا كانت القيمة المدخلة أكبر من الإجمالي، يتم تثبيتها على الإجمالي
                        const finalAmount =
                          val !== "" && amountNum > costNum
                            ? editingVisit.cost
                            : val;

                        setEditingVisit({
                          ...editingVisit,
                          amount: finalAmount,
                        });
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                    />
                  </div>

                  {/* المتبقي */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      المتبقي
                    </label>
                    <div className="flex h-[38px] items-center rounded-2xl bg-slate-100 px-3 text-xs font-bold text-rose-600">
                      {Math.max(
                        0,
                        (Number(editingVisit.cost) || 0) -
                          (Number(editingVisit.amount) || 0),
                      )}{" "}
                      ج
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-sky-800 block mb-1">
                      التشخيص الطبي
                    </label>
                    <textarea
                      rows={2}
                      value={editingVisit.diagnosis || ""}
                      onChange={(e) =>
                        setEditingVisit({
                          ...editingVisit,
                          diagnosis: e.target.value,
                        })
                      }
                      placeholder="التشخيص النهائي..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-sky-800 block mb-1">
                      العلاج والوصفة
                    </label>
                    <textarea
                      rows={2}
                      value={editingVisit.treatmentPlan || ""}
                      onChange={(e) =>
                        setEditingVisit({
                          ...editingVisit,
                          treatmentPlan: e.target.value,
                        })
                      }
                      placeholder="الأدوية والجرعات..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-sky-800 block mb-1">
                      ملاحظات طبية خاصة
                    </label>
                    <textarea
                      rows={2}
                      value={editingVisit.clinicalNotes || ""}
                      onChange={(e) =>
                        setEditingVisit({
                          ...editingVisit,
                          clinicalNotes: e.target.value,
                        })
                      }
                      placeholder="نتائج الفحص أو المتابعة..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-sky-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-emerald-800 flex items-center gap-1 mb-1">
                      <BadgeDollarSign size={13} className="text-emerald-600" />
                      <span>ملاحظات الحسابات والمال:</span>
                    </label>
                    <textarea
                      rows={2}
                      value={editingVisit.financialNotes || ""}
                      onChange={(e) =>
                        setEditingVisit({
                          ...editingVisit,
                          financialNotes: e.target.value,
                        })
                      }
                      placeholder="تفاصيل طريقة الدفع، الخصومات، أو مواعيد السداد..."
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="submit"
                    disabled={loadingAction}
                    className="flex-1 rounded-2xl py-3 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    {loadingAction ? (
                      <RefreshCw size={14} className="animate-spin mx-auto" />
                    ) : (
                      "حفظ التعديلات"
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingVisit(null)}
                    className="rounded-2xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
