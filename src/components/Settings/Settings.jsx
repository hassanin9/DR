import { useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  ShieldCheck,
  Plus,
  MapPin,
  Stethoscope,
  Phone,
  UserPlus,
  Sparkles,
  Check,
  AlertCircle,
  X,
  Pencil,
  Edit3,
  Loader2,
  Activity,
  Trash2,
  DollarSign,
  Bell,
  Clock,
  Mail,
  MessageSquare,
  Volume2,
  Save,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { api } from "../../api";
import { useAuth } from "../../AuthProvider";
import {
  isDocpointOrDoctor,
  isDocpointDoctor,
} from "../../utils/auth";

const SIGNATURE_GRADIENT =
  "linear-gradient(135deg, rgb(3, 105, 161) 0%, rgb(2, 132, 199) 50%, rgb(14, 165, 233) 100%)";

// Settings Tabs Configuration with explicit Role Access Guards
const ALL_SETTINGS_TABS = [
  {
    id: "clinic",
    label: "بيانات العيادة",
    icon: Building2,
    roles: ["developer", "docpoint", "doctor"],
  },
  {
    id: "notifications",
    label: "التنبيهات",
    icon: Bell,
    roles: ["developer", "docpoint", "doctor"],
  },
  {
    id: "admins",
    label: "إدارة المشرفين والصلاحيات",
    icon: ShieldCheck,
    roles: ["developer", "docpoint", "doctor"],
  },
];

// Custom Toast Hook
function useToast() {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 3600);
  }, []);

  const ToastContainer = () => (
    <div className="fixed bottom-6 left-6 z-50 pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-xl shadow-slate-900/10 backdrop-blur-2xl"
          >
            {toast.type === "success" ? (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-50 text-sky-600 border border-sky-100">
                <Check className="h-3.5 w-3.5" />
              </span>
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-50 text-rose-500 border border-rose-100">
                <AlertCircle className="h-3.5 w-3.5" />
              </span>
            )}
            <p className="text-xs font-bold text-slate-700">{toast.msg}</p>
            <button
              onClick={() => setToast(null)}
              className="mr-1.5 rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100"
            >
              <X className="h-3 w-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return { showToast, ToastContainer };
}

