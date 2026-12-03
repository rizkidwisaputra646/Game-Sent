export type ResponseCategory =
  | "simple"
  | "explanation"
  | "deep_analysis"
  | "summary"
  | "technical";

export const RESPONSE_TOKEN_LIMITS: Record<ResponseCategory, number> = {
  simple: 300,
  explanation: 700,
  deep_analysis: 1200,
  summary: 400,
  technical: 900,
};

export function classifyResponseCategory(message: string): ResponseCategory {
  const text = message.toLowerCase();

  if (
    /\b(analisis mendalam|analisis penyebab|bandingkan.*(model|dengan)|evaluasi kelemahan|strategi meningkatkan|mengapa performa|sebab perbedaan|increase|improve)\b/.test(
      text
    )
  ) {
    return "deep_analysis";
  }

  if (
    /\b(ringkas|kesimpulan|temuan utama|summary|summarize|overview)\b/.test(text)
  ) {
    return "summary";
  }

  if (
    /\b(langkah|cara melakukan|bagaimana memperbaiki|tuning|hyperparameter|preprocessing|implementasi|konfigurasi|kode|code)\b/.test(
      text
    )
  ) {
    return "technical";
  }

  if (
    /\b(jelaskan|jelaskan hasil|bagaimana cara kerja|apa perbedaan|apa arti|mengapa|bagaimana)\b/.test(
      text
    )
  ) {
    return "explanation";
  }

  return "simple";
}
