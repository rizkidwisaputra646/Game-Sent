import { describe, expect, it } from "vitest";
import {
  classifyResponseCategory,
  RESPONSE_TOKEN_LIMITS,
} from "@/lib/chat/policy";

describe("Chat response policy", () => {
  it("classifies all supported response categories", () => {
    expect(classifyResponseCategory("Apa itu TF-IDF?")).toBe("simple");
    expect(classifyResponseCategory("Jelaskan hasil evaluasi model saya")).toBe("explanation");
    expect(classifyResponseCategory("Ringkas hasil penelitian saya")).toBe("summary");
    expect(
      classifyResponseCategory("Bagaimana melakukan hyperparameter tuning?")
    ).toBe("technical");
    expect(
      classifyResponseCategory("Analisis penyebab perbedaan performa kedua model")
    ).toBe("deep_analysis");
  });

  it("uses bounded token limits", () => {
    expect(RESPONSE_TOKEN_LIMITS.simple).toBe(300);
    expect(RESPONSE_TOKEN_LIMITS.explanation).toBe(700);
    expect(RESPONSE_TOKEN_LIMITS.deep_analysis).toBe(1200);
    expect(RESPONSE_TOKEN_LIMITS.summary).toBe(400);
    expect(RESPONSE_TOKEN_LIMITS.technical).toBe(900);
  });
});
