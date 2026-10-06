import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  CalendarClock,
  Clock3,
  Clock,
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  MessageSquare,
  Printer,
  Calendar,
  UserPlus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Check,
  Minus,
  Sparkles,
  Lock,
  RotateCcw,
  X,
  Users,
  FileText,
  CalendarDays,
  CalendarX,
  SunMedium,
  Moon,
  ArrowUpRight,
  Stethoscope,
} from "lucide-react";
import { api } from "../../api";
import { playSuccessSound } from "../../utils/audio";

/* ─── Signature Medical Blue Gradient ─── */
const SIGNATURE_GRADIENT =
  "linear-gradient(135deg, rgb(3, 105, 161) 0%, rgb(2, 132, 199) 50%, rgb(14, 165, 233) 100%)";

/* ─── Pagination Limit ─── */
const PAGE_SIZE = 10;
const HOURS_OF_DAY = Array.from({ length: 24 }, (_, hour) =>
  String(hour).padStart(2, "0"),
);

/* ─── Arabic Days of Week Constants ─── */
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

/* ─── Date Helpers ─── */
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

const formatShiftHour = (timeStr) => {
  const hour = parseInt(timeStr?.split(":")[0], 10);
  if (isNaN(hour)) return timeStr || "";
  const period = hour >= 12 ? "م" : "ص";
  return `${String(hour % 12 || 12).padStart(2, "0")} ${period}`;
};

function getInitials(name) {
  if (!name) return "؟";
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2);
}

export function normalizeArabic(text) {
  if (!text) return "";
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");
}

