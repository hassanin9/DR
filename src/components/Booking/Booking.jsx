import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  User,
  Phone,
  Building2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Clock,
  ShieldCheck,
  Lock,
  LogOut,
  CalendarClock,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  ArrowRight,
  CalendarDays,
  ShieldAlert,
  Printer,
  QrCode,
  PhoneCall,
  CalendarCheck,
  HeartPulse,
  Activity,
  MapPin,
  Check,
  FileText,
  BadgeCheck,
  Stethoscope,
  Info,
} from "lucide-react";
import { api } from "../../api";
import { playSuccessSound } from "../../utils/audio";

/* ─── Signature Medical Blue Gradient ─── */
const SIGNATURE_GRADIENT =
  "linear-gradient(135deg, rgb(3, 105, 161) 0%, rgb(2, 132, 199) 50%, rgb(14, 165, 233) 100%)";

/* ─── Arabic Days of Week Constants (Saturday to Friday Cycle) ─── */
const DAYS_OF_WEEK = [
  { id: 6, label: "السبت", short: "سبت" },
  { id: 0, label: "الأحد", short: "أحد" },
  { id: 1, label: "الاثنين", short: "ثنين" },
  { id: 2, label: "الثلاثاء", short: "ثلاثاء" },
  { id: 3, label: "الأربعاء", short: "أربعاء" },
  { id: 4, label: "الخميس", short: "خميس" },
  { id: 5, label: "الجمعة", short: "جمعة" },
];

/* ─── Arabic Months Constants ─── */
const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

const EGYPTIAN_NATIONAL_ID_REGEX = /^[23]\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(0[1-4]|[1-3][1-9]|88)\d{5}$/;
const EGYPTIAN_PHONE_REGEX = /^(?:\+20|0020|20)?0?1[0125]\d{8}$/;

/* ─── Date & Time Helpers ─── */
const formatDateKey = (year, month, day) => {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
};

const toLocalDateOnly = (date = new Date()) => {
  return formatDateKey(date.getFullYear(), date.getMonth(), date.getDate());
};

const formatTime12 = (timeStr) => {
  if (!timeStr) return "";
  const [hStr, mStr] = timeStr.split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr || "0", 10);
  if (isNaN(h)) return timeStr;
  const period = h >= 12 ? "م" : "ص";
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
};

const getBookingRefCode = (bookingId) => {
  if (!bookingId) return "DOC-89A4-26";
  const clean = String(bookingId).toUpperCase();
  return `DOC-${clean.slice(-4)}-${clean.slice(0, 2)}`;
};

