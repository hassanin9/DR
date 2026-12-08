export const SIGNATURE_GRADIENT =
  "linear-gradient(135deg, #802039 0%, #b83253 50%, #d04d6d 100%)";

export const QUICK_SYMPTOMS = [
  "ألم",
  "نزيف",
  "إفرازات",
  "اضطراب الدورة",
  "تأخر الدورة",
  "غثيان",
  "قيء",
  "دوخة",
  "حمى",
  "حرقان بول",
  "تورم بالقدمين",
];

export const VISIT_STATUS_OPTIONS = ["مكتمل", "انتظار", "ملغى"];

export function getInitials(name) {
  if (!name) return "؟";
  const parts = String(name).trim().split(/\s+/);
  return parts.length >= 2 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2);
}

export function formatArDate(dateVal, includeWeekday = false) {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("ar-EG", {
    ...(includeWeekday ? { weekday: "long" } : {}),
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function toInputDate(dateVal) {
  if (!dateVal) return "";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export function computeEddFromLmp(lmpStr) {
  if (!lmpStr) return "";
  const d = new Date(lmpStr);
  if (Number.isNaN(d.getTime())) return "";
  const edd = new Date(d.getTime() + 280 * 24 * 60 * 60 * 1000);
  return edd.toISOString().split("T")[0];
}

export function computePregnancyMetrics(pregnancy) {
  if (!pregnancy) return null;
  let edd = pregnancy.eddDate ? new Date(pregnancy.eddDate) : null;
  if ((!edd || Number.isNaN(edd.getTime())) && pregnancy.lmpDate) {
    const lmp = new Date(pregnancy.lmpDate);
    if (!Number.isNaN(lmp.getTime())) {
      edd = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000);
    }
  }
  if (!edd || Number.isNaN(edd.getTime())) {
    return {
      weeks: 0,
      days: 0,
      totalDays: 0,
      month: 1,
      trimester: 1,
      trimesterLabel: "الثلث الأول",
      daysRemaining: null,
      progressPercent: 0,
      eddFormatted: "غير محدد",
    };
  }

  const now = new Date();
  const lmpMs = edd.getTime() - 280 * 24 * 60 * 60 * 1000;
  const diffDays = Math.max(0, Math.floor((now.getTime() - lmpMs) / (24 * 60 * 60 * 1000)));
  const weeks = Math.floor(diffDays / 7);
  const days = diffDays % 7;
  const daysRemaining = Math.ceil((edd.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
  const month = Math.min(9, Math.max(1, Math.ceil(weeks / 4.33) || 1));

  let trimester = 1;
  let trimesterLabel = "الثلث الأول (1 - 13 أسبوع)";
  if (weeks >= 28) {
    trimester = 3;
    trimesterLabel = "الثلث الثالث (28 - 40+ أسبوع)";
  } else if (weeks >= 14) {
    trimester = 2;
    trimesterLabel = "الثلث الثاني (14 - 27 أسبوع)";
  }

  const progressPercent = Math.min(100, Math.max(0, Math.round((diffDays / 280) * 100)));

  return {
    weeks,
    days,
    totalDays: diffDays,
    month,
    trimester,
    trimesterLabel,
    daysRemaining,
    progressPercent,
    eddFormatted: formatArDate(edd),
  };
}