export default function Appointments() {
  const navigate = useNavigate();

  /* ─── Data State ─── */
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  /* ─── Active Clinic Selection ─── */
  const [selectedFormClinicId, setSelectedFormClinicId] = useState("");

  /* ─── Sidebar Collapse State for Fixed Bottom Bar Adaptation ─── */
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("clinic_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleCollapseChange = (e) => {
      if (e?.detail?.collapsed !== undefined) {
        setSidebarCollapsed(Boolean(e.detail.collapsed));
      } else {
        try {
          setSidebarCollapsed(
            localStorage.getItem("clinic_sidebar_collapsed") === "true",
          );
        } catch {}
      }
    };

    window.addEventListener("sidebarCollapseChange", handleCollapseChange);
    window.addEventListener("storage", handleCollapseChange);

    // MutationObserver to track class changes on App.jsx layout wrapper
    const mainWrapper = document.querySelector("main")?.parentElement;
    let observer = null;
    if (mainWrapper) {
      if (mainWrapper.classList.contains("lg:mr-24")) {
        setSidebarCollapsed(true);
      } else if (mainWrapper.classList.contains("lg:mr-72")) {
        setSidebarCollapsed(false);
      }

      observer = new MutationObserver(() => {
        const isCollapsed = mainWrapper.classList.contains("lg:mr-24");
        setSidebarCollapsed(isCollapsed);
      });
      observer.observe(mainWrapper, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    return () => {
      window.removeEventListener("sidebarCollapseChange", handleCollapseChange);
      window.removeEventListener("storage", handleCollapseChange);
      if (observer) observer.disconnect();
    };
  }, []);

  /* ─── Booking Engine State ─── */
  const todayKey = useMemo(() => toLocalDateOnly(), []);
  const [bookingDate, setBookingDate] = useState(todayKey);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [selectedSlotEndTime, setSelectedSlotEndTime] = useState("");

  /* ─── Dynamic Saturday-to-Friday Weekly Cycle Navigation ─── */
  const [weekOffset, setWeekOffset] = useState(0);

  /* ─── Quick Booking Drawer State ─── */
  const [patientQuery, setPatientQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formSuccessMessage, setFormSuccessMessage] = useState("");
  const [formErrorMessage, setFormErrorMessage] = useState("");

  /* ─── Schedule Agenda View State ─── */
  const [agendaFilter, setAgendaFilter] = useState("selected-date");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  /* ─── Delete Modal State ─── */
  const [appointmentToDelete, setAppointmentToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  /* ─── Admin Schedule Config Hub Modal ─── */
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingClinicId, setEditingClinicId] = useState("");
  const [editingWorkDays, setEditingWorkDays] = useState([0, 1, 2, 3, 4, 6]);
  const [editingShiftStart, setEditingShiftStart] = useState("16:00");
  const [editingShiftEnd, setEditingShiftEnd] = useState("22:00");
  const [editingCasesPerHour, setEditingCasesPerHour] = useState(4);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleModalNotice, setScheduleModalNotice] = useState("");

  /* ─── Load Data ─── */
  const load = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [patientRows, appointmentRows, clinicRows] = await Promise.all([
        api("/patients?all=true", { showLoading: false }),
        api("/appointments", { showLoading: false }),
        api("/clinics", { showLoading: false }).catch(() => []),
      ]);
      setPatients(
        Array.isArray(patientRows) ? patientRows : patientRows?.patients || [],
      );
      setAppointments(Array.isArray(appointmentRows) ? appointmentRows : []);
      const loadedClinics = Array.isArray(clinicRows) ? clinicRows : [];
      setClinics(loadedClinics);

      if (loadedClinics.length > 0 && !selectedFormClinicId) {
        setSelectedFormClinicId(String(loadedClinics[0]._id));
      }
    } catch (error) {
      console.error("Error loading appointments data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  /* ─── Available Clinics with Metadata ─── */
  const availableClinics = useMemo(() => {
    const map = new Map();

    clinics.forEach((c) => {
      if (c && c._id) {
        map.set(String(c._id), {
          _id: String(c._id),
          name: c.name,
          location: c.location || "العيادات الخارجية",
          specialty: c.specialty || "عيادة عامة",
          doctorOnDuty:
            c.doctorName || `د. مناوب - ${c.specialty || "استشاري"}`,
          phone: c.phone || "",
          workDays:
            Array.isArray(c.workDays) && c.workDays.length > 0
              ? c.workDays
              : [0, 1, 2, 3, 4, 6],
          shiftStart: c.shiftStart || "16:00",
          shiftEnd: c.shiftEnd || "22:00",
          casesPerHour: c.casesPerHour || 4,
        });
      }
    });

    appointments.forEach((appt) => {
      const c = appt.clinic || appt.patient?.clinic;
      if (c && typeof c === "object" && c._id) {
        const id = String(c._id);
        if (!map.has(id)) {
          map.set(id, {
            _id: id,
            name: c.name || "عيادة تخصصية",
            location: c.location || "العيادات الخارجية",
            specialty: c.specialty || "عيادة عامة",
            doctorOnDuty: `د. استشاري العيادة`,
            phone: "",
            workDays: c.workDays || [0, 1, 2, 3, 4, 6],
            shiftStart: c.shiftStart || "16:00",
            shiftEnd: c.shiftEnd || "22:00",
            casesPerHour: c.casesPerHour || 4,
          });
        }
      }
    });

    return Array.from(map.values());
  }, [clinics, appointments]);

  /* ─── Active Selected Clinic Record ─── */
  const activeFormClinic = useMemo(() => {
    if (!selectedFormClinicId && availableClinics.length > 0) {
      return availableClinics[0];
    }
    return (
      availableClinics.find(
        (c) => String(c._id) === String(selectedFormClinicId),
      ) || {
        _id: "",
        name: "العيادة العامة",
        location: "المركز الطبي الرئيسي",
        specialty: "طب عام واستشارات",
        doctorOnDuty: "د. طبيب الاستقبال المناوب",
        workDays: [0, 1, 2, 3, 4, 6],
        shiftStart: "16:00",
        shiftEnd: "22:00",
        casesPerHour: 4,
      }
    );
  }, [selectedFormClinicId, availableClinics]);

  /* ─── Clinic Capacity Counter Badges ─── */
  const clinicCapacities = useMemo(() => {
    const capacities = {};

    availableClinics.forEach((clinic) => {
      const [sH = 16] = (clinic.shiftStart || "16:00").split(":").map(Number);
      const [eH = 22] = (clinic.shiftEnd || "22:00").split(":").map(Number);
      const shiftHours = Math.max(1, eH - sH);
      const totalDaily = shiftHours * (clinic.casesPerHour || 4);

      const todayBooked = appointments.filter((a) => {
        if (a.status === "ملغي") return false;
        const d = new Date(a.appointmentAt);
        const dStr = formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
        if (dStr !== todayKey) return false;
        const cId =
          a.clinic?._id ||
          a.patient?.clinic?._id ||
          a.clinic ||
          a.patient?.clinic;
        return String(cId) === String(clinic._id);
      }).length;

      const remaining = Math.max(0, totalDaily - todayBooked);
      capacities[clinic._id] = {
        totalDaily,
        todayBooked,
        remaining,
        isFull: remaining === 0,
      };
    });

    return capacities;
  }, [availableClinics, appointments, todayKey]);

  useEffect(() => {
    if (selectedPatient && selectedPatient.clinic) {
      const cId =
        typeof selectedPatient.clinic === "object"
          ? selectedPatient.clinic._id
          : selectedPatient.clinic;
      if (cId) setSelectedFormClinicId(String(cId));
    }
  }, [selectedPatient]);

  const getNextAvailableWorkingDate = (fromIsoDate, workDays) => {
    const d = new Date(fromIsoDate + "T00:00:00");
    for (let i = 0; i <= 7; i++) {
      const next = new Date(d);
      next.setDate(next.getDate() + i);
      const nextKey = formatDateKey(
        next.getFullYear(),
        next.getMonth(),
        next.getDate(),
      );
      if (
        nextKey >= todayKey &&
        nextKey <= (weeklyCycle?.activeFridayKeyStr || todayKey) &&
        workDays.includes(next.getDay())
      ) {
        return nextKey;
      }
    }
    return todayKey;
  };

  /* ─── Smart Time Slot & Conflict Matrix Calculation ─── */
  const {
    hourBlocks,
    isOffDay,
    activeDayNames,
    dateTotalBooked,
    dateTotalCapacity,
  } = useMemo(() => {
    if (!bookingDate) {
      return {
        hourBlocks: [],
        isOffDay: false,
        activeDayNames: "",
        dateTotalBooked: 0,
        dateTotalCapacity: 0,
      };
    }

    const dateObj = new Date(bookingDate + "T00:00:00");
    const dayOfWeek = dateObj.getDay();

    const workDays = activeFormClinic.workDays || [0, 1, 2, 3, 4, 6];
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
        dateTotalBooked: 0,
        dateTotalCapacity: 0,
      };
    }

    const shiftStart = activeFormClinic.shiftStart || "16:00";
    const shiftEnd = activeFormClinic.shiftEnd || "22:00";
    const casesPerHour = Math.max(1, activeFormClinic.casesPerHour || 4);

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
        selectedFormClinicId &&
        apptClinicId &&
        String(apptClinicId) !== String(selectedFormClinicId)
      ) {
        return false;
      }
      return true;
    });

    const subSlotInterval = Math.floor(60 / casesPerHour);
    let totalCapacity = 0;
    const blocks = [];

    for (let h = startH; h < endH; h++) {
      totalCapacity += casesPerHour;
      const windowStartStr = `${String(h).padStart(2, "0")}:00`;
      const windowEndStr = `${String(h + 1).padStart(2, "0")}:00`;

      const apptsInHour = dateAppts.filter((appt) => {
        const apptHour = new Date(appt.appointmentAt).getHours();
        return apptHour === h;
      });

      const bookedInHour = apptsInHour.length;
      const remaining = Math.max(0, casesPerHour - bookedInHour);
      const isHourFull = bookedInHour >= casesPerHour;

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

        let isTimePast = false;
        if (bookingDate === todayKey) {
          const now = new Date();
          const slotDateTime = new Date(`${bookingDate}T${slotStart}:00`);
          if (slotDateTime <= now) {
            isTimePast = true;
          }
        }

        slots.push({
          time: slotStart,
          endTime: slotEnd,
          label: `${formatTime12(slotStart)} - ${formatTime12(slotEnd)}`,
          isConflicted: !!conflictAppt,
          conflictAppt: conflictAppt || null,
          isTimePast,
        });
      }

      const isMorning = h < 15;

      blocks.push({
        hour: h,
        label: `${formatTime12(windowStartStr)} - ${formatTime12(windowEndStr)}`,
        isMorning,
        bookedInHour,
        casesPerHour,
        remaining,
        isHourFull,
        slots,
      });
    }

    return {
      hourBlocks: blocks,
      isOffDay: false,
      activeDayNames: activeNames,
      dateTotalBooked: dateAppts.length,
      dateTotalCapacity: totalCapacity,
    };
  }, [
    bookingDate,
    activeFormClinic,
    appointments,
    selectedFormClinicId,
    todayKey,
  ]);

  useEffect(() => {
    if (!isOffDay && hourBlocks.length > 0) {
      let found = null;
      for (const block of hourBlocks) {
        for (const slot of block.slots) {
          if (!slot.isConflicted && !slot.isTimePast) {
            found = slot;
            break;
          }
        }
        if (found) break;
      }

      if (found) {
        setSelectedTimeSlot(found.time);
        setSelectedSlotEndTime(found.endTime);
      } else {
        setSelectedTimeSlot("");
        setSelectedSlotEndTime("");
      }
    } else {
      setSelectedTimeSlot("");
      setSelectedSlotEndTime("");
    }
  }, [bookingDate, selectedFormClinicId, isOffDay, hourBlocks]);

  const patientResults = useMemo(() => {
    const val = normalizeArabic(patientQuery);
    const rawVal = patientQuery.trim().toLowerCase();
    if (!val && !rawVal) return [];

    return patients
      .filter((p) => {
        const nameNorm = normalizeArabic(p.fullName);
        const phone = String(p.phone || "").toLowerCase();
        const nid = String(p.nationalId || "").toLowerCase();
        const clinicNorm = normalizeArabic(p.clinic?.name);

        return (
          nameNorm.includes(val) ||
          phone.includes(rawVal) ||
          nid.includes(rawVal) ||
          clinicNorm.includes(val)
        );
      })
      .slice(0, 6);
  }, [patients, patientQuery]);

  /* ─── Active Duplicate Appointment Check for Selected Patient ─── */
  const existingPatientBooking = useMemo(() => {
    if (!selectedPatient || !selectedPatient._id) return null;
    return appointments.find((appt) => {
      if (appt.status === "ملغي") return false;
      const pId = appt.patient?._id || appt.patient;
      if (String(pId) !== String(selectedPatient._id)) return false;
      const apptD = new Date(appt.appointmentAt);
      const apptDateStr = formatDateKey(
        apptD.getFullYear(),
        apptD.getMonth(),
        apptD.getDate(),
      );
      return apptDateStr >= todayKey;
    });
  }, [selectedPatient, appointments, todayKey]);

  const weeklyCycle = useMemo(() => {
    const todayObj = new Date();
    const todayKeyStr = formatDateKey(
      todayObj.getFullYear(),
      todayObj.getMonth(),
      todayObj.getDate(),
    );
    const dayOfWeek = todayObj.getDay();
    const diffToSaturday = (dayOfWeek + 1) % 7;

    const activeSaturday = new Date(todayObj);
    activeSaturday.setDate(todayObj.getDate() - diffToSaturday);
    activeSaturday.setHours(0, 0, 0, 0);

    const activeFriday = new Date(activeSaturday);
    activeFriday.setDate(activeSaturday.getDate() + 6);

    const activeSaturdayKeyStr = formatDateKey(
      activeSaturday.getFullYear(),
      activeSaturday.getMonth(),
      activeSaturday.getDate(),
    );
    const activeFridayKeyStr = formatDateKey(
      activeFriday.getFullYear(),
      activeFriday.getMonth(),
      activeFriday.getDate(),
    );

    const targetSaturday = new Date(activeSaturday);
    targetSaturday.setDate(activeSaturday.getDate() + weekOffset * 7);

    const targetFriday = new Date(targetSaturday);
    targetFriday.setDate(targetSaturday.getDate() + 6);

    const workDays = activeFormClinic.workDays || [0, 1, 2, 3, 4, 6];
    const days = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(targetSaturday);
      d.setDate(targetSaturday.getDate() + i);
      const dateStr = formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
      const dOfWeek = d.getDay();

      const isPast = dateStr < todayKeyStr;
      const isToday = dateStr === todayKeyStr;
      const isFutureLocked = dateStr > activeFridayKeyStr;
      const isWorkingDay = workDays.includes(dOfWeek);
      const isSelected = dateStr === bookingDate;

      const appointmentsCount = appointments.filter((a) => {
        if (a.status === "ملغي") return false;
        const apptD = new Date(a.appointmentAt);
        const apptDateStr = formatDateKey(
          apptD.getFullYear(),
          apptD.getMonth(),
          apptD.getDate(),
        );
        if (apptDateStr !== dateStr) return false;
        if (selectedFormClinicId) {
          const cId =
            a.clinic?._id ||
            a.patient?.clinic?._id ||
            a.clinic ||
            a.patient?.clinic;
          if (cId && String(cId) !== String(selectedFormClinicId)) return false;
        }
        return true;
      }).length;

      days.push({
        dateStr,
        dayNum: d.getDate(),
        monthName: ARABIC_MONTHS[d.getMonth()],
        dayShort: DAYS_OF_WEEK.find((w) => w.id === dOfWeek)?.short || "",
        dayOfWeek: dOfWeek,
        isPast,
        isToday,
        isFutureLocked,
        isWorkingDay,
        isSelected,
        isDisabled: isPast || !isWorkingDay || isFutureLocked,
        appointmentsCount,
      });
    }

    const rangeLabel = `${targetSaturday.getDate()} ${ARABIC_MONTHS[targetSaturday.getMonth()]} - ${targetFriday.getDate()} ${ARABIC_MONTHS[targetFriday.getMonth()]} ${targetFriday.getFullYear()}`;

    return {
      activeSaturdayKeyStr,
      activeFridayKeyStr,
      todayKeyStr,
      targetSaturday,
      targetFriday,
      rangeLabel,
      isCurrentWeek: weekOffset === 0,
      days,
    };
  }, [
    todayKey,
    weekOffset,
    activeFormClinic,
    bookingDate,
    appointments,
    selectedFormClinicId,
  ]);

  const filteredScheduleAppointments = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    const rawQ = searchQuery.trim().toLowerCase();

    return appointments.filter((appt) => {
      const aptClinicId =
        appt.clinic?._id ||
        appt.clinic ||
        appt.clinicId ||
        appt.patient?.clinic?._id ||
        appt.patient?.clinic;

      if (
        selectedFormClinicId &&
        aptClinicId &&
        String(aptClinicId) !== String(selectedFormClinicId)
      ) {
        return false;
      }

      if (agendaFilter === "selected-date") {
        const d = new Date(appt.appointmentAt);
        const apptDateStr = formatDateKey(
          d.getFullYear(),
          d.getMonth(),
          d.getDate(),
        );
        if (apptDateStr !== bookingDate) return false;
      }

      if (statusFilter !== "all" && appt.status !== statusFilter) {
        return false;
      }

      if (q || rawQ) {
        const pNameNorm = normalizeArabic(appt.patient?.fullName);
        const pPhone = String(appt.patient?.phone || "").toLowerCase();
        const pNId = String(appt.patient?.nationalId || "").toLowerCase();
        const pNotesNorm = normalizeArabic(appt.notes);

        const matches =
          (q && pNameNorm.includes(q)) ||
          (rawQ && pPhone.includes(rawQ)) ||
          (rawQ && pNId.includes(rawQ)) ||
          (q && pNotesNorm.includes(q));

        if (!matches) return false;
      }

      return true;
    });
  }, [
    appointments,
    selectedFormClinicId,
    agendaFilter,
    bookingDate,
    statusFilter,
    searchQuery,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredScheduleAppointments.length / PAGE_SIZE),
  );
  const paginatedScheduleAppointments = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredScheduleAppointments.slice(start, start + PAGE_SIZE);
  }, [filteredScheduleAppointments, currentPage]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setFormErrorMessage("");
    setFormSuccessMessage("");

    if (!selectedPatient) {
      setFormErrorMessage("يرجى تحديد المريض أولاً.");
      return;
    }

    if (existingPatientBooking) {
      const apptDate = new Date(existingPatientBooking.appointmentAt);
      const dateFormatted = apptDate.toLocaleDateString("ar-EG", {
        day: "numeric",
        month: "short",
      });
      const timeFormatted = apptDate.toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setFormErrorMessage(
        `عفواً، المريض مسجل له حجز نشط بالفعل بتاريخ ${dateFormatted} (${timeFormatted}). لا يمكن إضافة حجز جديد بنفس الوقت.`,
      );
      return;
    }

    if (bookingDate < todayKey) {
      setFormErrorMessage("عفواً، لا يمكن حجز موعد في تاريخ سابق.");
      return;
    }

    if (bookingDate > weeklyCycle.activeFridayKeyStr) {
      setFormErrorMessage(
        "الحجز متاح فقط للأيام المتبقية في الأسبوع الحالي (من السبت إلى الجمعة). يُفتح حجز الأسبوع القادم تلقائياً فجر السبت القادم.",
      );
      return;
    }

    if (isOffDay) {
      setFormErrorMessage(`عفواً، العيادة مغلقة في هذا اليوم.`);
      return;
    }

    if (!selectedTimeSlot) {
      setFormErrorMessage("يرجى اختيار فترة زمنية متاحة.");
      return;
    }

    const fullIsoDateTime = `${bookingDate}T${selectedTimeSlot}:00`;

    setSubmitting(true);
    try {
      await api("/appointments", {
        method: "POST",
        body: JSON.stringify({
          patientId: selectedPatient._id,
          clinicId: selectedFormClinicId || undefined,
          appointmentAt: fullIsoDateTime,
          notes: notes.trim(),
          status: "مؤكد",
        }),
      });

      playSuccessSound().catch(() => {});
      setFormSuccessMessage(
        `تم تأكيد الموعد بنجاح الساعة ${formatTime12(selectedTimeSlot)}!`,
      );

      setSelectedPatient(null);
      setPatientQuery("");
      setNotes("");

      setTimeout(() => {
        setFormSuccessMessage("");
      }, 3500);

      await load(true);
    } catch (err) {
      setFormErrorMessage(err.message || "حدث خطأ أثناء حجز الموعد.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (apptId, newStatus) => {
    try {
      await api(`/appointments/${apptId}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus }),
      });
      playSuccessSound().catch(() => {});
      await load(true);
    } catch (err) {
      alert(err.message || "تعذر تحديث حالة الموعد.");
    }
  };

  const confirmDeleteAppointment = async () => {
    if (!appointmentToDelete) return;
    setIsDeleting(true);
    try {
      await api(`/appointments/${appointmentToDelete._id}`, {
        method: "DELETE",
      });
      setAppointmentToDelete(null);
      await load(true);
    } catch (err) {
      alert(err.message || "تعذر إلغاء الحجز.");
    } finally {
      setIsDeleting(false);
    }
  };

  const openScheduleModal = (clinic = activeFormClinic) => {
    const targetId = clinic._id
      ? String(clinic._id)
      : clinics[0]
        ? String(clinics[0]._id)
        : "";
    setEditingClinicId(targetId);
    setEditingWorkDays(clinic.workDays || [0, 1, 2, 3, 4, 6]);
    setEditingShiftStart(clinic.shiftStart || "16:00");
    setEditingShiftEnd(clinic.shiftEnd || "22:00");
    setEditingCasesPerHour(clinic.casesPerHour || 4);
    setScheduleModalNotice("");
    setShowScheduleModal(true);
  };

  const handleModalClinicChange = (clinicId) => {
    setEditingClinicId(clinicId);
    const target = clinics.find((c) => String(c._id) === String(clinicId));
    if (target) {
      setEditingWorkDays(target.workDays || [0, 1, 2, 3, 4, 6]);
      setEditingShiftStart(target.shiftStart || "16:00");
      setEditingShiftEnd(target.shiftEnd || "22:00");
      setEditingCasesPerHour(target.casesPerHour || 4);
    }
  };

  const handleSaveScheduleSettings = async (e) => {
    e.preventDefault();
    if (!editingClinicId) return;

    setSavingSchedule(true);
    setScheduleModalNotice("");

    try {
      await api(`/clinics/${editingClinicId}`, {
        method: "PUT",
        body: JSON.stringify({
          workDays: editingWorkDays,
          shiftStart: editingShiftStart,
          shiftEnd: editingShiftEnd,
          casesPerHour: editingCasesPerHour,
        }),
      });

      playSuccessSound().catch(() => {});
      setScheduleModalNotice("تم تحديث جدول العيادة بنجاح!");
      setTimeout(() => {
        setShowScheduleModal(false);
        setScheduleModalNotice("");
      }, 1500);

      await load(true);
    } catch (err) {
      setScheduleModalNotice(err.message || "فشل حفظ الإعدادات.");
    } finally {
      setSavingSchedule(false);
    }
  };

  const sendWhatsAppReminder = (appt) => {
    const rawPhone = appt.patient?.phone || "";
    let cleanPhone = rawPhone.replace(/\D/g, "");
    if (cleanPhone.startsWith("01")) {
      cleanPhone = "20" + cleanPhone.slice(1);
    } else if (!cleanPhone.startsWith("20") && cleanPhone.length === 10) {
      cleanPhone = "20" + cleanPhone;
    }

    const dateObj = new Date(appt.appointmentAt);
    const dateStr = dateObj.toLocaleDateString("ar-EG", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
    const timeStr = dateObj.toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const patientName = appt.patient?.fullName || "عزيزي المريض";
    const clinicName =
      appt.patient?.clinic?.name || appt.clinic?.name || "العيادة";

    const message = `مرحباً أستاذ/ة ${patientName}،\nنود تذكيركم بموعدكم القادم في ${clinicName} يوم ${dateStr} في تمام الساعة ${timeStr}.\nنتمنى لكم دوام الصحة والعافية!`;

    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  };

  return (
    <section
      className="min-h-screen bg-slate-50/70 p-2.5 sm:p-4 lg:p-6 pb-24 text-slate-900"
      dir="rtl"
    >
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-schedule, #printable-schedule * { visibility: visible; }
          #printable-schedule { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      {/* Main Container */}
      <div className="mx-auto max-w-[1600px] w-full space-y-4">
        {/* ════════════ MAIN WORKING ZONE ════════════ */}
        <main className="w-full space-y-4">
          {/* Header Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white/95 p-3 sm:p-4 shadow-sm backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
                <CalendarClock size={18} />
              </span>
              <div>
                <h1 className="text-sm sm:text-base font-black text-slate-900">
                  جدولة ومواعيد:{" "}
                  <span className="text-sky-700">{activeFormClinic.name}</span>
                </h1>
                <p className="text-[10.5px] text-slate-400">
                  أوقات الوردية: {formatShiftHour(activeFormClinic.shiftStart)}{" "}
                  إلى {formatShiftHour(activeFormClinic.shiftEnd)} (~{" "}
                  {Math.floor(60 / Math.max(1, activeFormClinic.casesPerHour))}{" "}
                  دقيقة/كشف)
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => openScheduleModal()}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-800 hover:bg-sky-100 transition active:scale-95"
              >
                <Settings2 size={13} className="text-sky-600" />
                <span>ضبط الجدول</span>
              </button>

              <button
                type="button"
                onClick={() => load(true)}
                disabled={refreshing}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition active:scale-95 disabled:opacity-50"
              >
                <RefreshCw
                  size={12}
                  className={refreshing ? "animate-spin text-sky-600" : ""}
                />
                <span className="hidden sm:inline">تحديث</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition active:scale-95"
              >
                <Printer size={12} className="text-slate-600" />
                <span className="hidden sm:inline">طباعة</span>
              </button>
            </div>
          </div>

          {/* Core Split: Calendar & Slots Matrix (Right) + Fast Confirmation Form (Left) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Calendar & Time Slots Matrix (Cols 1-7) */}
            <div className="xl:col-span-7 space-y-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 sm:p-5 shadow-sm backdrop-blur-md space-y-4">
                {/* Calendar Widget */}
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-3">
                  {/* Header & Week Navigation Controls */}
                  <div className="flex flex-wrap items-center justify-center gap-2 px-1">
                    <div className="flex items-center justify-center gap-1.5 w-full">
                      {weekOffset !== 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setWeekOffset(0);
                            setBookingDate(todayKey);
                          }}
                          className="flex h-8 items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 text-xs font-bold text-sky-700 hover:bg-sky-100 transition active:scale-95 shadow-2xs"
                        >
                          <RotateCcw size={12} />
                          <span>الأسبوع الحالي</span>
                        </button>
                      )}
                    </div>

                    <div className="text-center">
                      <span className="block text-xs font-black text-slate-900">
                        {weeklyCycle.rangeLabel}
                      </span>
                      <span className="block text-[9.5px] font-bold text-sky-700">
                        {weeklyCycle.isCurrentWeek
                          ? "الأسبوع الحالي النشط"
                          : "أرشيف أسابيع سابقة"}
                      </span>
                    </div>
                  </div>

                  {/* Status Banner */}
                  <div className="rounded-xl border border-sky-200/80 bg-sky-50/80 px-3 py-1.5 text-center text-[10.5px] font-bold text-sky-800 flex items-center justify-center gap-1.5 shadow-2xs">
                    <Sparkles
                      size={13}
                      className="text-sky-600 shrink-0 animate-pulse"
                    />
                    <span>
                      حجوزات الأسبوع الحالي (السبت إلى الجمعة) - يُفتح حجز
                      الأسبوع القادم تلقائياً فجر السبت القادم
                    </span>
                  </div>

                  {/* 7-Day Interactive Strip Grid */}
                  <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                    {weeklyCycle.days.map((day) => {
                      const isSelected = day.isSelected;
                      const isDisabled = day.isDisabled;
                      const isPast = day.isPast;
                      const isFutureLocked = day.isFutureLocked;
                      const isOff = !day.isWorkingDay;

                      return (
                        <motion.button
                          key={day.dateStr}
                          type="button"
                          onClick={() => {
                            setBookingDate(day.dateStr);
                            setFormErrorMessage("");
                          }}
                          whileTap={{ scale: 0.95 }}
                          className={`relative flex flex-col items-center justify-between rounded-xl p-1.5 sm:p-2 text-center transition-all border ${
                            isSelected
                              ? "text-white shadow-md shadow-sky-600/30 border-sky-400 ring-2 ring-sky-300"
                              : isDisabled
                                ? "bg-slate-100/70 border-slate-200/60 text-slate-400 opacity-60"
                                : "bg-white border-slate-200/90 text-slate-800 hover:border-sky-300 hover:bg-sky-50/50 shadow-2xs"
                          }`}
                          style={
                            isSelected ? { background: SIGNATURE_GRADIENT } : {}
                          }
                        >
                          <span
                            className={`text-[10px] font-black ${isSelected ? "text-sky-100" : "text-slate-500"}`}
                          >
                            {day.dayShort}
                          </span>
                          <span
                            className={`my-0.5 text-xs sm:text-sm font-black ${isSelected ? "text-white" : "text-slate-900"}`}
                          >
                            {day.dayNum}
                          </span>
                          <span
                            className={`text-[8.5px] sm:text-[9px] font-bold truncate max-w-full ${isSelected ? "text-sky-100" : "text-slate-400"}`}
                          >
                            {day.monthName}
                          </span>

                          <div className="mt-1 flex items-center justify-center">
                            {day.appointmentsCount > 0 ? (
                              <span
                                className={`rounded-full px-1.5 py-0.2 text-[8.5px] sm:text-[9px] font-black border ${
                                  isSelected
                                    ? "bg-white/20 text-white border-white/30"
                                    : "bg-sky-100 text-sky-800 border-sky-200"
                                }`}
                              >
                                {day.appointmentsCount} حجز
                              </span>
                            ) : isOff ? (
                              <span
                                className={`text-[8px] sm:text-[8.5px] font-bold ${isSelected ? "text-sky-200" : "text-rose-400"}`}
                              >
                                عطلة
                              </span>
                            ) : isPast ? (
                              <span
                                className={`text-[8px] sm:text-[8.5px] font-bold ${isSelected ? "text-sky-200" : "text-slate-400"}`}
                              >
                                منقضي
                              </span>
                            ) : isFutureLocked ? (
                              <Lock
                                size={10}
                                className={
                                  isSelected ? "text-sky-200" : "text-amber-500"
                                }
                              />
                            ) : (
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : "bg-emerald-500 animate-pulse"}`}
                              />
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Slot Matrix */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <Clock3 size={14} className="text-sky-600" />
                      <h3 className="text-xs font-black text-slate-800">
                        الفترات المتاحة ({bookingDate})
                      </h3>
                    </div>

                    <span className="text-[10.5px] font-bold text-slate-500">
                      حجز <b className="text-sky-700">{dateTotalBooked}</b> من
                      أصل <b className="text-slate-800">{dateTotalCapacity}</b>{" "}
                      موعد
                    </span>
                  </div>

                  {isOffDay ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-rose-200 bg-rose-50/50 p-6 text-center">
                      <CalendarX size={24} className="text-rose-500" />
                      <h4 className="mt-1.5 text-xs font-black text-rose-900">
                        العيادة في عطلة بهذا اليوم
                      </h4>
                      <p className="mt-0.5 text-[10.5px] text-rose-700">
                        أيام العمل المتاحة: ({activeDayNames})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const nextWorking = getNextAvailableWorkingDate(
                            bookingDate,
                            activeFormClinic.workDays || [0, 1, 2, 3, 4, 6],
                          );
                          setBookingDate(nextWorking);
                        }}
                        className="mt-2.5 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white shadow-xs"
                        style={{ background: SIGNATURE_GRADIENT }}
                      >
                        <ArrowUpRight size={12} />
                        <span>الانتقال لأول يوم عمل قادم</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[280px] overflow-y-auto pr-0.5 pl-0.5 scrollbar-thin">
                      {hourBlocks.map((block) => (
                        <div
                          key={block.hour}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-2 sm:p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs font-black">
                            <div className="flex items-center gap-1.5">
                              
                              <span className="text-slate-800 text-[11px]">
                                {block.label}
                              </span>
                            </div>

                            <span
                              className={`rounded-full px-2 py-0.2 text-[9.5px] font-bold border ${
                                block.isHourFull
                                  ? "bg-slate-200 text-slate-600 border-slate-300"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
                              }`}
                            >
                              {block.isHourFull
                                ? "مكتمل"
                                : `متبقي ${block.remaining}`}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {block.slots.map((slot) => {
                              const isSelected = selectedTimeSlot === slot.time;
                              const isConflict = slot.isConflicted;
                              const isPastTime = slot.isTimePast;
                              const isDisabled = isConflict || isPastTime;

                              return (
                                <button
                                  key={slot.time}
                                  type="button"
                                  disabled={isDisabled}
                                  onClick={() => {
                                    setSelectedTimeSlot(slot.time);
                                    setSelectedSlotEndTime(slot.endTime);
                                    setFormErrorMessage("");
                                  }}
                                  className={`flex items-center justify-between p-2 rounded-xl border text-[11px] font-black transition-all ${
                                    isSelected
                                      ? "text-white shadow-xs border-sky-400 ring-2 ring-sky-300"
                                      : isDisabled
                                        ? "bg-slate-100 text-slate-400 border-slate-200/70 cursor-not-allowed opacity-60"
                                        : "bg-white text-slate-800 hover:border-sky-300 hover:bg-sky-50/40 border-slate-200/80 shadow-2xs"
                                  }`}
                                  style={
                                    isSelected
                                      ? { background: SIGNATURE_GRADIENT }
                                      : {}
                                  }
                                >
                                  <div className="flex items-center gap-1.5">
                                    <Clock
                                      size={12}
                                      className={
                                        isSelected
                                          ? "text-white"
                                          : isDisabled
                                            ? "text-slate-400"
                                            : "text-sky-600"
                                      }
                                    />
                                    <span>{slot.label}</span>
                                  </div>

                                  {isSelected ? (
                                    <span className="text-[9.5px] bg-white/20 px-1.5 py-0.2 rounded text-white">
                                      محدد
                                    </span>
                                  ) : isConflict ? (
                                    <span className="text-[9.5px] bg-slate-200 text-slate-600 px-1.5 py-0.2 rounded">
                                      محجوز
                                    </span>
                                  ) : isPastTime ? (
                                    <span className="text-[9.5px] bg-slate-200 text-slate-500 px-1.5 py-0.2 rounded">
                                      مضى
                                    </span>
                                  ) : (
                                    <span className="text-[9.5px] bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded border border-emerald-200">
                                      متاح
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Fast Booking Drawer (Cols 8-12) */}
            <div className="xl:col-span-5 space-y-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 sm:p-5 shadow-sm backdrop-blur-md space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-white shadow-xs"
                      style={{ background: SIGNATURE_GRADIENT }}
                    >
                      <Plus size={15} />
                    </span>
                    <h2 className="text-xs font-black text-slate-900">
                      تأكيد وحفظ الموعد
                    </h2>
                  </div>

                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1 text-[11px] font-black text-sky-600 hover:underline"
                  >
                    <UserPlus size={12} />
                    <span>مريض جديد</span>
                  </Link>
                </div>

                {/* Feedback Messages */}
                <AnimatePresence>
                  {formSuccessMessage && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] font-bold text-emerald-800"
                    >
                      <CheckCircle2
                        size={15}
                        className="text-emerald-600 shrink-0"
                      />
                      <span>{formSuccessMessage}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {formErrorMessage && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] font-bold text-rose-700"
                    >
                      <AlertCircle
                        size={15}
                        className="text-rose-600 shrink-0"
                      />
                      <span>{formErrorMessage}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleConfirmBooking} className="space-y-3">
                  {/* Patient Search */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      المريض المستهدف <span className="text-rose-500">*</span>
                    </label>

                    {!selectedPatient ? (
                      <div className="relative">
                        <div className="relative">
                          <Search
                            size={13}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-sky-600 pointer-events-none"
                          />
                          <input
                            type="text"
                            value={patientQuery}
                            onChange={(e) => setPatientQuery(e.target.value)}
                            placeholder="ابحث بالاسم أو الهاتف أو الرقم القومي..."
                            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-8 pl-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-100"
                          />
                        </div>

                        {patientQuery.trim() && (
                          <div className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                            {patientResults.length > 0 ? (
                              patientResults.map((p) => (
                                <button
                                  key={p._id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedPatient(p);
                                    setPatientQuery("");
                                  }}
                                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-right text-xs hover:bg-sky-50 transition"
                                >
                                  <div className="min-w-0">
                                    <p className="font-black text-slate-800 truncate text-[11px]">
                                      {p.fullName}
                                    </p>
                                    <p className="text-[9.5px] text-slate-400">
                                      {p.clinic?.name || "عيادة عامة"}
                                    </p>
                                  </div>
                                  <span
                                    dir="ltr"
                                    className="text-[10px] font-bold text-slate-600"
                                  >
                                    {p.phone || "—"}
                                  </span>
                                </button>
                              ))
                            ) : (
                              <div className="p-2 text-center">
                                <p className="text-[11px] text-slate-400">
                                  لا يوجد مريض مطابق.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/80 p-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white font-black text-[10px]">
                            {getInitials(selectedPatient.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-xs text-sky-950 truncate">
                              {selectedPatient.fullName}
                            </p>
                            <p
                              dir="ltr"
                              className="text-[10px] font-semibold text-sky-700"
                            >
                              {selectedPatient.phone || "بدون هاتف"}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedPatient(null)}
                          className="rounded p-1 text-sky-700 hover:bg-sky-100 transition"
                          title="تغيير المريض"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}

                    {/* Duplicate Active Booking Alert Warning */}
                    {existingPatientBooking && (
                      <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-rose-900 text-xs font-bold shadow-2xs">
                        <AlertCircle
                          size={15}
                          className="text-rose-600 shrink-0 mt-0.5"
                        />
                        <div>
                          <p className="text-[11px] font-black text-rose-950">
                            المريض مسجل له حجز نشط بالفعل مسبقاً!
                          </p>
                          <p className="mt-0.5 text-[10px] text-rose-700">
                            بتاريخ:{" "}
                            {new Date(
                              existingPatientBooking.appointmentAt,
                            ).toLocaleDateString("ar-EG", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            الساعة{" "}
                            {formatTime12(
                              new Date(
                                existingPatientBooking.appointmentAt,
                              ).toLocaleTimeString("ar-EG", {
                                hour: "2-digit",
                                minute: "2-digit",
                              }),
                            )}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Visit Notes */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      ملاحظات الزيارة أو سبب الكشف
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="فحص دوري، استشارة، نتائج تحاليل..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:bg-white"
                    />
                  </div>

                  {/* Compact Appointment Summary Card */}
                  <div className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between border-b border-sky-100 pb-1.5">
                      <span className="font-black text-sky-950 text-[11px]">
                        ملخص الموعد
                      </span>
                      <span className="font-mono text-[9px] text-sky-700">
                        SUMMARY
                      </span>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">العيادة:</span>
                        <span className="font-bold text-slate-800">
                          {activeFormClinic?.name || "العيادة"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">المريض:</span>
                        <span className="font-bold text-slate-800 truncate max-w-[150px]">
                          {selectedPatient
                            ? selectedPatient.fullName
                            : "لم يحدد"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">التاريخ:</span>
                        <span className="font-bold text-sky-700">
                          {bookingDate}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">التوقيت:</span>
                        <span className="font-bold text-emerald-700">
                          {selectedTimeSlot
                            ? formatTime12(selectedTimeSlot)
                            : "لم يحدد"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Submit Confirmation Button */}
                  <button
                    type="submit"
                    disabled={
                      !selectedPatient ||
                      !selectedTimeSlot ||
                      submitting ||
                      isOffDay ||
                      !!existingPatientBooking
                    }
                    className="w-full inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-black text-white shadow-sm shadow-sky-600/25 transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    {submitting ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>جارٍ الحفظ...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={15} />
                        <span>
                          {selectedTimeSlot
                            ? `تأكيد الموعد (${formatTime12(selectedTimeSlot)})`
                            : "حدد موعداً أولاً"}
                        </span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* ── Schedule Agenda Table ── */}
          <div
            className="rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 sm:p-5 shadow-sm backdrop-blur-md space-y-3.5"
            id="printable-schedule"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
                  <FileText size={14} />
                </span>
                <h2 className="text-xs font-black text-slate-900">
                  جدول المواعيد
                </h2>
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setAgendaFilter("selected-date")}
                    className={`rounded px-2.5 py-0.5 transition-all ${
                      agendaFilter === "selected-date"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    اليوم ({bookingDate})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgendaFilter("all")}
                    className={`rounded px-2.5 py-0.5 transition-all ${
                      agendaFilter === "all"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    الكل
                  </button>
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 outline-none"
                >
                  <option value="all">كل الحالات</option>
                  <option value="مؤكد">مؤكد</option>
                  <option value="قيد الانتظار">قيد الانتظار</option>
                  <option value="مكتمل">مكتمل</option>
                  <option value="ملغي">ملغي</option>
                </select>

                <div className="relative min-w-[130px]">
                  <Search
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث..."
                    className="h-7 w-full rounded-lg border border-slate-200 bg-slate-50 pr-7 pl-2 text-[11px] outline-none focus:border-sky-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Table Data */}
            {loading ? (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <RefreshCw size={20} className="animate-spin text-sky-600" />
                <p className="mt-2 text-xs font-bold text-slate-700">
                  تحميل المواعيد...
                </p>
              </div>
            ) : filteredScheduleAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center">
                <CalendarDays size={22} className="text-slate-400" />
                <h4 className="mt-1.5 text-xs font-bold text-slate-800">
                  لا توجد مواعيد مسجلة
                </h4>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-500 text-[10.5px] font-black">
                      <th className="py-2 px-2.5">رقم</th>
                      <th className="py-2 px-2.5">الوقت</th>
                      <th className="py-2 px-2.5">المريض والهاتف</th>
                      <th className="py-2 px-2.5">الحالة</th>
                      <th className="py-2 px-2.5 text-left">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-bold">
                    {paginatedScheduleAppointments.map((appt, idx) => {
                      const apptDate = new Date(appt.appointmentAt);
                      const timeFormatted = apptDate.toLocaleTimeString(
                        "ar-EG",
                        {
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      );
                      const dateFormatted = apptDate.toLocaleDateString(
                        "ar-EG",
                        {
                          day: "numeric",
                          month: "short",
                        },
                      );

                      const status = appt.status || "مؤكد";
                      const isConfirmed =
                        status === "مؤكد" || status === "محجوز";
                      const isWaiting = status === "قيد الانتظار";
                      const isCompleted = status === "مكتمل";

                      return (
                        <tr
                          key={appt._id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-2.5 px-2.5 font-mono text-[10px] text-slate-400">
                            #
                            {String(
                              (currentPage - 1) * PAGE_SIZE + idx + 1,
                            ).padStart(2, "0")}
                          </td>

                          <td className="py-2.5 px-2.5">
                            <div className="flex items-center gap-1 text-slate-900 text-[11px]">
                              <Clock size={11} className="text-sky-600" />
                              <span>{timeFormatted}</span>
                            </div>
                            <span className="text-[9.5px] text-slate-400">
                              {dateFormatted}
                            </span>
                          </td>

                          <td className="py-2.5 px-2.5 min-w-[140px]">
                            <div className="flex items-center gap-1.5">
                              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-sky-100 text-sky-800 text-[10px] font-black">
                                {getInitials(appt.patient?.fullName)}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  to={
                                    appt.patient?._id
                                      ? `/patient-profile/${appt.patient._id}`
                                      : "#"
                                  }
                                  className="truncate block font-black text-slate-900 hover:text-sky-600 transition text-[11px]"
                                >
                                  {appt.patient?.fullName || "مريض غير مسجل"}
                                </Link>
                                <span
                                  dir="ltr"
                                  className="text-[9.5px] text-slate-400 font-semibold block"
                                >
                                  {appt.patient?.phone || "بدون هاتف"}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-2.5 px-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.2 text-[9.5px] font-black border ${
                                isConfirmed
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : isWaiting
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : isCompleted
                                      ? "bg-slate-100 text-slate-600 border-slate-200"
                                      : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {isConfirmed && (
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              )}
                              <span>{status}</span>
                            </span>
                          </td>

                          <td className="py-2.5 px-2.5 text-left">
                            <div className="flex items-center justify-end gap-1">
                              {appt.patient?._id && (
                                <Link
                                  to={`/patient-profile/${appt.patient._id}`}
                                  title="بدء الكشف الطبي"
                                  className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 hover:bg-sky-100 transition"
                                >
                                  <Stethoscope size={11} />
                                  <span>كشف</span>
                                </Link>
                              )}

                              {!isCompleted && status !== "ملغي" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateStatus(appt._id, "مكتمل")
                                  }
                                  title="تحديد كمكتمل"
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition"
                                >
                                  <Check size={11} />
                                  <span>إكمال</span>
                                </button>
                              )}

                              {appt.patient?.phone && (
                                <button
                                  type="button"
                                  onClick={() => sendWhatsAppReminder(appt)}
                                  title="تذكير واتساب"
                                  className="rounded p-1 text-emerald-600 hover:bg-emerald-50 transition"
                                >
                                  <MessageSquare size={12} />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setAppointmentToDelete(appt)}
                                title="إلغاء الموعد"
                                className="rounded p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
                    <span>
                      صفحة {currentPage} من {totalPages}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        className="rounded border px-2 py-0.5 font-bold disabled:opacity-40"
                      >
                        السابق
                      </button>
                      <button
                        type="button"
                        disabled={currentPage === totalPages}
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        className="rounded border px-2 py-0.5 font-bold disabled:opacity-40"
                      >
                        التالي
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ════════════ FIXED BOTTOM BAR: CLINICS SELECTOR ════════════ */}
      <aside
        className={`fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2.5 px-3 sm:px-6 shadow-[0_-8px_30px_rgb(0,0,0,0.08)] select-none transition-[right] duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${
          sidebarCollapsed ? "lg:right-24" : "lg:right-72"
        }`}
      >
        <div className="mx-auto max-w-[1600px] w-full flex items-center gap-3">
          {/* Label Indicator */}
          <div className="hidden sm:flex items-center gap-2 shrink-0 border-l border-slate-200 pl-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
              <Building2 size={16} />
            </span>
            <div>
              <h4 className="text-xs font-black text-slate-800 leading-tight">
                اختر العيادة:
              </h4>
              <span className="text-[10px] font-bold text-slate-400">
                {availableClinics.length} عيادات
              </span>
            </div>
          </div>

          {/* Smooth Touch & Horizontal Wheel Scroll Container */}
          <div className="flex flex-1 items-center gap-2 overflow-x-auto min-w-0 max-w-full pb-1 scrollbar-thin touch-pan-x overscroll-x-contain">
            {availableClinics.map((clinic) => {
              const isSelected = selectedFormClinicId === clinic._id;
              const capInfo = clinicCapacities[clinic._id] || {
                remaining: 0,
                isFull: false,
              };

              return (
                <button
                  key={clinic._id}
                  type="button"
                  onClick={() => {
                    setSelectedFormClinicId(clinic._id);
                    setFormErrorMessage("");
                  }}
                  className={`group relative flex items-center gap-2 rounded-2xl px-3.5 py-1.5 text-xs font-black transition-all shrink-0 active:scale-95 border ${
                    isSelected
                      ? "text-white border-sky-400 shadow-md shadow-sky-600/25 ring-2 ring-sky-300"
                      : "bg-white border-slate-200 text-slate-700 hover:border-sky-300 hover:bg-sky-50/50"
                  }`}
                  style={isSelected ? { background: SIGNATURE_GRADIENT } : {}}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="activeClinicBottomPill"
                      className="absolute inset-0 rounded-2xl -z-10 pointer-events-none"
                    />
                  )}

                  <Building2
                    size={14}
                    className={isSelected ? "text-white" : "text-sky-600"}
                  />

                  {/* Clinic Name & Work Shift */}
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{clinic.name}</span>
                    <span
                      className={`hidden md:inline text-[10px] font-medium ${
                        isSelected ? "text-sky-100" : "text-slate-400"
                      }`}
                    >
                      ({formatShiftHour(clinic.shiftStart)} -{" "}
                      {formatShiftHour(clinic.shiftEnd)})
                    </span>
                  </div>

                  {/* Spot Badge */}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9.5px] font-black border ${
                      isSelected
                        ? "bg-white/20 text-white border-white/30"
                        : capInfo.isFull
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {capInfo.isFull ? "مكتمل" : `${capInfo.remaining} متاح`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* ════════════ ADMIN SCHEDULE CONFIG MODAL ════════════ */}
      <AnimatePresence>
        {showScheduleModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md overflow-y-auto"
            dir="rtl"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !savingSchedule && setShowScheduleModal(false)}
              className="fixed inset-0"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ type: "spring", damping: 26, stiffness: 320 }}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl backdrop-blur-xl my-6"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    <Settings2 size={18} />
                  </span>
                  <div>
                    <h2 className="text-sm font-black text-slate-900">
                      إعدادات جدول وسعة الاستقبال
                    </h2>
                    <p className="text-[10px] text-slate-500">
                      تحديد أوقات العمل الرسمية وسقف الحالات
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  disabled={savingSchedule}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-slate-700 transition active:scale-95"
                  title="إغلاق"
                >
                  <X size={15} />
                </button>
              </div>

              <AnimatePresence>
                {scheduleModalNotice && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="px-5 pt-3"
                  >
                    <div
                      className={`flex items-center gap-1.5 rounded-xl p-2.5 text-xs font-bold ${
                        scheduleModalNotice.includes("بنجاح")
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border border-rose-200 bg-rose-50 text-rose-800"
                      }`}
                    >
                      <Sparkles size={14} className="shrink-0" />
                      <span>{scheduleModalNotice}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <form
                onSubmit={handleSaveScheduleSettings}
                className="p-5 space-y-4 max-h-[80vh] overflow-y-auto"
              >
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                    <Building2 size={13} className="text-sky-600" />
                    <span>العيادة المستهدفة</span>
                  </label>
                  <select
                    value={editingClinicId}
                    onChange={(e) => handleModalClinicChange(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-black text-slate-800 outline-none transition focus:border-sky-500"
                  >
                    {clinics.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} {c.specialty ? `— (${c.specialty})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                      <Calendar size={13} className="text-sky-600" />
                      <span>أيام الاستقبال</span>
                    </label>
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingWorkDays(DAYS_OF_WEEK.map((d) => d.id))
                        }
                        className="font-bold text-sky-600 hover:underline"
                      >
                        طوال الأسبوع
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => setEditingWorkDays([0, 1, 2, 3, 4, 6])}
                        className="font-bold text-slate-600 hover:underline"
                      >
                        السبت - الخميس
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                    {DAYS_OF_WEEK.map((day) => {
                      const isActive = editingWorkDays.includes(day.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => {
                            setEditingWorkDays((prev) =>
                              isActive
                                ? prev.filter((id) => id !== day.id)
                                : [...prev, day.id],
                            );
                          }}
                          className={`flex flex-col items-center justify-center py-2 rounded-xl border text-xs font-black transition-all active:scale-95 ${
                            isActive
                              ? "border-sky-600 bg-sky-600 text-white shadow-xs"
                              : "border-slate-200/80 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <span
                            className={`text-[8.5px] font-bold ${
                              isActive ? "text-sky-100" : "text-slate-400"
                            }`}
                          >
                            {day.short}
                          </span>
                          <span className="mt-0.5 text-[11px]">
                            {day.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-2">
                  <label className="flex items-center gap-1 text-xs font-black text-slate-800">
                    <Clock size={13} className="text-sky-600" />
                    <span>ساعات العمل اليومية (12 ساعة)</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="mb-0.5 block text-[10px] font-bold text-slate-500">
                        بداية الوردية
                      </span>
                      <select
                        required
                        value={editingShiftStart.split(":")[0]}
                        onChange={(e) =>
                          setEditingShiftStart(`${e.target.value}:00`)
                        }
                        className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-black text-slate-800 outline-none transition focus:border-sky-500"
                      >
                        {HOURS_OF_DAY.map((hour) => (
                          <option key={hour} value={hour}>
                            {formatShiftHour(`${hour}:00`)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="mb-0.5 block text-[10px] font-bold text-slate-500">
                        نهاية الوردية
                      </span>
                      <select
                        required
                        value={editingShiftEnd.split(":")[0]}
                        onChange={(e) =>
                          setEditingShiftEnd(`${e.target.value}:00`)
                        }
                        className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-black text-slate-800 outline-none transition focus:border-sky-500"
                      >
                        {HOURS_OF_DAY.map((hour) => (
                          <option key={hour} value={hour}>
                            {formatShiftHour(`${hour}:00`)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="flex items-center gap-1 text-xs font-black text-slate-800">
                        <Users size={13} className="text-sky-600" />
                        <span>سعة الحالات في الساعة</span>
                      </label>
                    </div>
                    <span className="text-[10px] font-bold text-sky-800">
                      ~ {Math.floor(60 / Math.max(1, editingCasesPerHour))}{" "}
                      دقيقة لكل كشف
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCasesPerHour((prev) => Math.max(1, prev - 1))
                      }
                      disabled={editingCasesPerHour <= 1}
                      className="flex h-9 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 disabled:opacity-40"
                    >
                      <Minus size={14} />
                    </button>

                    <div className="flex h-9 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 shadow-inner">
                      <span className="text-base font-black text-slate-900">
                        {editingCasesPerHour}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 mr-1.5">
                        حالات / ساعة
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingCasesPerHour((prev) => Math.min(60, prev + 1))
                      }
                      disabled={editingCasesPerHour >= 60}
                      className="flex h-9 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-100 active:scale-95 disabled:opacity-40"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowScheduleModal(false)}
                    disabled={savingSchedule}
                    className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    إلغاء
                  </button>

                  <button
                    type="submit"
                    disabled={savingSchedule || editingWorkDays.length === 0}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl px-5 text-xs font-black text-white shadow-sm transition active:scale-95 disabled:opacity-40"
                    style={{ background: SIGNATURE_GRADIENT }}
                  >
                    {savingSchedule ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" />
                        <span>جارٍ الحفظ...</span>
                      </>
                    ) : (
                      <>
                        <Check size={14} />
                        <span>حفظ التعديلات</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Delete Confirmation Modal ── */}
      <AnimatePresence>
        {appointmentToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100 mb-3">
                <AlertCircle size={20} />
              </div>

              <h3 className="text-sm font-black text-slate-900">
                هل تريد إلغاء هذا الحجز؟
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                سيتم حذف موعد المريض{" "}
                <b className="text-slate-800">
                  "{appointmentToDelete.patient?.fullName || "المريض"}"
                </b>{" "}
                المحدد بتاريخ{" "}
                <b className="text-slate-800">
                  {new Date(appointmentToDelete.appointmentAt).toLocaleString(
                    "ar-EG",
                    {
                      dateStyle: "medium",
                      timeStyle: "short",
                    },
                  )}
                </b>
              </p>

              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAppointmentToDelete(null)}
                  disabled={isDeleting}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  تراجع
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteAppointment}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 transition disabled:opacity-50"
                >
                  {isDeleting ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : (
                    <Trash2 size={12} />
                  )}
                  <span>نعم، إلغاء الحجز</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
