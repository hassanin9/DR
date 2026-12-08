import { useMemo, useState } from "react";
import { Sparkles, AlertCircle, Copy, Check, HelpCircle } from "lucide-react";
import { computePregnancyMetrics, formatArDate } from "./obgynHelpers";

export default function ClinicalSummaryAssistant({
  patient,
  visits = [],
  pregnancies = [],
  tests = [],
}) {
  const [copied, setCopied] = useState(false);

  const activePregnancy = useMemo(
    () => pregnancies.find((p) => p.status === "حمل مستمر") || null,
    [pregnancies],
  );
  const pregMetrics = useMemo(
    () => computePregnancyMetrics(activePregnancy),
    [activePregnancy],
  );

  const summary = useMemo(() => {
    const h = patient?.obgynHistory || {};
    const allergies = (h.allergies || []).map((a) => a.text).filter(Boolean);
    const chronics = (h.chronicDiseases || []).map((a) => a.text).filter(Boolean);
    const surgeries = (h.previousSurgeries || []).map((a) => a.text).filter(Boolean);
    const recentVisits = visits.slice(0, 3);
    const abnormalOrUnreviewed = tests.filter((t) => t.isAbnormal || !t.reviewed);

    const hasEnoughData =
      visits.length > 0 ||
      pregnancies.length > 0 ||
      tests.length > 0 ||
      allergies.length > 0 ||
      chronics.length > 0;

    const suggestedQuestions = [];
    if (!h.menstrualHistory?.lastPeriodDate && !activePregnancy) {
      suggestedQuestions.push("ما هو تاريخ أول يوم من آخر دورة شهرية (LMP) وهل الدورة منتظمة؟");
    }
    if (allergies.length === 0) {
      suggestedQuestions.push("هل توجد أي حساسية دوائية أو غذائية غير مسجلة؟");
    }
    if (activePregnancy) {
      suggestedQuestions.push("هل توجد حركة جنين منتظمة أو أعراض مثل صداع شديد أو تورم أو نزيف؟");
    }
    if (abnormalOrUnreviewed.length > 0) {
      suggestedQuestions.push("مراجعة نتائج التحاليل المعلقة/غير الطبيعية مع المريضة.");
    }

    const draftLines = [
      `ملخص مراجعة ملف المريضة: ${patient?.fullName || ""} (${patient?.age || "—"} سنة)`,
      chronics.length ? `- الأمراض المزمنة: ${chronics.join("، ")}` : "- الأمراض المزمنة: لا توجد بيانات مسجلة",
      allergies.length ? `- الحساسية: ${allergies.join("، ")}` : "- الحساسية: لا توجد بيانات مسجلة",
      surgeries.length ? `- العمليات السابقة: ${surgeries.join("، ")}` : null,
      activePregnancy && pregMetrics
        ? `- الحمل الحالي: عمر الحمل ${pregMetrics.weeks} أسبوع و ${pregMetrics.days} يوم (الثلث ${pregMetrics.trimester})، الولادة المتوقعة ${pregMetrics.eddFormatted}`
        : null,
      recentVisits.length
        ? `- آخر زيارة (${formatArDate(recentVisits[0].visitDate)}): ${recentVisits[0].title} — التشخيص المسجل: ${recentVisits[0].diagnosis || recentVisits[0].notes || "غير محدد"}`
        : "- الزيارات السابقة: لا توجد زيارات مسجلة بعد.",
      abnormalOrUnreviewed.length
        ? `- تحاليل تحتاج مراجعة: ${abnormalOrUnreviewed.map((t) => `${t.testName} (${t.resultValue})`).join("، ")}`
        : null,
    ].filter(Boolean);

    return {
      hasEnoughData,
      allergies,
      chronics,
      recentVisits,
      abnormalOrUnreviewed,
      suggestedQuestions,
      draftText: draftLines.join("\n"),
    };
  }, [patient, visits, pregnancies, tests, activePregnancy, pregMetrics]);

  const copyDraft = () => {
    navigator.clipboard?.writeText(summary.draftText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-sky-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-200">
              <Sparkles size={16} />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                المساعد الملخص للملف الطبي (محلي وآمن)
              </h3>
              <p className="text-[11px] text-slate-500">
                يلخص البيانات المسجلة محلياً فقط دون إرسال أي بيانات لجهات خارجية
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={copyDraft}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
            <span>{copied ? "تم نسخ المسودة" : "نسخ مسودة الملخص"}</span>
          </button>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] font-bold text-amber-900 flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0 text-amber-600" />
          <span>
            ضابط طبي: هذا الملخص أداة تنظيمية مساعدة للمراجعة فقط؛ لا يصدر تشخيصاً نهائياً ولا يصف دواءً أو جرعة، والقرار الطبي الكامل للطبيب المعالج.
          </span>
        </div>

        {!summary.hasEnoughData ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
            البيانات المسجلة حالياً غير كافية لتوليد ملخص سريري متكامل. أضيفي زيارة أو تاريخاً طبياً أو تحليلاً أولاً.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
              <div className="font-black text-slate-800">مسودة الملخص السريع:</div>
              <pre className="whitespace-pre-wrap font-sans leading-relaxed text-slate-700">
                {summary.draftText}
              </pre>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
              <div className="font-black text-slate-800 flex items-center gap-1.5">
                <HelpCircle size={14} className="text-sky-600" />
                <span>أسئلة ونقاط مقترحة للمراجعة مع المريضة:</span>
              </div>
              {summary.suggestedQuestions.length > 0 ? (
                <ul className="space-y-1.5 list-disc list-inside text-slate-700">
                  {summary.suggestedQuestions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">جميع البيانات الأساسية متوفرة حالياً.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
