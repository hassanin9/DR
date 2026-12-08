import { useMemo, useState } from "react";
import { Search, Star, Clock, Plus, X, Sparkles, Check } from "lucide-react";
import { api } from "../../api";

export default function DiagnosisPicker({
  templates = [],
  selectedDiagnoses = [],
  onChange,
  onToggleFavorite,
  canEditTemplates = false,
}) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [customDiag, setCustomDiag] = useState("");

  const diagnosisList = useMemo(
    () => templates.filter((t) => t.type === "diagnosis"),
    [templates],
  );

  const categories = useMemo(() => {
    const cats = new Set(diagnosisList.map((d) => d.category || "عام"));
    return ["الكل", ...Array.from(cats)];
  }, [diagnosisList]);

  const favorites = useMemo(
    () => diagnosisList.filter((d) => d.isFavorite),
    [diagnosisList],
  );

  const recentlyUsed = useMemo(
    () =>
      diagnosisList
        .filter((d) => d.lastUsedAt || d.usageCount > 0)
        .sort((a, b) => new Date(b.lastUsedAt || 0) - new Date(a.lastUsedAt || 0))
        .slice(0, 6),
    [diagnosisList],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diagnosisList.filter((d) => {
      if (activeCategory !== "الكل" && d.category !== activeCategory) return false;
      if (!q) return true;
      return (
        String(d.nameAr || "").toLowerCase().includes(q) ||
        String(d.nameEn || "").toLowerCase().includes(q) ||
        String(d.category || "").toLowerCase().includes(q)
      );
    });
  }, [diagnosisList, activeCategory, search]);

  // Similar suggestions when typing in search (never auto-selected)
  const similarSuggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
    if (tokens.length === 0) return [];
    return diagnosisList
      .filter((d) => {
        const text = `${d.nameAr} ${d.nameEn} ${d.defaultNotes || ""}`.toLowerCase();
        const isExact = String(d.nameAr).toLowerCase() === q || String(d.nameEn).toLowerCase() === q;
        if (isExact) return false;
        return tokens.some((tok) => text.includes(tok));
      })
      .slice(0, 4);
  }, [diagnosisList, search]);

  const isSelected = (nameAr) =>
    selectedDiagnoses.some((item) => item.nameAr === nameAr);

  const toggleDiagnosis = (diag) => {
    if (isSelected(diag.nameAr)) {
      onChange(selectedDiagnoses.filter((item) => item.nameAr !== diag.nameAr));
    } else {
      onChange([
        ...selectedDiagnoses,
        {
          templateId: diag._id,
          nameAr: diag.nameAr,
          nameEn: diag.nameEn || "",
          category: diag.category || "",
          notes: diag.defaultNotes || "",
          isCustom: false,
        },
      ]);
      if (diag._id) {
        api(`/obgyn/templates/${diag._id}/use`, { method: "POST", showLoading: false }).catch(() => {});
      }
    }
  };

  const addCustomDiagnosis = () => {
    const clean = customDiag.trim();
    if (!clean) return;
    if (!isSelected(clean)) {
      onChange([
        ...selectedDiagnoses,
        {
          nameAr: clean,
          nameEn: "",
          category: "تشخيص يدوي",
          notes: "",
          isCustom: true,
        },
      ]);
    }
    setCustomDiag("");
  };

  const updateItemNotes = (idx, notes) => {
    const next = [...selectedDiagnoses];
    next[idx] = { ...next[idx], notes };
    onChange(next);
  };

  const removeSelected = (idx) => {
    onChange(selectedDiagnoses.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5">
      {/* Search + Custom Add */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث سريع عن التشخيص (عربي / English)..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-9 pl-3 text-xs text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={customDiag}
            onChange={(e) => setCustomDiag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomDiagnosis();
              }
            }}
            placeholder="أو اكتب تشخيصاً يدوياً غير موجود..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
          <button
            type="button"
            onClick={addCustomDiagnosis}
            className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 transition shrink-0"
          >
            <Plus size={13} />
            <span>إضافة</span>
          </button>
        </div>
      </div>

      {/* Similar Suggestions (non-automatic) */}
      {similarSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-200/70 bg-amber-50/60 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
            <Sparkles size={12} />
            اقتراحات مشابهة:
          </span>
          {similarSuggestions.map((s) => (
            <button
              key={s._id}
              type="button"
              onClick={() => toggleDiagnosis(s)}
              className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                isSelected(s.nameAr)
                  ? "border-sky-600 bg-sky-600 text-white"
                  : "border-amber-200 bg-white text-amber-900 hover:bg-amber-100"
              }`}
            >
              {s.nameAr}
            </button>
          ))}
        </div>
      )}

      {/* Favorites & Recently Used */}
      {(favorites.length > 0 || recentlyUsed.length > 0) && !search && (
        <div className="space-y-2">
          {favorites.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                <Star size={12} className="fill-amber-400 text-amber-500" />
                المفضلة:
              </span>
              {favorites.map((d) => (
                <button
                  key={`fav-${d._id}`}
                  type="button"
                  onClick={() => toggleDiagnosis(d)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    isSelected(d.nameAr)
                      ? "border-sky-600 bg-sky-600 text-white"
                      : "border-amber-200 bg-white text-slate-700 hover:border-sky-300"
                  }`}
                >
                  {d.nameAr}
                </button>
              ))}
            </div>
          )}

          {recentlyUsed.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <Clock size={12} />
                الأكثر/آخر استخداماً:
              </span>
              {recentlyUsed.map((d) => (
                <button
                  key={`rec-${d._id}`}
                  type="button"
                  onClick={() => toggleDiagnosis(d)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    isSelected(d.nameAr)
                      ? "border-sky-600 bg-sky-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-sky-300"
                  }`}
                >
                  {d.nameAr}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Categories Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`shrink-0 rounded-xl px-3 py-1 text-[11px] font-bold transition ${
              activeCategory === cat
                ? "bg-sky-600 text-white shadow-2xs"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Diagnoses Grid */}
      <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 pr-0.5">
        {filtered.map((diag) => {
          const active = isSelected(diag.nameAr);
          return (
            <div
              key={diag._id}
              className={`flex items-center justify-between gap-1 rounded-xl border px-2.5 py-1.5 text-xs transition ${
                active
                  ? "border-sky-500 bg-sky-50 text-sky-900 font-bold"
                  : "border-slate-200/80 bg-white text-slate-700 hover:border-sky-300"
              }`}
            >
              <button
                type="button"
                onClick={() => toggleDiagnosis(diag)}
                className="flex flex-1 items-center gap-1.5 text-right min-w-0"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    active
                      ? "border-sky-600 bg-sky-600 text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {active && <Check size={11} />}
                </span>
                <span className="truncate">{diag.nameAr}</span>
              </button>

              {canEditTemplates && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite?.(diag)}
                  title={diag.isFavorite ? "إزالة من المفضلة" : "حفظ في المفضلة"}
                  className="p-0.5 text-slate-400 hover:text-amber-500 shrink-0"
                >
                  <Star
                    size={13}
                    className={diag.isFavorite ? "fill-amber-400 text-amber-500" : ""}
                  />
                </button>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="col-span-full py-3 text-center text-xs text-slate-400">
            لا توجد تشخيصات مطابقة — يمكنك إضافتها يدوياً من الأعلى.
          </p>
        )}
      </div>

      {/* Selected Diagnoses with Per-Diagnosis Notes */}
      {selectedDiagnoses.length > 0 && (
        <div className="space-y-2 border-t border-slate-200 pt-2.5">
          <span className="text-[11px] font-bold text-sky-800 block">
            التشخيصات المختارة ({selectedDiagnoses.length}):
          </span>
          <div className="space-y-2">
            {selectedDiagnoses.map((item, idx) => (
              <div
                key={`${item.nameAr}-${idx}`}
                className="rounded-xl border border-sky-200 bg-white p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-black text-sky-900 truncate">
                      {item.nameAr}
                    </span>
                    {item.nameEn && (
                      <span className="text-[10px] text-slate-400 truncate" dir="ltr">
                        ({item.nameEn})
                      </span>
                    )}
                    {item.isCustom && (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        يدوي
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSelected(idx)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X size={13} />
                  </button>
                </div>
                <input
                  type="text"
                  value={item.notes || ""}
                  onChange={(e) => updateItemNotes(idx, e.target.value)}
                  placeholder="تفاصيل أو ملاحظات خاصة بهذا التشخيص (اختياري)..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[11px] text-slate-700 outline-none focus:border-sky-400 focus:bg-white"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
