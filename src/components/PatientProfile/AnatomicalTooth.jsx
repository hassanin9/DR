import React from "react";

/**
 * Anatomical tooth classification and helper functions
 */
export function getToothInfo(num) {
  const toothNum = Number(num);
  let jaw = "upper";
  let quadrant = 1;
  let type = "incisor";
  let arabicName = "";

  if (toothNum >= 11 && toothNum <= 18) {
    jaw = "upper";
    quadrant = 1;
  } else if (toothNum >= 21 && toothNum <= 28) {
    jaw = "upper";
    quadrant = 2;
  } else if (toothNum >= 31 && toothNum <= 38) {
    jaw = "lower";
    quadrant = 3;
  } else if (toothNum >= 41 && toothNum <= 48) {
    jaw = "lower";
    quadrant = 4;
  }

  const lastDigit = toothNum % 10;
  if (lastDigit === 1) {
    type = "central_incisor";
    arabicName = jaw === "upper" ? "قاطع مركزي علوي" : "قاطع مركزي سفلي";
  } else if (lastDigit === 2) {
    type = "lateral_incisor";
    arabicName = jaw === "upper" ? "قاطع جانبي علوي" : "قاطع جانبي سفلي";
  } else if (lastDigit === 3) {
    type = "canine";
    arabicName = jaw === "upper" ? "ناب علوي" : "ناب سفلي";
  } else if (lastDigit === 4) {
    type = "first_premolar";
    arabicName = jaw === "upper" ? "ضاحك أول علوي" : "ضاحك أول سفلي";
  } else if (lastDigit === 5) {
    type = "second_premolar";
    arabicName = jaw === "upper" ? "ضاحك ثانٍ علوي" : "ضاحك ثانٍ سفلي";
  } else if (lastDigit === 6) {
    type = "first_molar";
    arabicName = jaw === "upper" ? "ضرس أول علوي" : "ضرس أول سفلي";
  } else if (lastDigit === 7) {
    type = "second_molar";
    arabicName = jaw === "upper" ? "ضرس ثانٍ علوي" : "ضرس ثانٍ سفلي";
  } else if (lastDigit === 8) {
    type = "third_molar";
    arabicName = jaw === "upper" ? "ضرس عقل علوي" : "ضرس عقل سفلي";
  }

  return { toothNum, jaw, quadrant, type, arabicName };
}

/**
 * Realistic Apple Health & Pro Display Anatomical Tooth Component
 * Renders authentic anatomical tooth illustrations with realistic porcelain enamel sheen,
 * subtle root cementum gradient depth, precision CEJ curves, and clinical status palettes.
 * Upper teeth: Roots point UP, Crown points DOWN towards the bite line.
 * Lower teeth: Roots point DOWN, Crown points UP towards the bite line.
 */