export default function Booking() {
  /* ─── Patient Session & Auth Portal State ─── */
  const [authenticatedPatient, setAuthenticatedPatient] = useState(() => {
    try {
      const cached = localStorage.getItem("docpoint_patient_session");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [authStep, setAuthStep] = useState(() =>
    authenticatedPatient ? "portal-dashboard" : "phone-step",
  );

  /* ─── Auth Form Input States ─── */
  const [phoneInput, setPhoneInput] = useState("");
  const [nationalIdInput, setNationalIdInput] = useState("");
  const [foundPatient, setFoundPatient] = useState(null);

  /* ─── New Patient Registration Inputs ─── */
  const [regFullName, setRegFullName] = useState("");
  const [regNationalId, setRegNationalId] = useState("");
  const [regConfirmNationalId, setRegConfirmNationalId] = useState("");
  const [regGender, setRegGender] = useState("ذكر");
  const [regAge, setRegAge] = useState(30);
  const [regNationality, setRegNationality] = useState("مصري");
  const [isDirectRegister, setIsDirectRegister] = useState(false);

  /* ─── Auth Load & Error States ─── */
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  /* ─── Dashboard & Booking Engine State ─── */
  const [clinics, setClinics] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [activeBooking, setActiveBooking] = useState(null);
  const [doctorName, setDoctorName] = useState("");

  /* ─── Booking Engine Calendar State ─── */
  const todayKey = useMemo(() => toLocalDateOnly(), []);
  const [selectedClinicId, setSelectedClinicId] = useState("");
  const [bookingDate, setBookingDate] = useState(todayKey);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");

  /* ─── Booking Actions State ─── */
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState("");

  /* ─── Reschedule / Cancel Modal State ─── */
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellingBooking, setCancellingBooking] = useState(false);

  const currentStepNumber = useMemo(() => {
    if (authStep === "phone-step") return 1;
    if (authStep === "login-step" || authStep === "register-step") return 2;
    return 3;
  }, [authStep]);

  const handleSaveSession = (patient) => {
    setAuthenticatedPatient(patient);
    try {
      localStorage.setItem("docpoint_patient_session", JSON.stringify(patient));
    } catch (e) {
      console.error("Failed to cache patient session:", e);
    }
    setAuthStep("portal-dashboard");
  };

  const handleLogout = () => {
    setAuthenticatedPatient(null);
    setFoundPatient(null);
    setActiveBooking(null);
    setPhoneInput("");
    setNationalIdInput("");
    try {
      localStorage.removeItem("docpoint_patient_session");
    } catch {}
    setAuthStep("phone-step");
  };

  const loadPortalData = async (patient = authenticatedPatient) => {
    try {
      const [cRes, aRes, doctorRes] = await Promise.all([
        api("/public/clinics", { showLoading: false })
          .catch(() => api("/clinics", { showLoading: false }))
          .catch(() => []),
        api("/appointments/available-slots", { showLoading: false })
          .catch(() => api("/appointments", { showLoading: false }))
          .catch(() => []),
        api("/public/doctor-name", { showLoading: false }).catch(() => null),
      ]);

      const loadedClinics = Array.isArray(cRes) ? cRes : cRes?.clinics || [];
      setClinics(loadedClinics);
      setAppointments(Array.isArray(aRes) ? aRes : []);
      setDoctorName(doctorRes?.name || "");

      if (loadedClinics.length > 0 && !selectedClinicId) {
        setSelectedClinicId(String(loadedClinics[0]._id));
      }

      if (patient) {
        const myBookingRes = await api(
          `/appointments/my-booking?patientId=${patient._id}&phone=${encodeURIComponent(patient.phone)}`,
          { showLoading: false },
        ).catch(() => ({ activeBooking: null }));

        if (myBookingRes?.activeBooking) {
          setActiveBooking(myBookingRes.activeBooking);
        } else {
          setActiveBooking(null);
        }
      }
    } catch (err) {
      console.error("Error loading patient portal data:", err);
    }
  };

  useEffect(() => {
    loadPortalData(authenticatedPatient);
  }, [authenticatedPatient]);

  const handleCheckPhone = async (e) => {
    e.preventDefault();
    setAuthError("");

    const cleanPhone = phoneInput.trim().replace(/\s+/g, "");
    if (!EGYPTIAN_PHONE_REGEX.test(cleanPhone)) {
      setAuthError("يرجى إدخال رقم هاتف مصري صحيح.");
      return;
    }

    setAuthLoading(true);
    try {
      const res = await api("/patients/check-phone", {
        method: "POST",
        body: JSON.stringify({ phone: cleanPhone }),
      });

      if (res.exists && res.patient) {
        setFoundPatient(res.patient);
        setAuthStep("login-step");
      } else {
        setIsDirectRegister(false);
        setRegFullName("");
        setRegNationalId("");
        setRegConfirmNationalId("");
        setRegNationality("مصري");
        setAuthStep("register-step");
      }
    } catch (err) {
      setAuthError(
        err.message || "تعذر التحقق من رقم الهاتف. يرجى المحاولة لاحقاً.",
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLoginNationalId = async (e) => {
    e.preventDefault();
    setAuthError("");

    const cleanNationalId = nationalIdInput.trim();
    if (!EGYPTIAN_NATIONAL_ID_REGEX.test(cleanNationalId)) {
      setAuthError("يرجى إدخال رقم قومي مصري صحيح.");
      return;
    }

    setAuthLoading(true);
    try {
      const res = await api("/patients/patient-login", {
        method: "POST",
        body: JSON.stringify({
          phone: phoneInput.trim(),
          nationalId: cleanNationalId,
        }),
      });

      if (res.success && res.patient) {
        playSuccessSound().catch(() => {});
        handleSaveSession(res.patient);
      }
    } catch (err) {
      setAuthError(err.message || "الرقم القومي غير مطابق للبيانات المسجلة.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    setAuthError("");

    const cleanPhone = phoneInput.trim().replace(/\s+/g, "");
    if (!EGYPTIAN_PHONE_REGEX.test(cleanPhone)) {
      setAuthError("يرجى إدخال رقم هاتف مصري صحيح.");
      return;
    }

    const nameWords = regFullName.trim().split(/\s+/).filter(Boolean);
    if (nameWords.length < 3) {
      setAuthError("يرجى كتابة الاسم ثلاثياً بالكامل (3 أسماء على الأقل).");
      return;
    }

    const cleanNId = regNationalId.trim();
    const cleanConfirmNId = regConfirmNationalId.trim();

    if (!EGYPTIAN_NATIONAL_ID_REGEX.test(cleanNId)) {
      setAuthError("الرقم القومي المصري غير صالح.");
      return;
    }

    if (cleanNId !== cleanConfirmNId) {
      setAuthError(
        "عفواً، الرقم القومي وتأكيد الرقم القومي غير متطابقين. يرجى المراجعة.",
      );
      return;
    }

    if (!regAge || Number(regAge) < 1 || Number(regAge) > 120) {
      setAuthError("يرجى إدخال سن صحيح بين 1 و 120 سنة.");
      return;
    }

    setAuthLoading(true);
    try {
      const res = await api("/patients/patient-register", {
        method: "POST",
        body: JSON.stringify({
          fullName: regFullName.trim(),
          phone: cleanPhone,
          nationalId: cleanNId,
          confirmNationalId: cleanConfirmNId,
          gender: regGender,
          age: Number(regAge) || 30,
          nationality: regNationality.trim() || "مصري",
          clinicId: selectedClinicId || undefined,
        }),
      });

      if (res.success && res.patient) {
        playSuccessSound().catch(() => {});
        handleSaveSession(res.patient);
      }
    } catch (err) {
      setAuthError(
        err.message || "تعذر تسجيل البيانات. يرجى المحاولة مرة أخرى.",
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const activeClinic = useMemo(() => {
    const found = clinics.find(
      (c) => String(c._id) === String(selectedClinicId),
    );
    return (
      found || {
        _id: "",
        name: "العيادة العامة",
        specialty: "طب عام واستشارات",
        location: "المركز الطبي الرئيسي",
        doctorName: "د. طبيب العيادة المناوب",
        workDays: [0, 1, 2, 3, 4, 6],
        shiftStart: "16:00",
        shiftEnd: "22:00",
        casesPerHour: 4,
      }
    );
  }, [clinics, selectedClinicId]);

  /* ─── Saturday-to-Friday Active Weekly Cycle Calculator ─── */
  const weeklyCycle = useMemo(() => {
    const todayObj = new Date();
    const todayKeyStr = formatDateKey(
      todayObj.getFullYear(),
      todayObj.getMonth(),
      todayObj.getDate(),
    );

    const dayOfWeek = todayObj.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    const diffToSaturday = (dayOfWeek + 1) % 7;

    const saturday = new Date(todayObj);
    saturday.setDate(todayObj.getDate() - diffToSaturday);
    saturday.setHours(0, 0, 0, 0);

    const friday = new Date(saturday);
    friday.setDate(saturday.getDate() + 6);
    const fridayKeyStr = formatDateKey(
      friday.getFullYear(),
      friday.getMonth(),
      friday.getDate(),
    );
    const saturdayKeyStr = formatDateKey(
      saturday.getFullYear(),
      saturday.getMonth(),
      saturday.getDate(),
    );

    const workDays = activeClinic.workDays || [0, 1, 2, 3, 4, 6];

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(saturday);
      d.setDate(saturday.getDate() + i);
      const dateStr = formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
      const dOfWeek = d.getDay();

      const isPast = dateStr < todayKeyStr;
      const isToday = dateStr === todayKeyStr;
      const isFutureLocked = dateStr > fridayKeyStr;
      const isWorkingDay = workDays.includes(dOfWeek);
      const isSelected = dateStr === bookingDate;

      const apptCount = appointments.filter((a) => {
        if (a.status === "ملغي") return false;
        const apptDate = new Date(a.appointmentAt);
        const apptDateStr = formatDateKey(
          apptDate.getFullYear(),
          apptDate.getMonth(),
          apptDate.getDate(),
        );
        if (apptDateStr !== dateStr) return false;
        if (selectedClinicId) {
          const cId =
            a.clinic?._id ||
            a.patient?.clinic?._id ||
            a.clinic ||
            a.patient?.clinic;
          if (cId && String(cId) !== String(selectedClinicId)) return false;
        }
        return true;
      }).length;

      const dayObj = DAYS_OF_WEEK.find((w) => w.id === dOfWeek);

      days.push({
        dateStr,
        dayNum: d.getDate(),
        monthName: ARABIC_MONTHS[d.getMonth()],
        dayLabel: dayObj?.label || "",
        dayShort: dayObj?.short || "",
        dayOfWeek: dOfWeek,
        isPast,
        isToday,
        isFutureLocked,
        isWorkingDay,
        isSelected,
        isDisabled: isPast || !isWorkingDay || isFutureLocked,
        apptCount,
      });
    }

    return {
      saturdayKeyStr,
      fridayKeyStr,
      todayKeyStr,
      saturdayDate: saturday,
      fridayDate: friday,
      days,
    };
  }, [todayKey, activeClinic, bookingDate, appointments, selectedClinicId]);

  /* Auto-select first available valid day in active week if current selection is invalid */
  useEffect(() => {
    if (weeklyCycle.days.length > 0) {
      const currentSelectedDay = weeklyCycle.days.find(
        (d) => d.dateStr === bookingDate,
      );
      if (!currentSelectedDay || currentSelectedDay.isDisabled) {
        const firstAvailable = weeklyCycle.days.find((d) => !d.isDisabled);
        if (firstAvailable) {
          setBookingDate(firstAvailable.dateStr);
        } else {
          setBookingDate(todayKey);
        }
      }
    }
  }, [weeklyCycle, bookingDate, todayKey]);

  const { hourBlocks, isOffDay, activeDayNames, isPastDate } = useMemo(() => {
    if (!bookingDate)
      return {
        hourBlocks: [],
        isOffDay: false,
        activeDayNames: "",
        isPastDate: false,
      };

    const isPast = bookingDate < todayKey;
    const isToday = bookingDate === todayKey;

    const dateObj = new Date(bookingDate + "T00:00:00");
    const dayOfWeek = dateObj.getDay();

    const workDays = activeClinic.workDays || [0, 1, 2, 3, 4, 6];
    const isOff = !workDays.includes(dayOfWeek);

    const activeNames = workDays
      .map((d) => DAYS_OF_WEEK.find((w) => w.id === d)?.label)
      .filter(Boolean)
      .join("، ");

    if (isOff) {
      return {
        hourBlocks: [],
        isOffDay: true,
        activeDayNames: activeNames,
        isPastDate: isPast,
      };
    }

    const shiftStart = activeClinic.shiftStart || "16:00";
    const shiftEnd = activeClinic.shiftEnd || "22:00";
    const casesPerHour = Math.max(1, activeClinic.casesPerHour || 4);

    const [startH] = shiftStart.split(":").map(Number);
    const [endH] = shiftEnd.split(":").map(Number);

    const dateAppts = appointments.filter((appt) => {
      if (appt.status === "ملغي") return false;
      const d = new Date(appt.appointmentAt);
      const apptDateStr = formatDateKey(
        d.getFullYear(),
        d.getMonth(),
        d.getDate(),
      );
      if (apptDateStr !== bookingDate) return false;

      const apptClinicId =
        appt.clinic?._id ||
        appt.patient?.clinic?._id ||
        appt.clinic ||
        appt.patient?.clinic;
      if (
        selectedClinicId &&
        apptClinicId &&
        String(apptClinicId) !== String(selectedClinicId)
      ) {
        return false;
      }
      return true;
    });

    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();

    const subSlotInterval = Math.floor(60 / casesPerHour);
    const blocks = [];

    for (let h = startH; h < endH; h++) {
      const windowStartStr = `${String(h).padStart(2, "0")}:00`;
      const windowEndStr = `${String(h + 1).padStart(2, "0")}:00`;

      const apptsInHour = dateAppts.filter((appt) => {
        const apptHour = new Date(appt.appointmentAt).getHours();
        return apptHour === h;
      });

      const bookedInHour = apptsInHour.length;
      const remaining = Math.max(0, casesPerHour - bookedInHour);
      const isFull = bookedInHour >= casesPerHour;

      const slots = [];

      for (let s = 0; s < casesPerHour; s++) {
        const startMins = Math.min(59, s * subSlotInterval);
        const endMins = Math.min(60, (s + 1) * subSlotInterval);
        const slotStart = `${String(h).padStart(2, "0")}:${String(startMins).padStart(2, "0")}`;
        const slotEnd = `${String(endMins === 60 ? h + 1 : h).padStart(2, "0")}:${String(
          endMins === 60 ? 0 : endMins,
        ).padStart(2, "0")}`;

        const conflictAppt = apptsInHour.find((appt) => {
          const m = new Date(appt.appointmentAt).getMinutes();
          return m >= startMins && m < endMins;
        });

        let isPastSlot = false;
        if (isToday) {
          if (
            h < currentHour ||
            (h === currentHour && startMins <= currentMin)
          ) {
            isPastSlot = true;
          }
        }

        const isConflict = !!conflictAppt;
        const isDisabled = isConflict || isPastSlot || isFull || isPast;

        slots.push({
          time: slotStart,
          endTime: slotEnd,
          label: `${formatTime12(slotStart)} - ${formatTime12(slotEnd)}`,
          isConflict,
          isPastSlot,
          isDisabled,
        });
      }

      blocks.push({
        hour: h,
        label: `${formatTime12(windowStartStr)} - ${formatTime12(windowEndStr)}`,
        bookedInHour,
        casesPerHour,
        remaining,
        isFull,
        slots,
      });
    }

    return {
      hourBlocks: blocks,
      isOffDay: false,
      activeDayNames: activeNames,
      isPastDate: isPast,
    };
  }, [bookingDate, activeClinic, appointments, selectedClinicId, todayKey]);

  useEffect(() => {
    if (!isOffDay && hourBlocks.length > 0) {
      let foundSlot = null;
      for (const block of hourBlocks) {
        const valid = block.slots.find((s) => !s.isDisabled);
        if (valid) {
          foundSlot = valid.time;
          break;
        }
      }
      if (foundSlot) {
        setSelectedTimeSlot(foundSlot);
      } else {
        setSelectedTimeSlot("");
      }
    } else {
      setSelectedTimeSlot("");
    }
  }, [bookingDate, selectedClinicId, isOffDay, hourBlocks]);

  const handleConfirmNewBooking = async (e) => {
    e.preventDefault();
    setBookingError("");

    if (!authenticatedPatient) return;

    if (isPastDate) {
      setBookingError(
        "لا يمكن اختيار تاريخ قديم. يرجى تحديد تاريخ اليوم أو يوم قادم.",
      );
      return;
    }

    if (isOffDay) {
      setBookingError(
        `العيادة مغلقة في هذا اليوم. أيام العمل المتاحة: (${activeDayNames}).`,
      );
      return;
    }

    if (!selectedTimeSlot) {
      setBookingError("يرجى اختيار توقيت متاح للحجز.");
      return;
    }

    const fullIsoDateTime = `${bookingDate}T${selectedTimeSlot}:00`;

    setSubmittingBooking(true);
    try {
      const payload = {
        fullName: authenticatedPatient.fullName,
        phone: authenticatedPatient.phone,
        clinicId:
          selectedClinicId || authenticatedPatient.clinic?._id || undefined,
        appointmentAt: fullIsoDateTime,
        notes: bookingNotes.trim(),
      };

      await api("/appointments/public-book", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      playSuccessSound().catch(() => {});
      setBookingSuccessMsg("تم تأكيد حجز الموعد بنجاح وإصدار التذكرة الرقمية!");
      setTimeout(() => setBookingSuccessMsg(""), 4000);

      setIsRescheduling(false);
      setBookingNotes("");
      await loadPortalData();
    } catch (err) {
      setBookingError(err.message || "تعذر تأكيد الحجز.");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleRescheduleBooking = async (e) => {
    e.preventDefault();
    setBookingError("");

    if (!activeBooking) return;

    if (isPastDate) {
      setBookingError(
        "لا يمكن اختيار تاريخ قديم. يرجى تحديد تاريخ اليوم أو يوم قادم.",
      );
      return;
    }

    if (isOffDay) {
      setBookingError(
        `العيادة مغلقة في هذا اليوم. أيام العمل المتاحة: (${activeDayNames}).`,
      );
      return;
    }

    if (!selectedTimeSlot) {
      setBookingError("يرجى اختيار توقيت متاح للحجز.");
      return;
    }

    const fullIsoDateTime = `${bookingDate}T${selectedTimeSlot}:00`;

    setSubmittingBooking(true);
    try {
      await api(`/appointments/${activeBooking._id}/reschedule`, {
        method: "PUT",
        body: JSON.stringify({
          appointmentAt: fullIsoDateTime,
          clinicId: selectedClinicId || activeBooking.clinic?._id,
        }),
      });

      playSuccessSound().catch(() => {});
      setBookingSuccessMsg("تمت إعادة جدولة موعدك بنجاح!");
      setTimeout(() => setBookingSuccessMsg(""), 4000);

      setIsRescheduling(false);
      await loadPortalData();
    } catch (err) {
      setBookingError(err.message || "تعذر إعادة الجدولة.");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!activeBooking) return;
    setCancellingBooking(true);
    try {
      await api(`/appointments/${activeBooking._id}/cancel-patient`, {
        method: "PUT",
      });

      playSuccessSound().catch(() => {});
      setShowCancelModal(false);
      setActiveBooking(null);
      await loadPortalData();
    } catch (err) {
      alert(err.message || "تعذر إلغاء الحجز.");
    } finally {
      setCancellingBooking(false);
    }
  };

  const handlePrintPass = () => {
    window.print();
  };

  return (
    <section
      className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8 text-slate-900"
      dir="rtl"
    >
      {/* ── Scoped Print Stylesheet for Official Digital Medical Pass ── */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #digital-booking-pass, #digital-booking-pass * { visibility: visible !important; }
          #digital-booking-pass {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            box-shadow: none !important;
            border: 1px solid #cbd5e1 !important;
            background: #ffffff !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Dynamic Ambient Background Blur Meshes - Light Medical Accents */}
      <div className="pointer-events-none fixed -left-28 -top-28 h-[22rem] w-[22rem] rounded-full bg-sky-200/50 blur-3xl no-print" />
      <div className="pointer-events-none fixed -right-28 bottom-10 h-[22rem] w-[22rem] rounded-full bg-indigo-100/60 blur-3xl no-print" />

      <div className="relative mx-auto max-w-5xl space-y-6">
        {/* ════════════ OFFICIAL DOCPOINT BRANDED HEADER ════════════ */}
       {/* ════════════ FIXED HEADER WITH LAYOUT PLACEHOLDER ════════════ */}
        <div className="relative w-full no-print">
          {/* 1. Header الفعلي المثبت مع أقصى ثبات وعزل Z-index */}
          <header className="fixed top-3 inset-x-3 sm:inset-x-6 mx-auto max-w-5xl z-40 flex items-center justify-between gap-2.5 sm:gap-4 rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white/95 px-3 py-2.5 sm:p-5 shadow-xl shadow-slate-200/40 backdrop-blur-xl transition-all duration-200 no-print">
  {/* الجانب الأيمن: اللوجو + اسم النظام */}
  <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
    <div className="relative shrink-0">
      <span
        className="flex h-10 w-10 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl text-white shadow-md sm:shadow-lg shadow-sky-600/30 transition-transform duration-200 hover:scale-105"
        style={{ background: SIGNATURE_GRADIENT }}
      >
        <HeartPulse size={20} className="sm:hidden animate-pulse" />
        <HeartPulse size={26} className="hidden sm:block animate-pulse" />
      </span>
      <span className="absolute -bottom-0.5 -left-0.5 sm:-bottom-1 sm:-left-1 flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white shadow-2xs">
        <Sparkles size={9} className="sm:hidden text-white" />
        <Sparkles size={11} className="hidden sm:block text-white" />
      </span>
    </div>

    <div>
      <div className="flex items-center gap-1.5 sm:gap-2">
        <h1 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 font-sans">
          DocPoint
        </h1>
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
          حجز فوري مباشر
        </span>
      </div>
      <p className="hidden sm:block mt-0.5 text-xs sm:text-sm font-semibold text-slate-500">
        المنظومة الطبية الذكية للحجوزات والمواعيد والبطاقة الرقمية
      </p>
    </div>
  </div>

  {/* الجانب الأيسر: اسم المستخدم + زر الخروج */}
  {authenticatedPatient ? (
    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
      {/* بطاقة اسم المستخدم: تظهر مضغوطة وأنيقة على الهاتف وكاملة على الشاشات الأكبر */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 rounded-xl sm:rounded-2xl min-w-0">
        <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-sky-100 text-sky-800 font-black text-xs">
          <User size={13} className="sm:hidden" />
          <User size={15} className="hidden sm:block" />
        </div>
        
        <div className="min-w-0 max-w-[100px] xs:max-w-[130px] sm:max-w-[180px]">
          <div className="flex items-center gap-1">
            <p className="text-[11px] sm:text-xs font-black text-slate-900 truncate">
              {authenticatedPatient.fullName}
            </p>
            <BadgeCheck size={12} className="text-sky-600 shrink-0" />
          </div>
          {/* رقم الهاتف يظهر فقط من الشاشات المتوسطة وما فوق لتوفير مساحة الهاتف */}
          <p
            dir="ltr"
            className="hidden sm:block text-[10px] text-slate-500 font-mono font-medium text-right truncate"
          >
            {authenticatedPatient.phone}
          </p>
        </div>
      </div>

      {/* زر تسجيل الخروج */}
      <button
        type="button"
        onClick={handleLogout}
        title="تسجيل الخروج من البوابة"
        className="inline-flex items-center gap-1 rounded-xl sm:rounded-2xl border border-rose-200/80 sm:border-slate-200 bg-rose-50/60 sm:bg-white px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-black text-rose-600 sm:text-slate-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition active:scale-95 shadow-2xs shrink-0"
      >
        <LogOut size={13} className="shrink-0" />
        <span className="hidden xs:inline">خروج</span>
      </button>
    </div>
  ) : (
    <div className="hidden lg:flex items-center gap-3">
      <div className="text-left text-xs text-slate-500">
        <span className="font-extrabold text-slate-800 block">
          خدمة المرضى 24/7
        </span>
        <span className="text-[10.5px]">تأكيد فوري وتحديث أسبوعي</span>
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 border border-sky-200 text-sky-700 font-bold">
        <Stethoscope size={20} />
      </div>
    </div>
  )}
</header>

          {/* 2. عنصر حجز المساحة غير المرئي (Spacer Placeholder) */}
          {/* يحجز مساحة الهيدر في تدفق الصفحة بدقة دون أي تداخل مع البانر أو البطاقات */}
          <div 
            aria-hidden="true" 
            className="invisible pointer-events-none select-none flex flex-col sm:flex-row gap-4 rounded-3xl p-4 sm:p-5 mb-2"
          >
            <div className="h-12 sm:h-14 w-full" />
          </div>
        </div>

        {/* ════════════ HERO BANNER (When guest / not logged in) ════════════ */}
        {!authenticatedPatient && (
          <div className="relative overflow-hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-white via-sky-50/40 to-slate-50 p-5 sm:p-7 shadow-sm no-print">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5 w-full">
              <div className="w-full max-w-none space-y-2.5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-600/10 border border-sky-200/60 px-3.5 py-1 text-xs font-black text-sky-900">
                    مرحباً بك في منصة DocPoint الطبية
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 leading-normal tracking-tight w-full">
                  احجز موعدك الطبي بكل دقة وسرعة وبدون انتظار
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed w-full">
                  حدد العيادة المطلوبة، واختر الموعد المناسب لجدولك في ثوانٍ،
                  واستلم تذكرتك الرقمية المعتمدة فوراً مع إمكانية التعديل
                  والإلغاء في أي وقت.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ════════════ 3-STEP ANIMATED PROGRESS BAR ════════════ */}
        {!authenticatedPatient && (
          <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-xl no-print">
            <div className="relative flex items-center justify-between">
              {/* Line Connector */}
              <div className="absolute left-6 right-6 top-1/2 -z-0 h-1 -translate-y-1/2 rounded-full bg-slate-200" />
              <div
                className="absolute right-6 top-1/2 -z-0 h-1 -translate-y-1/2 rounded-full transition-all duration-500"
                style={{
                  background: SIGNATURE_GRADIENT,
                  width:
                    currentStepNumber === 1
                      ? "0%"
                      : currentStepNumber === 2
                        ? "50%"
                        : "100%",
                }}
              />

              {/* Step 1 Pill */}
              <div className="relative z-10 flex flex-col items-center gap-1.5">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl text-xs font-black transition-all ${
                    currentStepNumber >= 1
                      ? "text-white shadow-md shadow-sky-600/20"
                      : "bg-slate-100 text-slate-400"
                  }`}
                  style={
                    currentStepNumber >= 1
                      ? { background: SIGNATURE_GRADIENT }
                      : {}
                  }
                >
                  <PhoneCall size={17} />
                </div>
                <span className="text-[11px] font-extrabold text-slate-800">
                  1. رقم الهاتف
                </span>
              </div>

              {/* Step 2 Pill */}
              <div className="relative z-10 flex flex-col items-center gap-1.5">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl text-xs font-black transition-all ${
                    currentStepNumber >= 2
                      ? "text-white shadow-md shadow-sky-600/20"
                      : "bg-slate-100 text-slate-400"
                  }`}
                  style={
                    currentStepNumber >= 2
                      ? { background: SIGNATURE_GRADIENT }
                      : {}
                  }
                >
                  {authStep === "register-step" ? (
                    <UserPlus size={17} />
                  ) : (
                    <ShieldCheck size={17} />
                  )}
                </div>
                <span className="text-[11px] font-extrabold text-slate-800">
                  2. تأكيد الهوية
                </span>
              </div>

              {/* Step 3 Pill */}
              <div className="relative z-10 flex flex-col items-center gap-1.5">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl text-xs font-black transition-all ${
                    currentStepNumber >= 3
                      ? "text-white shadow-md shadow-sky-600/20"
                      : "bg-slate-100 text-slate-400"
                  }`}
                  style={
                    currentStepNumber >= 3
                      ? { background: SIGNATURE_GRADIENT }
                      : {}
                  }
                >
                  <CalendarCheck size={17} />
                </div>
                <span className="text-[11px] font-extrabold text-slate-800">
                  3. حجز الموعد
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ════════════ GATEWAY 1: PHONE VERIFICATION STEP ════════════ */}
        {authStep === "phone-step" && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 sm:p-8 shadow-xl shadow-slate-200/50 backdrop-blur-xl no-print"
          >
            <div className="text-center space-y-2 mb-6">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 border border-sky-200 shadow-xs">
                <Phone size={26} />
              </div>
              <h2 className="text-xl font-black text-slate-900">
                التحقق من رقم الهاتف
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                أدخل رقم هاتفك المحمول للتحقق من ملفك الطبي المسجل بمنظومة
                DocPoint أو البدء في حجز موعد جديد
              </p>
            </div>

            {authError && (
              <div className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
                <AlertCircle size={16} className="shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleCheckPhone} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  رقم الهاتف المحمول <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone
                    size={16}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pr-10 pl-3 text-sm font-bold text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100 text-right"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  مثال: 01012345678 أو 011... (10 أرقام على الأقل)
                </p>
              </div>

              <button
                type="submit"
                disabled={authLoading || !phoneInput.trim()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-xs font-black text-white shadow-md shadow-sky-600/20 transition active:scale-95 disabled:opacity-40"
                style={{ background: SIGNATURE_GRADIENT }}
              >
                {authLoading ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    <span>جارٍ التحقق من الرقم...</span>
                  </>
                ) : (
                  <>
                    <span>متابعة للتحقق وحجز الموعد</span>
                    <ArrowRight size={15} className="rotate-180" />
                  </>
                )}
              </button>
            </form>

            {/* Secondary Direct Registration Entry Point */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-400 font-bold">
                  أو
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setAuthError("");
                setIsDirectRegister(true);
                setRegFullName("");
                setRegNationalId("");
                setRegConfirmNationalId("");
                setRegNationality("مصري");
                setRegGender("ذكر");
                setRegAge(30);
                setAuthStep("register-step");
              }}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50/80 text-xs font-extrabold text-sky-800 hover:bg-sky-100 transition active:scale-95 shadow-2xs"
            >
              <UserPlus size={16} className="text-sky-600" />
              <span>
                أول زيارة لك للمركز؟ سجل كمريض جديد مباشرة (ليس لدي حساب)
              </span>
            </button>
          </motion.div>
        )}

        {/* ════════════ GATEWAY 2A: EXISTING PATIENT LOGIN WITH NATIONAL ID ════════════ */}
        {authStep === "login-step" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 sm:p-8 shadow-xl shadow-slate-200/50 backdrop-blur-xl space-y-6 no-print"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 font-black text-sm">
                  <ShieldCheck size={26} />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    ملف مريض مسجل بمنظومة DocPoint
                  </span>
                  <h2 className="mt-1 text-base font-black text-slate-900">
                    أهلاً بك أستاذ/ة {foundPatient?.fullName || "المريض"}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAuthStep("phone-step")}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                تغيير الهاتف
              </button>
            </div>

            {authError && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
                <ShieldAlert size={16} className="shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLoginNationalId} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  أدخل الرقم القومي (لتأكيد الهوية){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="password"
                    required
                    maxLength={14}
                    value={nationalIdInput}
                    onChange={(e) =>
                      setNationalIdInput(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="أدخل الرقم القومي (14 رقماً)"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pr-10 pl-3 text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  حماية الخصوصية: الرقم القومي يُستخدم لمطابقة ملفك الطبي
                  بالمركز فقط.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAuthStep("phone-step")}
                  className="h-12 rounded-2xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  رجوع
                </button>

                <button
                  type="submit"
                  disabled={authLoading || !nationalIdInput.trim()}
                  className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-2xl text-xs font-black text-white shadow-md shadow-sky-600/20 transition active:scale-95 disabled:opacity-40"
                  style={{ background: SIGNATURE_GRADIENT }}
                >
                  {authLoading ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      <span>جارٍ تأكيد الهوية والدخول...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      <span>تأكيد الهوية والدخول إلى الحجز</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* ════════════ GATEWAY 2B: NEW PATIENT REGISTRATION FORM ════════════ */}
        {authStep === "register-step" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 sm:p-8 shadow-xl shadow-slate-200/50 backdrop-blur-xl space-y-5 no-print"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 border border-sky-200 font-black text-sm">
                  <UserPlus size={24} />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    {isDirectRegister
                      ? "تسجيل مريض جديد مباشرة"
                      : "إنشاء ملف مريض جديد"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isDirectRegister
                      ? "أهلاً بك! يرجى استكمال البيانات التالية لإنشاء ملف طبي جديد بمنظومة DocPoint"
                      : "رقم الهاتف غير مسجل مسبقاً. يرجى استكمال بيانات الملف الطبي الأولي"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAuthStep("phone-step")}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                رجوع للبداية
              </button>
            </div>

            {authError && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
                <ShieldAlert size={16} className="shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterPatient} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  رقم الهاتف المحمول <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone
                    size={15}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pr-9 pl-3 text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100 text-right"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  الاسم ثلاثي بالكامل <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User
                    size={15}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="مثال: أحمد مصطفى إبراهيم"
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pr-9 pl-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                  />
                </div>
                {regFullName.trim() &&
                  regFullName.trim().split(/\s+/).filter(Boolean).length <
                    3 && (
                    <p className="mt-1 text-[11px] font-bold text-amber-600">
                      يرجى كتابة الاسم ثلاثياً على الأقل (مثال: الاسم + اسم الأب
                      + اسم الجد).
                    </p>
                  )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    الرقم القومي (14 رقماً){" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={14}
                    value={regNationalId}
                    onChange={(e) =>
                      setRegNationalId(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="أدخل 14 رقماً"
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-mono font-bold text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    تأكيد الرقم القومي <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={14}
                    value={regConfirmNationalId}
                    onChange={(e) =>
                      setRegConfirmNationalId(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="أعد كتابة الرقم القومي"
                    className={`h-11 w-full rounded-2xl border px-3 text-xs font-mono font-bold outline-none transition ${
                      regConfirmNationalId &&
                      regNationalId !== regConfirmNationalId
                        ? "border-rose-300 bg-rose-50 text-rose-900"
                        : "border-slate-200 bg-slate-50/80 text-slate-800 focus:border-sky-500 focus:bg-white"
                    }`}
                  />
                </div>
              </div>

              {regConfirmNationalId &&
                regNationalId !== regConfirmNationalId && (
                  <p className="text-[11px] font-bold text-rose-600">
                    تنبيه: الرقم القومي وتأكيد الرقم القومي غير متطابقين.
                  </p>
                )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    النوع
                  </label>
                  <select
                    value={regGender}
                    onChange={(e) => setRegGender(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-bold text-slate-800 outline-none transition focus:border-sky-500"
                  >
                    <option value="ذكر">ذكر</option>
                    <option value="أنثى">أنثى</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    السن / العمر
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={regAge}
                    onChange={(e) => setRegAge(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-bold text-slate-800 outline-none transition focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    الجنسية
                  </label>
                  <input
                    type="text"
                    value={regNationality}
                    onChange={(e) => setRegNationality(e.target.value)}
                    placeholder="مصري"
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-bold text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
                  />
                </div>
              </div>

              {clinics.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    العيادة المستهدفة
                  </label>
                  <div className="relative">
                    <Building2
                      size={15}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <select
                      value={selectedClinicId}
                      onChange={(e) => setSelectedClinicId(e.target.value)}
                      className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pr-9 pl-3 text-xs font-bold text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
                    >
                      {clinics.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name} {c.specialty ? `— (${c.specialty})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAuthStep("phone-step")}
                  className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  disabled={
                    authLoading ||
                    !phoneInput.trim() ||
                    regFullName.trim().split(/\s+/).filter(Boolean).length <
                      3 ||
                    regNationalId.length !== 14 ||
                    regNationalId !== regConfirmNationalId
                  }
                  className="flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-2xl text-xs font-black text-white shadow-md shadow-sky-600/20 transition active:scale-95 disabled:opacity-40"
                  style={{ background: SIGNATURE_GRADIENT }}
                >
                  {authLoading ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      <span>جارٍ إنشاء الحساب والدخول...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      <span>إنشاء الحساب ومتابعة الحجز</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* ════════════ MAIN PORTAL DASHBOARD ════════════ */}
        {authStep === "portal-dashboard" && authenticatedPatient && (
          <div className="space-y-6">
            <AnimatePresence>
              {bookingSuccessMsg && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 shadow-sm no-print"
                >
                  <CheckCircle2
                    size={18}
                    className="text-emerald-600 shrink-0"
                  />
                  <span>{bookingSuccessMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ─────── CARD A: DIGITAL MEDICAL PASS (LUXURY BOARDING PASS TICKET) ─────── */}
            {activeBooking && !isRescheduling ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="overflow-hidden rounded-3xl border border-sky-200/90 bg-white shadow-2xl shadow-sky-100/60 backdrop-blur-xl"
              >
                <div id="digital-booking-pass" className="p-0">
                  {/* Top Header of Ticket */}
                  <div
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-6 text-white"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md shadow-xs">
                        <QrCode size={26} />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-sky-100 bg-white/15 px-2 py-0.5 rounded-md">
                            DOCPOINT MEDICAL DIGITAL PASS
                          </span>
                        
                        </div>
                        <h2 className="text-lg sm:text-xl font-black mt-1">
                          تذكرة الحجز الطبي الرقمية المؤكدة
                        </h2>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/25 border border-emerald-300/40 px-3.5 py-1 text-xs font-black text-white backdrop-blur-md">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>حجز مؤكد بالعيادة</span>
                      </span>
                    </div>
                  </div>

                  {/* Ticket Information Grid */}
                  <div className="p-6 sm:p-7 space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-5 text-xs">
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 block mb-1">
                          اسم المريض:
                        </span>
                        <p className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                          <User size={15} className="text-sky-600 shrink-0" />
                          <span>{authenticatedPatient.fullName}</span>
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-500 block mb-1">
                          رقم الهاتف:
                        </span>
                        <p
                          dir="ltr"
                          className="text-sm font-mono font-bold text-slate-900 text-right"
                        >
                          {authenticatedPatient.phone}
                        </p>
                      </div>

                     
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 block mb-1">
                          العيادة والتخصص:
                        </span>
                        <p className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                          <Building2
                            size={15}
                            className="text-sky-600 shrink-0"
                          />
                          <span>
                            {activeBooking.clinic?.name ||
                              activeBooking.patient?.clinic?.name ||
                              "العيادة العامة"}
                          </span>
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-500 block mb-1">
                          الطبيب المسؤول:
                        </span>
                        <p className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                          <Stethoscope
                            size={15}
                            className="text-sky-600 shrink-0"
                          />
                          <span>
                            {doctorName ||
                              activeBooking.clinic?.doctorName ||
                              "د. طبيب العيادة المناوب"}
                          </span>
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-slate-500 block mb-1">
                          الموعد المحدد:
                        </span>
                        <p className="text-sm font-black text-sky-800 flex items-center gap-1.5">
                          <Clock size={15} className="text-sky-600 shrink-0" />
                          <span>
                            {new Date(
                              activeBooking.appointmentAt,
                            ).toLocaleDateString("ar-EG", {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}{" "}
                            — (
                            {new Date(
                              activeBooking.appointmentAt,
                            ).toLocaleTimeString("ar-EG", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            )
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Decorative Tear-off Border Line */}
                    <div className="relative my-2">
                      <div className="border-t-2 border-dashed border-slate-200" />
                      <div className="absolute -right-9 -top-3 h-6 w-6 rounded-full bg-slate-50 border-r border-slate-200" />
                      <div className="absolute -left-9 -top-3 h-6 w-6 rounded-full bg-slate-50 border-l border-slate-200" />
                    </div>

                    {/* Scannable Pass Widget with Instructions */}
                    
                  </div>
                </div>

                {/* Ticket Action Buttons (Hidden when printing) */}
                <div className="p-6 pt-0 space-y-4 no-print">
                  <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-slate-100">
                  

                    <button
                      type="button"
                      onClick={() => {
                        if (activeBooking.clinic?._id)
                          setSelectedClinicId(String(activeBooking.clinic._id));
                        setIsRescheduling(true);
                      }}
                      className="w-full sm:flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-sky-300 bg-sky-50 px-4 text-xs font-black text-sky-900 hover:bg-sky-100 transition active:scale-95"
                    >
                      <Edit3 size={15} className="text-sky-600" />
                      <span>تعديل موعد الحجز</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCancelModal(true)}
                      className="w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition active:scale-95"
                    >
                      <Trash2 size={15} />
                      <span>إلغاء الحجز</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* ─────── CARD B: EMBEDDED CLINICAL BOOKING ENGINE ─────── */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 p-6 sm:p-8 shadow-xl shadow-slate-200/50 backdrop-blur-xl space-y-6 no-print"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-xs"
                      style={{ background: SIGNATURE_GRADIENT }}
                    >
                      <CalendarDays size={22} />
                    </span>
                    <div>
                      <h2 className="text-base font-black text-slate-900">
                        {isRescheduling
                          ? "تعديل وإعادة جدولة موعد الكشف"
                          : "حجز موعد كشف جديد"}
                      </h2>
                      <p className="text-xs text-slate-500">
                        اختر العيادة، والتاريخ من التقويم الأسبوعي، والتوقيت
                        المتاح من شبكة الفترات
                      </p>
                    </div>
                  </div>

                  {isRescheduling && (
                    <button
                      type="button"
                      onClick={() => setIsRescheduling(false)}
                      className="text-xs font-bold text-slate-500 hover:underline"
                    >
                      إلغاء التعديل
                    </button>
                  )}
                </div>

                {bookingError && (
                  <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
                    <ShieldAlert size={16} className="shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <form
                  onSubmit={
                    isRescheduling
                      ? handleRescheduleBooking
                      : handleConfirmNewBooking
                  }
                  className="space-y-6"
                >
                  {/* 1. Clinic Selection */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      اختر العيادة والتخصص{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Building2
                        size={16}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sky-600 pointer-events-none"
                      />
                      <select
                        value={selectedClinicId}
                        onChange={(e) => setSelectedClinicId(e.target.value)}
                        className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pr-10 pl-3 text-xs font-bold text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
                      >
                        {clinics.length === 0 ? (
                          <option value=""> جاري التحميل...</option>
                        ) : (
                          clinics.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.name} {c.specialty ? `— (${c.specialty})` : ""}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div className="mt-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2.5">
                      <span className="flex items-center gap-1 font-bold text-slate-800">
                        <Clock size={13} className="text-sky-600" />
                        <span>أوقات العمل:</span>
                        <span className="text-sky-700 font-extrabold mr-1">
                          {formatTime12(activeClinic.shiftStart)}{" "}
                          <span className="text-slate-800 px-2">إلى </span>{" "}
                          {formatTime12(activeClinic.shiftEnd)}
                        </span>
                      </span>

                      <span className="font-bold text-slate-600">
                        السعة القصوى:{" "}
                        <b className="text-slate-800">
                          {activeClinic.casesPerHour || 4} حالات / ساعة
                        </b>
                      </span>
                    </div>
                  </div>

                  {/* 2. Interactive Saturday-to-Friday Weekly Cycle Strip */}
                  <div className="space-y-3">
                    {/* Status Banner */}
                    <div className="rounded-2xl border border-sky-200 bg-sky-50/90 p-3 text-xs text-sky-900 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold">
                          حجوزات الأسبوع الحالي (من السبت{" "}
                          {weeklyCycle.days[0]?.dayNum}{" "}
                          {weeklyCycle.days[0]?.monthName} إلى الجمعة{" "}
                          {weeklyCycle.days[6]?.dayNum}{" "}
                          {weeklyCycle.days[6]?.monthName})
                        </span>
                      </div>
                      <span className="text-[10.5px] font-bold text-sky-700 bg-white/90 px-2.5 py-1 rounded-xl border border-sky-200 shrink-0">
                        يُفتح حجز الأسبوع القادم تلقائياً فجر السبت القادم 🔒
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700">
                        اختر يوم الكشف (جدول الأسبوع الحالي من السبت إلى الجمعة){" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[11px] font-extrabold text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
                        دورة أسبوعية كاملة
                      </span>
                    </div>

                    <div className="rounded-3xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm space-y-3">
                      <div className="grid grid-cols-7 gap-1 sm:gap-2">
                        {weeklyCycle.days.map((day) => {
                          const {
                            dateStr,
                            dayNum,
                            monthName,
                            dayShort,
                            isDisabled,
                            isPast,
                            isWorkingDay,
                            isSelected,
                            isToday,
                            isFutureLocked,
                            apptCount,
                          } = day;

                          return (
                            <button
                              key={dateStr}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => {
                                setBookingDate(dateStr);
                                setBookingError("");
                              }}
                              className={`relative flex flex-col items-center justify-center rounded-2xl py-2 px-1 transition-all duration-200 min-h-[72px] sm:min-h-[80px] w-full ${
                                isSelected
                                  ? "text-white font-black shadow-lg shadow-sky-600/30 scale-[1.03] z-10"
                                  : isToday
                                    ? "border-2 border-sky-500 bg-sky-50 text-sky-900 font-extrabold shadow-sm"
                                    : isDisabled
                                      ? "bg-slate-100 text-slate-400 cursor-not-allowed opacity-60"
                                      : "bg-white text-slate-800 border border-slate-200 hover:border-sky-300 hover:bg-sky-50/70 shadow-xs"
                              }`}
                              style={
                                isSelected
                                  ? { background: SIGNATURE_GRADIENT }
                                  : {}
                              }
                            >
                              <span className="text-[10px] sm:text-[11px] font-bold opacity-90">
                                {dayShort}
                              </span>
                              <span className="text-sm sm:text-base font-black my-0.5">
                                {dayNum}
                              </span>
                              <span className="text-[9px] sm:text-[10px] font-medium opacity-80">
                                {monthName}
                              </span>

                              {/* Badges */}
                              {isToday && !isSelected && (
                                <span className="mt-1 rounded-full bg-sky-500 text-white text-[8px] px-1.5 py-0.2 font-black">
                                  اليوم
                                </span>
                              )}

                              {isPast && (
                                <span className="mt-1 text-[8.5px] font-bold text-slate-400 line-through">
                                  مضى
                                </span>
                              )}

                              {!isWorkingDay && !isPast && (
                                <span className="mt-1 text-[8.5px] font-bold text-rose-500">
                                  عطلة
                                </span>
                              )}

                              {isFutureLocked && (
                                <span className="mt-1 text-[8.5px] font-bold text-slate-400">
                                  مغلق
                                </span>
                              )}

                              {apptCount > 0 && !isSelected && !isDisabled && (
                                <span className="absolute top-1 left-1 flex h-2 w-2 rounded-full bg-sky-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-sky-500" />
                          <span>اليوم المحدد للحجز</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-slate-300" />
                          <span>عطلة أسبوعية / تاريخ سابق</span>
                        </span>
                      </div>
                    </div>

                    {isPastDate && (
                      <p className="mt-1 text-[11px] font-bold text-rose-600">
                        عفواً، لا يمكن اختيار تاريخ سابق. اختر اليوم أو الأيام
                        المتبقية في الأسبوع الحالي.
                      </p>
                    )}
                  </div>

                  {/* 3. Available Time Slot Matrix */}
                  {!isOffDay && !isPastDate && hourBlocks.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-slate-700">
                          اختر التوقيت المتاح من شبكة الفترات{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <span className="text-[10px] text-slate-500">
                          حظر تلقائي للمواعيد المحجوزة مسبقاً
                        </span>
                      </div>

                      <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5 pl-0.5">
                        {hourBlocks.map((block) => (
                          <div
                            key={block.hour}
                            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                          >
                            <div className="flex items-center justify-between text-[11px] px-1">
                              <span className="font-black text-slate-800">
                                {block.label}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${
                                  block.isFull
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : block.remaining <= 1
                                      ? "bg-amber-50 text-amber-700 border-amber-200"
                                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                }`}
                              >
                                {block.isFull
                                  ? "مكتمل"
                                  : `${block.remaining} / ${block.casesPerHour} متاح`}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                              {block.slots.map((slotObj) => {
                                const isSelected =
                                  selectedTimeSlot === slotObj.time;
                                const { isConflict, isPastSlot, isDisabled } =
                                  slotObj;

                                return (
                                  <button
                                    key={slotObj.time}
                                    type="button"
                                    disabled={isDisabled}
                                    onClick={() => {
                                      setSelectedTimeSlot(slotObj.time);
                                      setBookingError("");
                                    }}
                                    className={`relative rounded-xl py-2 px-2 text-[11px] font-black transition-all flex flex-col items-center justify-center ${
                                      isSelected
                                        ? "text-white shadow-md shadow-sky-600/25 scale-[1.02]"
                                        : isConflict
                                          ? "bg-slate-100 text-rose-700/80 border border-rose-200 line-through cursor-not-allowed opacity-75"
                                          : isPastSlot
                                            ? "bg-slate-100 text-slate-400 border border-slate-200 line-through cursor-not-allowed opacity-60"
                                            : isDisabled
                                              ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60"
                                              : "bg-white text-slate-800 border border-slate-200 hover:bg-sky-50 hover:border-sky-300 shadow-sm"
                                    }`}
                                    style={
                                      isSelected
                                        ? { background: SIGNATURE_GRADIENT }
                                        : {}
                                    }
                                  >
                                    <span>{formatTime12(slotObj.time)}</span>
                                    {isConflict && (
                                      <span className="text-[8.5px] font-extrabold text-rose-600 bg-rose-50 px-1 py-0.5 rounded mt-0.5 border border-rose-200">
                                        محجوز
                                      </span>
                                    )}
                                    {isPastSlot && !isConflict && (
                                      <span className="text-[8.5px] font-bold text-slate-500 mt-0.5">
                                        مضى
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Submit CTA */}
                  <button
                    type="submit"
                    disabled={
                      submittingBooking ||
                      isOffDay ||
                      isPastDate ||
                      !selectedTimeSlot
                    }
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-xs font-black text-white shadow-md shadow-sky-600/20 transition active:scale-95 disabled:opacity-40"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    {submittingBooking ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>جارٍ الحفظ والتحقق من عدم التعارض...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        <span>
                          {isRescheduling
                            ? `تأكيد تعديل الموعد إلى (${formatTime12(selectedTimeSlot)})`
                            : `تأكيد حجز الموعد (${formatTime12(selectedTimeSlot)})`}
                        </span>
                      </>
                    )}
                  </button>
                </form>
              </motion.div>
            )}
          </div>
        )}

        {/* ════════════ OFFICIAL DOCPOINT BRANDED FOOTER ════════════ */}
        <footer className="mt-12 rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-xl text-center space-y-3 no-print">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white font-black text-xs shadow-xs"
                style={{ background: SIGNATURE_GRADIENT }}
              >
                DP
              </span>
              <span className="font-black text-slate-900 font-sans">
                DocPoint™
              </span>
              <span className="text-slate-500">
                — منظومة الحجز الطبي والرعاية الصحية المتكاملة
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1 text-emerald-700 font-bold">
                <ShieldCheck size={14} />
                <span>نظام مشفر وآمن بالكامل</span>
              </span>
              <span className="text-slate-300">|</span>
              <span>جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 flex flex-col items-center justify-center gap-1 text-center select-none">
            <span className="text-[10px] font-bold text-slate-400">
              تم التطوير بواسطة
            </span>

            <a
              href="https://m7mdmstfa4422.github.io/MoMustafa/"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 text-xs font-black text-slate-800 transition-all hover:text-sky-600"
            >
              &lt; /<span>Mohammed Mustafa</span> &gt;
            </a>
          </div>
        </footer>
      </div>

      {/* ── Cancel Appointment Confirmation Modal ── */}
      <AnimatePresence>
        {showCancelModal && activeBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm no-print">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200">
                <AlertCircle size={24} />
              </div>

              <div>
                <h3 className="text-base font-black text-slate-900">
                  هل أنت متأكد من إلغاء هذا الحجز؟
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  سيتم إلغاء موعدك المحدد بتاريخ{" "}
                  <b className="text-slate-900">
                    {new Date(activeBooking.appointmentAt).toLocaleString(
                      "ar-EG",
                      {
                        dateStyle: "medium",
                        timeStyle: "short",
                      },
                    )}
                  </b>{" "}
                  وإتاحة الموعد فوراً للمرضى الآخرين بمنظومة DocPoint.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  disabled={cancellingBooking}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  تراجع
                </button>

                <button
                  type="button"
                  onClick={handleCancelBooking}
                  disabled={cancellingBooking}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 transition disabled:opacity-50"
                >
                  {cancellingBooking ? (
                    <RefreshCw size={13} className="animate-spin" />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  <span>نعم، تأكيد الإلغاء</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
