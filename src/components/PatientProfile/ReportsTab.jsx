import { useState } from "react";
import { Printer, FileText } from "lucide-react";
import { SIGNATURE_GRADIENT, computePregnancyMetrics, formatArDate } from "./obgynHelpers";

export default function ReportsTab({
  patient,
  visits = [],
  pregnancies = [],
  tests = [],
}) {
  const [includeHistory, setIncludeHistory] = useState(true);
  const [includePregnancy, setIncludePregnancy] = useState(true);
  const [includeVisits, setIncludeVisits] = useState(true);
  const [includeTests, setIncludeTests] = useState(true);

  const activePregnancy = pregnancies.find((p) => p.status === "حمل مستمر") || pregnancies[0];
  const pregMetrics = computePregnancyMetrics(activePregnancy);
  const h = patient?.obgynHistory || {};

  return (
    <div className="space-y-5">
      {/* Controls (Hidden on Print) */}
      <div className="print:hidden rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
          <span className="flex items-center gap-1.5 text-slate-900 font-black">
            <FileText size={16} className="text-sky-600" />
            تخصيص التقرير الطبي:
          </span>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={includeHistory} onChange={(e) => setIncludeHistory(e.target.checked)} />
            <span>التاريخ الطبي</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={includePregnancy} onChange={(e) => setIncludePregnancy(e.target.checked)} />
            <span>متابعة الحمل</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={includeVisits} onChange={(e) => setIncludeVisits(e.target.checked)} />
            <span>الزيارات</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={includeTests} onChange={(e) => setIncludeTests(e.target.checked)} />
            <span>التحاليل</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-2xl px-5 py-2 text-xs font-bold text-white shadow-sm"
          style={{ background: SIGNATURE_GRADIENT }}
        >
          <Printer size={15} />
          <span>طباعة / تصدير PDF</span>
        </button>
      </div>

      {/* Printable Report Sheet */}
      <div
        id="printable-obgyn-report"
        className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between border-b-2 border-sky-600 pb-4">
          <div>
            <h2 className="text-lg font-black text-slate-900">تقرير طبي — عيادة النساء والتوليد</h2>
            <p className="text-slate-500 mt-0.5">تاريخ إصدار التقرير: {formatArDate(new Date())}</p>
          </div>
          <div className="text-left">
            <div className="font-black text-slate-900 text-sm">{patient?.fullName}</div>
            <div className="text-slate-500">
              العمر: {patient?.age} سنة · الهاتف: {patient?.phone}
            </div>
          </div>
        </div>

        {includeHistory && (
          <div className="space-y-2">
            <h3 className="text-sm font-black text-sky-900 border-b border-slate-100 pb-1">1. ملخص التاريخ الطبي</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
              <div><b>الأمراض المزمنة:</b> {(h.chronicDiseases || []).map((x) => x.text).join("، ") || "لا يوجد"}</div>
              <div><b>الحساسية:</b> {(h.allergies || []).map((x) => x.text).join("، ") || "لا يوجد"}</div>
              <div><b>العمليات السابقة:</b> {(h.previousSurgeries || []).map((x) => x.text).join("، ") || "لا يوجد"}</div>
              <div><b>الأدوية الحالية:</b> {(h.currentMedications || []).map((x) => x.text).join("، ") || "لا يوجد"}</div>
            </div>
            {patient?.medicalNotes && (
              <div className="text-slate-700"><b>ملاحظات طبية عامة:</b> {patient.medicalNotes}</div>
            )}
          </div>
        )}

        {includePregnancy && activePregnancy && pregMetrics && (
          <div className="space-y-2">
            <h3 className="text-sm font-black text-sky-900 border-b border-slate-100 pb-1">2. حالة الحمل</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
              <div><b>الحالة:</b> {activePregnancy.status}</div>
              <div><b>عمر الحمل:</b> {pregMetrics.weeks} أسبوع + {pregMetrics.days} يوم</div>
              <div><b>الولادة المتوقعة:</b> {pregMetrics.eddFormatted}</div>
              <div><b>G/P/A:</b> {activePregnancy.gravida}/{activePregnancy.para}/{activePregnancy.abortions}</div>
            </div>
          </div>
        )}

        {includeVisits && (
          <div className="space-y-2">
            <h3 className="text-sm font-black text-sky-900 border-b border-slate-100 pb-1">
              3. سجل الزيارات الطبية ({visits.length})
            </h3>
            <div className="space-y-2">
              {visits.slice(0, 15).map((v) => (
                <div key={v._id} className="rounded-xl border border-slate-200 p-3 space-y-1">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{v.title}</span>
                    <span className="text-slate-500">{formatArDate(v.visitDate || v.createdAt)}</span>
                  </div>
                  <div className="text-slate-700">
                    <b>التشخيص:</b> {v.diagnosis || v.notes || "—"}
                  </div>
                  {v.treatmentPlan && (
                    <div className="text-slate-700"><b>العلاج:</b> {v.treatmentPlan}</div>
                  )}
                </div>
              ))}
              {visits.length === 0 && <p className="text-slate-400">لا توجد زيارات مسجلة.</p>}
            </div>
          </div>
        )}

        {includeTests && (
          <div className="space-y-2">
            <h3 className="text-sm font-black text-sky-900 border-b border-slate-100 pb-1">
              4. سجل التحاليل والفحوصات ({tests.length})
            </h3>
            <table className="w-full text-right border border-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-2 border-b">التحليل</th>
                  <th className="p-2 border-b">التاريخ</th>
                  <th className="p-2 border-b">النتيجة</th>
                  <th className="p-2 border-b">المجال المرجعي</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((t) => (
                  <tr key={t._id} className="border-b border-slate-100">
                    <td className="p-2 font-bold">{t.testName}</td>
                    <td className="p-2">{formatArDate(t.testDate)}</td>
                    <td className="p-2">{t.resultValue} {t.unit}</td>
                    <td className="p-2">{t.referenceRange || "—"}</td>
                  </tr>
                ))}
                {tests.length === 0 && (
                  <tr><td colSpan={4} className="p-3 text-center text-slate-400">لا توجد تحاليل مسجلة.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