export default function AnatomicalTooth({
  toothNumber,
  status = "سليم",
  size = "md", // 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  isSelected = false,
  showLabel = false,
  className = "",
  hasNotes = false,
}) {
  const { jaw, type } = getToothInfo(toothNumber);

  // Status-dependent palette & unique gradient IDs
  const idPrefix = `tooth-${toothNumber || "def"}-${status.replace(/\s+/g, "")}`;
  const crownGradId = `${idPrefix}-crown`;
  const rootGradId = `${idPrefix}-root`;
  const highlightGradId = `${idPrefix}-hi`;
  const rimSheenGradId = `${idPrefix}-rim`;

  // ── Apple Medical Color Palette & Material Grading ──
  // Healthy / Default (سليم - Porcelain Luster):
  // Ultra-clean ceramic enamel gradients transitioning from pure titanium white (#FFFFFF)
  // through ultra-soft off-white (#FBFBFD) to subtle cool mist (#E5E5EA).
  let colors = {
    crownStart: "#FFFFFF",
    crownMid: "#FBFBFD",
    crownEnd: "#E5E5EA",
    rootStart: "#F2F2F7",
    rootEnd: "#D1D1D6",
    stroke: "#8E8E93",
    fissure: "#AEAEB2",
    cervicalLine: "#AEAEB2",
    specular: "rgba(255, 255, 255, 0.85)",
    glow: "rgba(0, 113, 227, 0.08)",
  };

  if (status === "لم نصل") {
    // Planned in Treatment Plan (Warm Medical Honey / Amber Porcelain)
    // Soft, soothing, clear clinical amber indicator
    colors = {
      crownStart: "#FFFDF7",
      crownMid: "#FEF3C7",
      crownEnd: "#FDE68A",
      rootStart: "#FFFBEB",
      rootEnd: "#F59E0B",
      stroke: "#D97706",
      fissure: "#D97706",
      cervicalLine: "#D97706",
      specular: "rgba(255, 255, 255, 0.90)",
      glow: "rgba(217, 119, 6, 0.18)",
    };
  } else if (status === "نعمل عليه") {
    // In Progress (Soothing Medical Sky & Precision Cyan)
    // Calming medical blue tone, comfortable and modern
    colors = {
      crownStart: "#F0F9FF",
      crownMid: "#BAE6FD",
      crownEnd: "#38BDF8",
      rootStart: "#E0F2FE",
      rootEnd: "#0284C7",
      stroke: "#0284C7",
      fissure: "#0369A1",
      cervicalLine: "#0284C7",
      specular: "rgba(255, 255, 255, 0.95)",
      glow: "rgba(2, 132, 199, 0.20)",
    };
  } else if (status === "تم") {
    // Completed Restoration (Healing Mint & Sage Emerald)
    // Fresh, healing, reassuring medical green
    colors = {
      crownStart: "#F0FDF4",
      crownMid: "#BBF7D0",
      crownEnd: "#4ADE80",
      rootStart: "#DCFCE7",
      rootEnd: "#16A34A",
      stroke: "#16A34A",
      fissure: "#15803D",
      cervicalLine: "#16A34A",
      specular: "rgba(255, 255, 255, 0.90)",
      glow: "rgba(22, 163, 74, 0.18)",
    };
  } else if (
    status === "ملاحظة" ||
    status === "ملاحظات" ||
    status === "تشخيص" ||
    hasNotes
  ) {
    // Diagnostic Notes (Refined Apple Purple)
    colors = {
      crownStart: "#FAF5FF",
      crownMid: "#D8B4FE",
      crownEnd: "#9333EA",
      rootStart: "#F3E8FF",
      rootEnd: "#A855F7",
      stroke: "#9333EA",
      fissure: "#7E22CE",
      cervicalLine: "#9333EA",
      specular: "rgba(255, 255, 255, 0.90)",
      glow: "rgba(147, 51, 234, 0.20)",
    };
  }

  // Size dimensions
  const sizeMap = {
    xs: "w-5 h-8",
    sm: "w-7 h-10",
    md: "w-10 h-14 sm:w-11 sm:h-16",
    lg: "w-16 h-24 sm:w-20 sm:h-28",
    xl: "w-24 h-36 sm:w-28 sm:h-40",
  };

  const containerClass = `${sizeMap[size] || sizeMap.md} relative inline-block transition-all duration-200 ease-out select-none will-change-transform ${
    isSelected
      ? "scale-105 drop-shadow-[0_8px_16px_rgba(0,113,227,0.3)] z-10"
      : "hover:scale-[1.02] hover:drop-shadow-[0_4px_12px_rgba(0,0,0,0.06)]"
  } ${className}`;

  return (
    <div className={containerClass}>
      <svg
        viewBox="0 0 60 90"
        className="w-full h-full drop-shadow-xs overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Ceramic Crown Linear Gradient */}
          <linearGradient id={crownGradId} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor={colors.crownStart} />
            <stop offset="45%" stopColor={colors.crownMid} />
            <stop offset="100%" stopColor={colors.crownEnd} />
          </linearGradient>

          {/* Root Cementum Gradient */}
          <linearGradient id={rootGradId} x1="30%" y1="0%" x2="70%" y2="100%">
            <stop offset="0%" stopColor={colors.rootStart} />
            <stop offset="60%" stopColor={colors.rootEnd} />
            <stop offset="100%" stopColor={colors.rootEnd} stopOpacity="0.88" />
          </linearGradient>

          {/* Operatory Examination Lamp Specular Highlight Gradient */}
          <linearGradient id={highlightGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
          </linearGradient>

          {/* Subtle Enamel Rim Sheen */}
          <linearGradient id={rimSheenGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* ── RENDERING BY JAW & ANATOMICAL TYPE ── */}
        {jaw === "upper" ? (
          // ==========================================
          // UPPER JAW (MAXILLA) - Roots UP, Crown DOWN
          // ==========================================
          <g>
            {type.includes("molar") ? (
              // ── Upper Molar (3 roots: 2 buccal + 1 palatal, multi-cusped crown) ──
              <g>
                {/* 3 Upper Roots with volumetric depth */}
                <path
                  d="M 12 46 C 10 32 9 18 15 8 C 17 5 21 6 23 11 C 24 18 25 26 27 26 C 28 18 29 8 31 5 C 33 5 34 8 34 18 C 35 26 36 26 37 20 C 39 10 40 5 44 8 C 48 11 49 20 48 34 C 47 40 47 43 48 46 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />
                {/* Palatal root shadow / depth contour */}
                <path
                  d="M 27 26 C 28 17 29 9 31 6 C 32 6 33 9 33 18 C 34 24 35 26 36 26"
                  stroke={colors.stroke}
                  strokeWidth="0.8"
                  opacity="0.45"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Upper Crown (facing down towards bite line) */}
                <path
                  d="M 12 46 C 7 50 7 64 10 74 C 12 80 16 85 22 85 C 26 85 28 82 30 82 C 32 82 34 85 38 85 C 44 85 48 80 50 74 C 53 64 53 50 48 46 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* Cemento-Enamel Junction (CEJ) */}
                <path
                  d="M 12 46 Q 30 50 48 46"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Occlusal Cusp Grooves & Fissures */}
                <path
                  d="M 30 54 L 30 76 M 20 65 Q 30 68 40 65"
                  stroke={colors.fissure}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.70"
                />

                {/* Enamel Specular Gleam */}
                <ellipse
                  cx="19.5"
                  cy="65"
                  rx="3.2"
                  ry="8"
                  fill={`url(#${highlightGradId})`}
                  transform="rotate(-16 19.5 65)"
                />

                {/* Soft Rim Light */}
                <path
                  d="M 14 52 C 11.5 58 11.5 68 13.5 74"
                  stroke={`url(#${rimSheenGradId})`}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.65"
                />
              </g>
            ) : type.includes("premolar") ? (
              // ── Upper Premolar (Bicuspid, tapered root pointing UP) ──
              <g>
                {/* Upper Premolar Root */}
                <path
                  d="M 17 46 C 16 32 18 16 26 7 C 28 5 32 5 34 7 C 42 16 44 32 43 46 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />
                <path
                  d="M 29 9 C 29 20 29 32 30 46"
                  stroke={colors.stroke}
                  strokeWidth="0.75"
                  opacity="0.35"
                  strokeDasharray="2 2"
                  fill="none"
                />

                {/* Premolar Crown */}
                <path
                  d="M 17 46 C 12 50 12 62 15 72 C 18 79 23 83 27 83 C 29 83 30 81 31 81 C 32 81 33 83 35 83 C 39 83 44 79 47 72 C 50 62 50 50 43 46 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* CEJ line */}
                <path
                  d="M 17 46 Q 30 49 43 46"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Central developmental groove */}
                <path
                  d="M 30 52 L 30 76 M 22 64 Q 30 66 38 64"
                  stroke={colors.fissure}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.68"
                />

                {/* Enamel highlight */}
                <ellipse
                  cx="22.5"
                  cy="64"
                  rx="2.8"
                  ry="7"
                  fill={`url(#${highlightGradId})`}
                  transform="rotate(-13 22.5 64)"
                />

                {/* Soft lateral rim highlight */}
                <path
                  d="M 17 52 C 15 58 15 66 17 72"
                  stroke={`url(#${rimSheenGradId})`}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.6"
                />
              </g>
            ) : type === "canine" ? (
              // ── Upper Canine (Spearhead diamond crown, longest conical root pointing UP) ──
              <g>
                {/* Canine Long Conical Root */}
                <path
                  d="M 18 46 C 17 30 20 14 28 5 C 29 4 31 4 32 5 C 40 14 43 30 42 46 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />

                {/* Canine Crown (Diamond/Spearhead pointed cusp pointing down) */}
                <path
                  d="M 18 46 C 12 52 13 65 17 73 C 21 80 27 86 30 87 C 33 86 39 80 43 73 C 47 65 48 52 42 46 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* CEJ line */}
                <path
                  d="M 18 46 Q 30 48 42 46"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Labial Ridge */}
                <path
                  d="M 30 50 L 30 83"
                  stroke={colors.fissure}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.65"
                />

                {/* Specular Gleam */}
                <ellipse
                  cx="23.5"
                  cy="65"
                  rx="2.6"
                  ry="8"
                  fill={`url(#${highlightGradId})`}
                  transform="rotate(-15 23.5 65)"
                />

                {/* Cusp Slope Rim Light */}
                <path
                  d="M 17 54 C 14 62 16 71 20 77"
                  stroke={`url(#${rimSheenGradId})`}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.6"
                />
              </g>
            ) : (
              // ── Upper Incisor (Central/Lateral: Chisel/Shovel crown, straight conical root) ──
              <g>
                {/* Upper Incisor Root */}
                <path
                  d="M 20 46 C 19 32 21 16 28 6 C 29 5 31 5 32 6 C 39 16 41 32 40 46 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />

                {/* Upper Incisor Chisel Crown */}
                <path
                  d="M 20 46 C 14 50 14 62 16 75 C 17 80 19 83 24 83 L 36 83 C 41 83 43 80 44 75 C 46 62 46 50 40 46 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* CEJ line */}
                <path
                  d="M 20 46 Q 30 48 40 46"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Incisal Mamelon / Lobular Lines */}
                <path
                  d="M 25 58 L 25 79 M 35 58 L 35 79"
                  stroke={colors.fissure}
                  strokeWidth="0.75"
                  strokeLinecap="round"
                  opacity="0.55"
                />

                {/* Specular Enamel Highlight */}
                <rect
                  x="20.5"
                  y="53"
                  width="3.5"
                  height="16"
                  rx="1.75"
                  fill={`url(#${highlightGradId})`}
                />

                {/* Secondary Delicate Labial Luster */}
                <rect
                  x="35"
                  y="57"
                  width="2"
                  height="11"
                  rx="1"
                  fill={`url(#${highlightGradId})`}
                  opacity="0.6"
                />
              </g>
            )}
          </g>
        ) : (
          // ==========================================
          // LOWER JAW (MANDIBLE) - Crown UP, Roots DOWN
          // ==========================================
          <g>
            {type.includes("molar") ? (
              // ── Lower Molar (2 distinct curved roots with furcation, wide crown facing UP) ──
              <g>
                {/* Lower Crown (facing up towards bite line) */}
                <path
                  d="M 12 44 C 7 40 7 26 10 16 C 12 10 16 5 22 5 C 26 5 28 8 30 8 C 32 8 34 5 38 5 C 44 5 48 10 50 16 C 53 26 53 40 48 44 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* 2 Lower Curved Roots with Furcation */}
                <path
                  d="M 12 44 C 11 58 13 72 17 82 C 19 86 23 85 24 80 C 27 68 28 58 30 53 C 32 58 33 68 36 80 C 37 85 41 86 43 82 C 47 72 49 58 48 44 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />

                {/* Furcation groove depth line */}
                <path
                  d="M 30 53 C 30 60 30 68 30 74"
                  stroke={colors.stroke}
                  strokeWidth="0.75"
                  opacity="0.35"
                  strokeDasharray="2 2"
                  fill="none"
                />

                {/* Cemento-Enamel Junction (CEJ) */}
                <path
                  d="M 12 44 Q 30 40 48 44"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Occlusal Cusp Grooves & Fissures */}
                <path
                  d="M 30 14 L 30 36 M 20 25 Q 30 22 40 25"
                  stroke={colors.fissure}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.70"
                />

                {/* Enamel Specular Gleam */}
                <ellipse
                  cx="19.5"
                  cy="25"
                  rx="3.2"
                  ry="8"
                  fill={`url(#${highlightGradId})`}
                  transform="rotate(-16 19.5 25)"
                />

                {/* Soft Rim Light */}
                <path
                  d="M 14 38 C 11.5 32 11.5 22 13.5 16"
                  stroke={`url(#${rimSheenGradId})`}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.65"
                />
              </g>
            ) : type.includes("premolar") ? (
              // ── Lower Premolar (Bicuspid crown facing UP, single root pointing DOWN) ──
              <g>
                {/* Premolar Crown */}
                <path
                  d="M 17 44 C 12 40 12 28 15 18 C 18 11 23 7 27 7 C 29 7 30 9 31 9 C 32 9 33 7 35 7 C 39 7 44 11 47 18 C 50 28 50 40 43 44 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* Lower Premolar Root */}
                <path
                  d="M 17 44 C 16 58 18 74 26 83 C 28 85 32 85 34 83 C 42 74 44 58 43 44 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />

                {/* CEJ line */}
                <path
                  d="M 17 44 Q 30 41 43 44"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Central developmental groove */}
                <path
                  d="M 30 14 L 30 38 M 22 26 Q 30 24 38 26"
                  stroke={colors.fissure}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.68"
                />

                {/* Enamel highlight */}
                <ellipse
                  cx="22.5"
                  cy="25"
                  rx="2.8"
                  ry="7"
                  fill={`url(#${highlightGradId})`}
                  transform="rotate(-13 22.5 25)"
                />

                {/* Soft lateral rim highlight */}
                <path
                  d="M 17 38 C 15 32 15 24 17 18"
                  stroke={`url(#${rimSheenGradId})`}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.6"
                />
              </g>
            ) : type === "canine" ? (
              // ── Lower Canine (Pointed cusp crown facing UP, long root pointing DOWN) ──
              <g>
                {/* Canine Crown */}
                <path
                  d="M 18 44 C 12 38 13 25 17 17 C 21 10 27 4 30 3 C 33 4 39 10 43 17 C 47 25 48 38 42 44 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* Lower Canine Long Root */}
                <path
                  d="M 18 44 C 17 60 20 76 28 85 C 29 86 31 86 32 85 C 40 76 43 60 42 44 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />

                {/* CEJ line */}
                <path
                  d="M 18 44 Q 30 42 42 44"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Labial Ridge */}
                <path
                  d="M 30 8 L 30 40"
                  stroke={colors.fissure}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.65"
                />

                {/* Specular Gleam */}
                <ellipse
                  cx="23.5"
                  cy="25"
                  rx="2.6"
                  ry="8"
                  fill={`url(#${highlightGradId})`}
                  transform="rotate(-15 23.5 25)"
                />

                {/* Cusp Slope Rim Light */}
                <path
                  d="M 17 36 C 14 28 16 19 20 13"
                  stroke={`url(#${rimSheenGradId})`}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.6"
                />
              </g>
            ) : (
              // ── Lower Incisor (Slender chisel crown facing UP, single root pointing DOWN) ──
              <g>
                {/* Lower Incisor Crown (slender) */}
                <path
                  d="M 21 44 C 16 40 16 28 18 15 C 19 10 21 7 25 7 L 35 7 C 39 7 41 10 42 15 C 44 28 44 40 39 44 Z"
                  fill={`url(#${crownGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />

                {/* Lower Incisor Slender Root */}
                <path
                  d="M 21 44 C 20 58 22 74 28 84 C 29 85 31 85 32 84 C 38 74 40 58 39 44 Z"
                  fill={`url(#${rootGradId})`}
                  stroke={colors.stroke}
                  strokeWidth="1.15"
                  strokeLinejoin="round"
                />

                {/* CEJ line */}
                <path
                  d="M 21 44 Q 30 42 39 44"
                  stroke={colors.cervicalLine}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  opacity="0.8"
                  fill="none"
                />

                {/* Incisal Mamelon / Lobular Lines */}
                <path
                  d="M 26 11 L 26 32 M 34 11 L 34 32"
                  stroke={colors.fissure}
                  strokeWidth="0.75"
                  strokeLinecap="round"
                  opacity="0.55"
                />

                {/* Specular Highlight */}
                <rect
                  x="21.5"
                  y="12"
                  width="3.5"
                  height="16"
                  rx="1.75"
                  fill={`url(#${highlightGradId})`}
                />

                {/* Secondary Delicate Labial Luster */}
                <rect
                  x="33.5"
                  y="15"
                  width="2"
                  height="11"
                  rx="1"
                  fill={`url(#${highlightGradId})`}
                  opacity="0.6"
                />
              </g>
            )}
          </g>
        )}
      </svg>

      {showLabel && (
        <span className="block text-center font-mono text-[10px] font-bold text-slate-700 tracking-tight mt-1">
          #{toothNumber}
        </span>
      )}
    </div>
  );
}