// Custom Confirmation Dialog Hook
function useConfirm() {
  const [dialogState, setDialogState] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "تأكيد",
    cancelText: "إلغاء",
    isDestructive: true,
    onConfirm: null,
  });

  const confirm = useCallback(
    ({
      title = "تأكيد الإجراء",
      message,
      confirmText = "تأكيد",
      cancelText = "إلغاء",
      isDestructive = true,
      onConfirm,
    }) => {
      setDialogState({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText,
        isDestructive,
        onConfirm,
      });
    },
    [],
  );

  const closeDialog = useCallback(() => {
    setDialogState((prev) => ({ ...prev, isOpen: false, onConfirm: null }));
  }, []);

  const handleConfirmAction = useCallback(() => {
    if (typeof dialogState.onConfirm === "function") {
      dialogState.onConfirm();
    }
    closeDialog();
  }, [dialogState.onConfirm, closeDialog]);

  const ConfirmDialog = useCallback(
    () => (
      <AnimatePresence>
        {dialogState.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDialog}
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-sm rounded-[28px] border border-white/80 bg-white/95 p-6 shadow-2xl shadow-slate-900/15 backdrop-blur-2xl"
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                    dialogState.isDestructive
                      ? "bg-rose-50 text-rose-600 border-rose-100"
                      : "bg-sky-50 text-sky-600 border-sky-100"
                  }`}
                >
                  {dialogState.isDestructive ? (
                    <Trash2 className="h-5 w-5" />
                  ) : (
                    <AlertCircle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {dialogState.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 font-medium">
                    {dialogState.message}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="flex-1 rounded-full border border-slate-200/80 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition active:scale-95 shadow-2xs"
                >
                  {dialogState.cancelText}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  style={
                    !dialogState.isDestructive
                      ? { background: SIGNATURE_GRADIENT }
                      : undefined
                  }
                  className={`flex-1 rounded-full py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95 ${
                    dialogState.isDestructive
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "hover:brightness-105"
                  }`}
                >
                  {dialogState.confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    ),
    [dialogState, closeDialog, handleConfirmAction],
  );

  return { confirm, ConfirmDialog };
}

// Toggle Switch Component
function Toggle({ checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
        checked ? "bg-sky-600" : "bg-slate-200"
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <motion.span
        className="inline-block h-5 w-5 rounded-full bg-white shadow-xs"
        initial={false}
        animate={{ x: checked ? -22 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
      />
    </button>
  );
}

export default function Settings() {
  const {
    admin: currentAdmin,
    effectiveRole,
    isDeveloper,
  } = useAuth();

  const [activeTab, setActiveTab] = useState("clinic");
  const [clinics, setClinics] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [checkupTypes, setCheckupTypes] = useState([]);
  const [loadingClinic, setLoadingClinic] = useState(false);
  const [loadingCheckup, setLoadingCheckup] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast, ToastContainer } = useToast();
  const { confirm, ConfirmDialog } = useConfirm();

  // Clinic Editing States
  const [editingClinic, setEditingClinic] = useState(null);
  const [showEditClinicModal, setShowEditClinicModal] = useState(false);
  const [loadingEditClinic, setLoadingEditClinic] = useState(false);
  const [editClinicForm, setEditClinicForm] = useState({
    name: "",
    location: "",
    specialty: "",
    phone: "",
    shiftStart: "16:00",
    shiftEnd: "22:00",
    casesPerHour: 4,
  });

  const visibleTabs = useMemo(() => {
    return ALL_SETTINGS_TABS.filter(
      (tab) => !tab.roles || tab.roles.includes(effectiveRole),
    );
  }, [effectiveRole]);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab(visibleTabs[0]?.id || "clinic");
    }
  }, [visibleTabs, activeTab]);

  const isDocpointDoctorUser = isDocpointDoctor(currentAdmin);
  const canEditOrDeleteAdmin = isDocpointDoctorUser;
  const canManageAdmins = isDocpointDoctorUser;

  // Notification Settings State
  const [notificationSettings, setNotificationSettings] = useState(() => {
    const saved = localStorage.getItem("clinic_notification_settings");
    return saved
      ? JSON.parse(saved)
      : {
          smsReminders: true,
          whatsappNotifications: true,
          audioAlerts: true,
          dailySummaryEmail: false,
          appointmentReminders: true,
          paymentReminders: true,
        };
  });

  const loadClinics = useCallback(async () => {
    try {
      const data = await api("/clinics");
      setClinics(data);
    } catch (err) {
      showToast(err.message || "فشل جلب العيادات", "error");
    }
  }, [showToast]);

  const loadCheckupTypes = useCallback(async () => {
    try {
      const data = await api("/checkup-types");
      setCheckupTypes(data);
    } catch (err) {
      showToast(err.message || "فشل جلب أنواع الكشف", "error");
    }
  }, [showToast]);

  const loadAdmins = useCallback(async () => {
    try {
      const data = await api("/admins");
      setAdmins(
        data.filter(
          (admin) =>
            isDeveloper ||
            (admin.role !== "developer" && admin.username !== "developer"),
        ),
      );
    } catch (err) {
      showToast(err.message || "فشل جلب المشرفين", "error");
    }
  }, [showToast, isDeveloper]);

  useEffect(() => {
    loadClinics();
    loadCheckupTypes();
    loadAdmins();
  }, [loadClinics, loadCheckupTypes, loadAdmins]);

  // Save Notification Settings
  const handleSaveNotificationSettings = () => {
    setIsSaving(true);
    setTimeout(() => {
      localStorage.setItem(
        "clinic_notification_settings",
        JSON.stringify(notificationSettings),
      );
      setIsSaving(false);
      showToast("تم حفظ إعدادات التنبيهات بنجاح");
    }, 400);
  };

  // Clinic Management (Add, Edit, Delete)
  const handleAddClinic = async (e) => {
    e.preventDefault();
    setLoadingClinic(true);
    const form = new FormData(e.currentTarget);
    try {
      await api("/clinics", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form)),
      });
      e.target.reset();
      showToast("تم تسجيل الفرع بنجاح");
      loadClinics();
    } catch (err) {
      showToast(err.message || "تعذر إضافة العيادة", "error");
    } finally {
      setLoadingClinic(false);
    }
  };

  const handleEditClinic = (clinic) => {
    setEditingClinic(clinic);
    setEditClinicForm({
      name: clinic.name || "",
      location: clinic.location || "",
      specialty: clinic.specialty || "",
      phone: clinic.phone || "",
      shiftStart: clinic.shiftStart || "16:00",
      shiftEnd: clinic.shiftEnd || "22:00",
      casesPerHour: clinic.casesPerHour || 4,
    });
    setShowEditClinicModal(true);
  };

  const handleUpdateClinicSubmit = async (e) => {
    e.preventDefault();
    if (!editingClinic?._id) return;
    setLoadingEditClinic(true);
    try {
      await api(`/clinics/${editingClinic._id}`, {
        method: "PUT",
        body: JSON.stringify(editClinicForm),
      });
      showToast("تم تحديث بيانات الفرع بنجاح");
      setShowEditClinicModal(false);
      setEditingClinic(null);
      loadClinics();
    } catch (err) {
      showToast(err.message || "تعذر تحديث بيانات الفرع", "error");
    } finally {
      setLoadingEditClinic(false);
    }
  };

  const handleDeleteClinic = (clinicId) => {
    const clinicToDelete = clinics.find((c) => c._id === clinicId);
    const clinicName = clinicToDelete?.name || "هذا الفرع";

    confirm({
      title: "تأكيد حذف الفرع",
      message: `هل أنت متأكد من رغبتك في حذف فرع (${clinicName})؟ سيتم حذف سجل الفرع ومواعيده المرتبطة.`,
      confirmText: "حذف الفرع",
      isDestructive: true,
      onConfirm: async () => {
        try {
          await api(`/clinics/${clinicId}`, { method: "DELETE" });
          setClinics((prev) => prev.filter((clinic) => clinic._id !== clinicId));
          showToast("تم حذف الفرع بنجاح");
        } catch (err) {
          showToast(err.message || "تعذر حذف الفرع", "error");
        }
      },
    });
  };

  // Checkup Types Management
  const handleAddCheckupType = async (e) => {
    e.preventDefault();
    setLoadingCheckup(true);
    const form = new FormData(e.currentTarget);
    try {
      await api("/checkup-types", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form)),
      });
      e.target.reset();
      showToast("تم إضافة نوع الكشف بنجاح");
      loadCheckupTypes();
    } catch (err) {
      showToast(err.message || "تعذر إضافة نوع الكشف", "error");
    } finally {
      setLoadingCheckup(false);
    }
  };

  const handleDeleteCheckupType = (id, name) => {
    confirm({
      title: "تأكيد حذف نوع الكشف",
      message: `هل أنت متأكد من حذف نوع الكشف (${name})؟`,
      confirmText: "حذف",
      isDestructive: true,
      onConfirm: async () => {
        try {
          await api(`/checkup-types/${id}`, { method: "DELETE" });
          showToast("تم حذف نوع الكشف بنجاح");
          loadCheckupTypes();
        } catch (err) {
          showToast(err.message || "تعذر حذف نوع الكشف", "error");
        }
      },
    });
  };

  // Admin Management with Strict Role Guards
  const handleAddAdmin = async (e) => {
    e.preventDefault();
    if (!canManageAdmins) {
      showToast("غير مصرح لك بإنشاء حسابات مشرفين جديدة", "error");
      return;
    }
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(form);

    if (!isDeveloper && data.role === "developer") {
      showToast("لا تملك الصلاحية لإنشاء حساب مطور تقني", "error");
      return;
    }

    try {
      await api("/admins", {
        method: "POST",
        body: JSON.stringify(data),
      });
      e.target.reset();
      showToast("تم إنشاء حساب المشرف بنجاح");
      loadAdmins();
    } catch (err) {
      showToast(err.message || "تعذر إنشاء الحساب", "error");
    }
  };

  const handleUpdateAdmin = async (e) => {
    e.preventDefault();
    if (!editingAdmin || !canEditOrDeleteAdmin) {
      showToast(
        "تعديل بيانات الحسابات متاح حصراً للحساب الرئيسي (Docpoint) برتبة doctor فقط",
        "error",
      );
      return;
    }
    try {
      await api(`/admins/${editingAdmin._id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: editingAdmin.name,
          username: editingAdmin.username,
          ...(editingAdmin.role ? { role: editingAdmin.role } : {}),
          ...(editingAdmin.password ? { password: editingAdmin.password } : {}),
        }),
      });
      showToast("تم تحديث بيانات المشرف");
      setEditingAdmin(null);
      loadAdmins();
    } catch (err) {
      showToast(err.message || "فشل حفظ التعديلات", "error");
    }
  };

  const handleDeleteAdmin = (admin) => {
    if (!canEditOrDeleteAdmin) {
      showToast(
        "حذف الحسابات متاح حصراً للحساب الرئيسي (Docpoint) برتبة doctor فقط",
        "error",
      );
      return;
    }
    if (admin.username?.toLowerCase() === "docpoint") {
      showToast("لا يمكن حذف حساب الإدارة الطبية (Docpoint)", "error");
      return;
    }
    if (admin.username === "developer" || admin.role === "developer") {
      showToast("لا يمكن حذف حساب المطور التقني (Developer)", "error");
      return;
    }

    confirm({
      title: "تأكيد حذف حساب المشرف",
      message: `هل أنت متأكد من رغبتك في حذف حساب (${admin.name})؟ لن يتمكن المستخدم من تسجيل الدخول بعد الآن.`,
      confirmText: "حذف الحساب",
      isDestructive: true,
      onConfirm: async () => {
        try {
          await api(`/admins/${admin._id}`, { method: "DELETE" });
          showToast("تم حذف الحساب بنجاح.");
          loadAdmins();
        } catch (err) {
          showToast(err.message || "تعذر حذف الحساب", "error");
        }
      },
    });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.06 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
  };

  if (!isDocpointOrDoctor(effectiveRole)) {
    return (
      <div
        className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center"
        dir="rtl"
      >
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mb-4">
          <ShieldAlert size={28} />
        </div>
        <h2 className="text-lg font-black text-slate-900 mb-1">
          غير مصرح بالدخول
        </h2>
        <p className="text-xs font-medium text-slate-400 max-w-sm">
          إعدادات العيادة متاحة حصراً للأطباء والمطورين (Doctor & Developer).
        </p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-slate-50/60 p-4 text-slate-800 md:p-8 antialiased"
      dir="rtl"
    >
      <ToastContainer />

      <motion.div
        className="mx-auto max-w-7xl space-y-5"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Apple-Grade Header with Frosted Treatment */}
        <motion.header
          variants={itemVariants}
          className="relative overflow-hidden rounded-[28px] border border-white/80 bg-white/80 p-6 shadow-xs backdrop-blur-2xl md:p-8"
        >
          <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/60 bg-sky-50/80 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                <Sparkles className="h-3 w-3 text-sky-600" />
                منظومة الضبط والتحكم
              </div>
              <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
                الإعدادات وإدارة النظام
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-400">
                تخصيص الفروع الطبية، أنواع الكشف، الإشعارات، والحسابات الإدارية
              </p>
            </div>
          </div>
        </motion.header>

        {/* Apple Segmented Tab Bar */}
        <motion.div
          variants={itemVariants}
          className="inline-flex p-1 rounded-2xl border border-slate-200/60 bg-slate-100/70 backdrop-blur-xl"
        >
          <div className="flex flex-wrap gap-1">
            {visibleTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 ${
                    isActive
                      ? "text-slate-900"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeSettingTab"
                      className="absolute inset-0 rounded-xl bg-white shadow-2xs border border-slate-200/50"
                      transition={{
                        type: "spring",
                        stiffness: 450,
                        damping: 35,
                      }}
                    />
                  )}
                  <Icon className="h-3.5 w-3.5 relative z-10" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Tab Content Panels */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* Section A: Clinic Tab (Medical & Clinic Operations) */}
            {activeTab === "clinic" && (
              <>
                {/* Add Clinic Card */}
                <div className="rounded-[28px] border border-white/80 bg-white/90 p-5 sm:p-7 shadow-xs backdrop-blur-xl space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                      <Plus className="h-4 w-4" />
                    </div>
                    <span>إضافة منشأة طبية جديدة</span>
                  </div>

                  <form
                    onSubmit={handleAddClinic}
                    className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4"
                  >
                    <div className="relative">
                      <Building2 className="absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        name="name"
                        placeholder="اسم العيادة / الفرع"
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 py-2.5 pr-10 pl-3.5 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                      />
                    </div>
                    <div className="relative">
                      <MapPin className="absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        name="location"
                        placeholder="الموقع / العنوان"
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 py-2.5 pr-10 pl-3.5 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                      />
                    </div>
                    <div className="relative">
                      <Stethoscope className="absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        name="specialty"
                        placeholder="التخصص الطبي"
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 py-2.5 pr-10 pl-3.5 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                      />
                    </div>
                    <div className="relative">
                      <Phone className="absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        name="phone"
                        placeholder="رقم التواصل"
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 py-2.5 pr-10 pl-3.5 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loadingClinic}
                      style={{ background: SIGNATURE_GRADIENT }}
                      className="md:col-span-2 lg:col-span-4 flex items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-95 disabled:opacity-50"
                    >
                      {loadingClinic ? (
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          <span>حفظ الفرع في المنظومة</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Clinics Grid */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold text-slate-400 tracking-wider">
                      الفروع المسجلة ({clinics.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                    {clinics.map((clinic) => (
                      <div
                        key={clinic._id}
                        className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white/90 p-5 shadow-xs transition-all duration-200 hover:border-slate-300 hover:shadow-sm"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700 border border-sky-100/60">
                              <Building2 className="h-4 w-4" />
                            </div>
                            {clinic.specialty && (
                              <span className="rounded-full bg-slate-100 border border-slate-200/60 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-700">
                                {clinic.specialty}
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-black text-slate-900 tracking-tight">
                            {clinic.name}
                          </h4>

                          <div className="space-y-1.5 text-xs text-slate-500 font-medium">
                            <p className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>{clinic.location}</span>
                            </p>
                            {clinic.phone && (
                              <p className="flex items-center gap-2">
                                <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span dir="ltr">{clinic.phone}</span>
                              </p>
                            )}
                            <p className="flex items-center gap-2">
                              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>
                                الدوام: {clinic.shiftStart || "16:00"} - {clinic.shiftEnd || "22:00"}
                              </span>
                            </p>
                            <p className="flex items-center gap-2">
                              <Activity className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>
                                السعة: {clinic.casesPerHour || 4} حالات / ساعة
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Card Actions */}
                        <div className="mt-4 flex items-center gap-2 border-t border-slate-100/80 pt-3">
                          <button
                            type="button"
                            onClick={() => handleEditClinic(clinic)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-slate-200/80 bg-white py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition active:scale-95 shadow-2xs"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>تعديل</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteClinic(clinic._id)}
                            className="inline-flex items-center justify-center gap-1 rounded-full border border-rose-100 bg-rose-50/70 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100 transition active:scale-95"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Checkup Types Section */}
                <div className="rounded-[28px] border border-white/80 bg-white/90 p-5 sm:p-7 shadow-xs backdrop-blur-xl space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                      <Activity className="h-4 w-4" />
                    </div>
                    <span>إضافة نوع كشف طبي</span>
                  </div>

                  <form
                    onSubmit={handleAddCheckupType}
                    className="flex flex-col gap-2.5 sm:flex-row"
                  >
                    <div className="relative flex-1">
                      <Stethoscope className="absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        required
                        name="name"
                        placeholder="نوع الكشف (مثال: كشف عام، استشارة، جراحة لثة)"
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 py-2.5 pr-10 pl-3.5 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loadingCheckup}
                      style={{ background: SIGNATURE_GRADIENT }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-95"
                    >
                      {loadingCheckup ? (
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          <span>إضافة</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Checkup Types List */}
                <div className="space-y-3">
                  <h3 className="text-[11px] font-bold text-slate-400 tracking-wider">
                    أنواع الكشف ({checkupTypes.length})
                  </h3>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {checkupTypes.map((type) => (
                      <div
                        key={type._id}
                        className="flex items-center justify-between rounded-2xl border border-white/80 bg-white/90 p-3.5 shadow-2xs transition hover:border-slate-300"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700 shrink-0">
                            <Activity className="h-3.5 w-3.5" />
                          </div>
                          <span className="font-bold text-slate-800 text-xs truncate">
                            {type.name}
                          </span>
                        </div>

                        <button
                          onClick={() =>
                            handleDeleteCheckupType(type._id, type.name)
                          }
                          className="rounded-full p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500 transition"
                          title="حذف"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Section: Notifications Tab */}
            {activeTab === "notifications" && (
              <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-xs backdrop-blur-xl space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      إعدادات التنبيهات الذكية
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400">
                      تخصيص الإشعارات والتذكيرات التلقائية للمرضى والإدارة
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100/80 rounded-2xl border border-slate-100 bg-slate-50/40 overflow-hidden">
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-slate-200/60 text-sky-600 shadow-2xs">
                        <MessageSquare className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          تذكيرات SMS
                        </p>
                        <p className="text-[11px] text-slate-400">
                          إرسال رسائل نصية للمرضى بمواعيدهم
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={notificationSettings.smsReminders}
                      onChange={(checked) =>
                        setNotificationSettings({
                          ...notificationSettings,
                          smsReminders: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-slate-200/60 text-emerald-600 shadow-2xs">
                        <Phone className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          إشعارات واتساب
                        </p>
                        <p className="text-[11px] text-slate-400">
                          تذكيرات وتحديثات عبر WhatsApp
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={notificationSettings.whatsappNotifications}
                      onChange={(checked) =>
                        setNotificationSettings({
                          ...notificationSettings,
                          whatsappNotifications: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-slate-200/60 text-amber-600 shadow-2xs">
                        <Volume2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          تنبيهات صوتية
                        </p>
                        <p className="text-[11px] text-slate-400">
                          تشغيل صوت فوري ناعم عند تسجيل الحجوزات
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={notificationSettings.audioAlerts}
                      onChange={(checked) =>
                        setNotificationSettings({
                          ...notificationSettings,
                          audioAlerts: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-slate-200/60 text-purple-600 shadow-2xs">
                        <Mail className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          ملخص يومي بالبريد
                        </p>
                        <p className="text-[11px] text-slate-400">
                          إرسال تقرير إحصائي موجز للإدارة
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={notificationSettings.dailySummaryEmail}
                      onChange={(checked) =>
                        setNotificationSettings({
                          ...notificationSettings,
                          dailySummaryEmail: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-slate-200/60 text-cyan-600 shadow-2xs">
                        <Clock className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          تذكيرات المواعيد
                        </p>
                        <p className="text-[11px] text-slate-400">
                          إشعار للمريض قبل الموعد بـ 24 ساعة
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={notificationSettings.appointmentReminders}
                      onChange={(checked) =>
                        setNotificationSettings({
                          ...notificationSettings,
                          appointmentReminders: checked,
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white border border-slate-200/60 text-rose-600 shadow-2xs">
                        <DollarSign className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          تذكيرات السداد
                        </p>
                        <p className="text-[11px] text-slate-400">
                          إشعار بالمستحقات والمديونيات المتبقية
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={notificationSettings.paymentReminders}
                      onChange={(checked) =>
                        setNotificationSettings({
                          ...notificationSettings,
                          paymentReminders: checked,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveNotificationSettings}
                    disabled={isSaving}
                    style={{ background: SIGNATURE_GRADIENT }}
                    className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-95 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>حفظ التعديلات</span>
                  </button>
                </div>
              </div>
            )}

            {/* Section B: Admins Tab (Staff & Permissions Management) */}
            {activeTab === "admins" && (
              <div className="rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-xs backdrop-blur-xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        إدارة حسابات المشرفين والصلاحيات
                      </h3>
                      <p className="text-[11px] font-medium text-slate-400">
                        التحكم في وصول المستخدمين وتعيين الرتب الطبية
                      </p>
                    </div>
                  </div>

                  {!canManageAdmins && (
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-500">
                      <Lock className="h-3 w-3" />
                      <span>صلاحية عرض فقط</span>
                    </div>
                  )}
                </div>

                {!canManageAdmins ? (
                  <div className="flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/50 p-4">
                    <Lock className="h-4 w-4 text-sky-700 mt-0.5 shrink-0" />
                    <p className="text-xs font-medium text-sky-900 leading-relaxed">
                      حسابك يملك صلاحية عرض فقط؛ تعديل المشرفين أو حذفهم متاح حصراً للحساب الإداري الرئيسي (Docpoint).
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={handleAddAdmin}
                    className="grid grid-cols-1 gap-2.5 md:grid-cols-5"
                  >
                    <input
                      required
                      name="name"
                      placeholder="اسم المشرف"
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                    />
                    <input
                      required
                      name="username"
                      placeholder="اسم المستخدم"
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                    />
                    <input
                      required
                      name="password"
                      type="password"
                      placeholder="كلمة المرور"
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 py-2 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-slate-400 focus:bg-white"
                    />
                    <select
                      name="role"
                      defaultValue="admin"
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 px-3 py-2 text-xs font-bold text-slate-800 outline-none transition focus:border-slate-400 focus:bg-white"
                    >
                      <option value="admin">مشرف عيادة (Admin)</option>
                      <option value="doctor">طبيب معالج (Doctor)</option>
                      {isDeveloper && (
                        <option value="developer">مطور تقني (Developer)</option>
                      )}
                    </select>

                    <button
                      type="submit"
                      style={{ background: SIGNATURE_GRADIENT }}
                      className="flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-95"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>إضافة مشرف</span>
                    </button>
                  </form>
                )}

                {/* Admins List */}
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white overflow-hidden shadow-2xs">
                  {admins.map((admin) => {
                    const isAdminDoctor =
                      admin.role === "doctor" || admin.username === "docpoint";
                    const isAdminDeveloper =
                      admin.username === "developer" ||
                      admin.role === "developer";

                    return (
                      <div
                        key={admin._id}
                        className="flex items-center justify-between p-3.5 transition hover:bg-slate-50/50"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-black ${
                              isAdminDeveloper
                                ? "border-purple-200 bg-purple-50 text-purple-700"
                                : isAdminDoctor
                                ? "border-sky-200 bg-sky-50 text-sky-700"
                                : "border-slate-200 bg-slate-100 text-slate-700"
                            }`}
                          >
                            {admin.name?.charAt(0) || "A"}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-900">
                                {admin.name}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[9.5px] font-black ${
                                  isAdminDeveloper
                                    ? "bg-purple-100 text-purple-800"
                                    : isAdminDoctor
                                    ? "bg-sky-100 text-sky-800"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {isAdminDeveloper
                                  ? "DEVELOPER"
                                  : isAdminDoctor
                                  ? "DOCTOR / DOCPOINT"
                                  : "ADMIN"}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-slate-400 font-mono">
                              @{admin.username}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {canManageAdmins && (
                            <>
                              {(!isAdminDeveloper || isDeveloper) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingAdmin({ ...admin, password: "" })
                                  }
                                  className="flex items-center gap-1 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition active:scale-95 shadow-2xs"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>تعديل</span>
                                </button>
                              )}

                              {admin.username?.toLowerCase() !== "docpoint" &&
                                !isAdminDeveloper && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAdmin(admin)}
                                    className="rounded-full border border-rose-100 bg-rose-50/70 px-3 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 transition active:scale-95"
                                  >
                                    حذف
                                  </button>
                                )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Edit Clinic Modal */}
      <AnimatePresence>
        {showEditClinicModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditClinicModal(false)}
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg rounded-[28px] border border-white/80 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <Edit3 className="h-4 w-4" />
                  </div>
                  <h4 className="font-black text-slate-900 text-sm">
                    تعديل بيانات المنشأة الطبية
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditClinicModal(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateClinicSubmit} className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    اسم العيادة / الفرع
                  </label>
                  <input
                    required
                    value={editClinicForm.name}
                    onChange={(e) =>
                      setEditClinicForm({
                        ...editClinicForm,
                        name: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      الموقع / العنوان
                    </label>
                    <input
                      required
                      value={editClinicForm.location}
                      onChange={(e) =>
                        setEditClinicForm({
                          ...editClinicForm,
                          location: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      التخصص الطبي
                    </label>
                    <input
                      value={editClinicForm.specialty}
                      onChange={(e) =>
                        setEditClinicForm({
                          ...editClinicForm,
                          specialty: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    رقم الهاتف والتواصل
                  </label>
                  <input
                    dir="ltr"
                    value={editClinicForm.phone}
                    onChange={(e) =>
                      setEditClinicForm({
                        ...editClinicForm,
                        phone: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white text-right"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      بداية الدوام
                    </label>
                    <select
                      value={
                        editClinicForm.shiftStart?.split(":")[0]
                          ? `${editClinicForm.shiftStart.split(":")[0].padStart(2, "0")}:00`
                          : "09:00"
                      }
                      onChange={(e) =>
                        setEditClinicForm({
                          ...editClinicForm,
                          shiftStart: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2 text-xs font-bold outline-none focus:border-slate-400 focus:bg-white"
                    >
                      {Array.from({ length: 24 }).map((_, i) => {
                        const h24 = String(i).padStart(2, "0");
                        const val = `${h24}:00`;
                        const period = i >= 12 ? "PM" : "AM";
                        const h12 = i === 0 ? 12 : i > 12 ? i - 12 : i;
                        return (
                          <option key={`start-${val}`} value={val}>
                            {String(h12).padStart(2, "0")}:00 {period}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      نهاية الدوام
                    </label>
                    <select
                      value={
                        editClinicForm.shiftEnd?.split(":")[0]
                          ? `${editClinicForm.shiftEnd.split(":")[0].padStart(2, "0")}:00`
                          : "22:00"
                      }
                      onChange={(e) =>
                        setEditClinicForm({
                          ...editClinicForm,
                          shiftEnd: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2 text-xs font-bold outline-none focus:border-slate-400 focus:bg-white"
                    >
                      {Array.from({ length: 24 }).map((_, i) => {
                        const h24 = String(i).padStart(2, "0");
                        const val = `${h24}:00`;
                        const period = i >= 12 ? "PM" : "AM";
                        const h12 = i === 0 ? 12 : i > 12 ? i - 12 : i;
                        return (
                          <option key={`end-${val}`} value={val}>
                            {String(h12).padStart(2, "0")}:00 {period}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      حالات / ساعة
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={editClinicForm.casesPerHour}
                      onChange={(e) =>
                        setEditClinicForm({
                          ...editClinicForm,
                          casesPerHour: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2 text-xs font-bold outline-none focus:border-slate-400 focus:bg-white text-center"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowEditClinicModal(false)}
                    className="flex-1 rounded-full border border-slate-200/80 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={loadingEditClinic}
                    style={{ background: SIGNATURE_GRADIENT }}
                    className="flex-1 rounded-full py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-95 disabled:opacity-50"
                  >
                    {loadingEditClinic ? (
                      <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                    ) : (
                      "حفظ التعديلات"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Admin Modal */}
      <AnimatePresence>
        {editingAdmin && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingAdmin(null)}
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-md rounded-[28px] border border-white/80 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h4 className="font-black text-slate-900 text-sm">
                  تعديل بيانات الحساب
                </h4>
                <button
                  onClick={() => setEditingAdmin(null)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateAdmin} className="space-y-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    الاسم
                  </label>
                  <input
                    value={editingAdmin.name}
                    onChange={(e) =>
                      setEditingAdmin({ ...editingAdmin, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    اسم المستخدم
                  </label>
                  <input
                    value={editingAdmin.username}
                    onChange={(e) =>
                      setEditingAdmin({
                        ...editingAdmin,
                        username: e.target.value,
                      })
                    }
                    disabled={
                      editingAdmin.username === "docpoint" ||
                      editingAdmin.username === "developer"
                    }
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white disabled:opacity-50"
                    required
                  />
                </div>

                {canManageAdmins &&
                  editingAdmin.username !== "docpoint" &&
                  editingAdmin.username !== "developer" && (
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        الرتبة والصلاحية
                      </label>
                      <select
                        value={editingAdmin.role || "admin"}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            role: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                      >
                        <option value="admin">مشرف عيادة (Admin)</option>
                        <option value="doctor">طبيب معالج (Doctor)</option>
                        {isDeveloper && (
                          <option value="developer">
                            مطور تقني (Developer)
                          </option>
                        )}
                      </select>
                    </div>
                  )}

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    كلمة مرور جديدة (اختياري)
                  </label>
                  <input
                    type="password"
                    value={editingAdmin.password || ""}
                    onChange={(e) =>
                      setEditingAdmin({
                        ...editingAdmin,
                        password: e.target.value,
                      })
                    }
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 text-xs font-bold text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingAdmin(null)}
                    className="flex-1 rounded-full border border-slate-200/80 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    style={{ background: SIGNATURE_GRADIENT }}
                    className="flex-1 rounded-full py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 active:scale-95"
                  >
                    حفظ التعديلات
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      <ConfirmDialog />
    </div>
  );
}