import { NextRequest, NextResponse } from "next/server";
import {
  classifyResponseCategory,
  RESPONSE_TOKEN_LIMITS,
} from "@/lib/chat/policy";

export const runtime = "nodejs";

interface SessionRateState {
  minuteHits: number[];
  hourHits: number[];
  active: number;
  lastSentAt: number;
}

const rateStates = new Map<string, SessionRateState>();

function envPositiveNumber(name: string, fallback: number): number {
  const value = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const minuteLimit = envPositiveNumber("CHAT_LIMIT_PER_MINUTE", 5);
const hourLimit = envPositiveNumber("CHAT_LIMIT_PER_HOUR", 30);
const concurrentLimit = envPositiveNumber("CHAT_CONCURRENT_LIMIT", 2);
const minIntervalMs = envPositiveNumber("CHAT_MIN_INTERVAL_MS", 1000);
const maxContextChars = envPositiveNumber("CHAT_MAX_CONTEXT_CHARS", 12000);
const maxBodyBytes = envPositiveNumber("CHAT_MAX_BODY_BYTES", 65536);

function getClientKey(request: NextRequest): string {
  const sessionId = request.headers.get("x-gamesent-session")?.trim();
  if (sessionId && /^[a-zA-Z0-9_-]{8,128}$/.test(sessionId)) {
    return `session:${sessionId}`;
  }

  const address =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return `ip:${address}`;
}

function rateLimit(key: string): {
  ok: boolean;
  retryAfter: number;
  remainingMinute: number;
  remainingHour: number;
} {
  const now = Date.now();
  let state = rateStates.get(key);
  if (!state) {
    state = { minuteHits: [], hourHits: [], active: 0, lastSentAt: 0 };
    rateStates.set(key, state);
  }

  state.minuteHits = state.minuteHits.filter((time) => now - time < 60_000);
  state.hourHits = state.hourHits.filter((time) => now - time < 3_600_000);

  if (state.active >= concurrentLimit) {
    return {
      ok: false,
      retryAfter: 2,
      remainingMinute: Math.max(0, minuteLimit - state.minuteHits.length),
      remainingHour: Math.max(0, hourLimit - state.hourHits.length),
    };
  }

  if (now - state.lastSentAt < minIntervalMs) {
    return {
      ok: false,
      retryAfter: Math.ceil((minIntervalMs - (now - state.lastSentAt)) / 1000),
      remainingMinute: Math.max(0, minuteLimit - state.minuteHits.length),
      remainingHour: Math.max(0, hourLimit - state.hourHits.length),
    };
  }

  if (state.minuteHits.length >= minuteLimit) {
    const retryAfter = Math.max(
      1,
      Math.ceil((60_000 - (now - state.minuteHits[0])) / 1000)
    );
    return {
      ok: false,
      retryAfter,
      remainingMinute: 0,
      remainingHour: Math.max(0, hourLimit - state.hourHits.length),
    };
  }

  if (state.hourHits.length >= hourLimit) {
    const retryAfter = Math.max(
      1,
      Math.ceil((3_600_000 - (now - state.hourHits[0])) / 1000)
    );
    return {
      ok: false,
      retryAfter,
      remainingMinute: Math.max(0, minuteLimit - state.minuteHits.length),
      remainingHour: 0,
    };
  }

  state.minuteHits.push(now);
  state.hourHits.push(now);
  state.lastSentAt = now;
  state.active += 1;
  return {
    ok: true,
    retryAfter: 0,
    remainingMinute: Math.max(0, minuteLimit - state.minuteHits.length),
    remainingHour: Math.max(0, hourLimit - state.hourHits.length),
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET() {
  return NextResponse.json(
    { error: "Method tidak diizinkan." },
    { status: 405, headers: { Allow: "POST, OPTIONS" } }
  );
}

export async function POST(request: NextRequest) {
  const key = getClientKey(request);
  const limit = rateLimit(key);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Kamu sudah mencapai batas pengiriman pesan sementara. Silakan coba lagi dalam beberapa saat." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfter),
          "X-RateLimit-Limit-Minute": String(minuteLimit),
          "X-RateLimit-Remaining-Minute": String(limit.remainingMinute),
          "X-RateLimit-Limit-Hour": String(hourLimit),
          "X-RateLimit-Remaining-Hour": String(limit.remainingHour),
        },
      }
    );
  }

  const state = rateStates.get(key);
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > maxBodyBytes) {
    if (state) state.active = Math.max(0, state.active - 1);
    return NextResponse.json(
      { error: "Ukuran permintaan terlalu besar." },
      { status: 413 }
    );
  }

  let body: {
    message?: unknown;
    context?: unknown;
    history?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    if (state) state.active = Math.max(0, state.active - 1);
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 4000) {
    if (state) state.active = Math.max(0, state.active - 1);
    return NextResponse.json(
      { error: "Pesan harus berisi 1–4000 karakter." },
      { status: 400 }
    );
  }

  const context =
    typeof body.context === "string"
      ? body.context.slice(0, maxContextChars)
      : "Tidak ada konteks halaman yang tersedia.";

  const history = Array.isArray(body.history)
    ? body.history
        .slice(-12)
        .filter(
          (item): item is { role: "user" | "assistant"; content: string } =>
            typeof item === "object" &&
            item !== null &&
            (item.role === "user" || item.role === "assistant") &&
            typeof item.content === "string"
        )
        .map((item) => ({
          role: item.role,
          content: item.content.slice(0, 4000),
        }))
    : [];

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    if (state) state.active = Math.max(0, state.active - 1);
    return NextResponse.json(
      { error: "GEMINI_API_KEY belum dikonfigurasi pada server." },
      { status: 503 }
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  const category = classifyResponseCategory(message);
  const maxOutputTokens = RESPONSE_TOKEN_LIMITS[category];
  const systemInstruction =
    "Anda adalah GameSent Research Assistant. Jawab pertanyaan secara langsung dalam Bahasa Indonesia secara default. Gunakan istilah teknis bahasa Inggris jika lebih tepat. Gunakan hanya data aktual dalam konteks GameSent dan sebutkan sumber konteks yang relevan. Bedakan fakta dari interpretasi. Jangan mengarang angka, hasil eksperimen, atau penyebab performa. Akui secara eksplisit bila informasi tidak tersedia. Jangan mengulang seluruh konteks, konfigurasi, atau sapaan pada setiap jawaban. Jangan mengakhiri jawaban dengan pertanyaan generik. Hindari emoji berlebihan.\n\n" +
    "Sesuaikan kedalaman jawaban dengan kategori: pertanyaan sederhana jawab ringkas 1–3 paragraf; penjelasan gunakan 3–6 paragraf atau poin terstruktur; analisis mendalam pisahkan fakta, interpretasi, dan rekomendasi; ringkasan prioritaskan temuan utama; langkah teknis berikan urutan, risiko, dan cara evaluasi. Jangan memperpanjang jawaban melalui pengulangan.";

  const contents = [
    ...history.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    })),
    {
      role: "user",
      parts: [
        {
          text: `Konteks aplikasi GameSent:\n${context}\n\nPertanyaan pengguna:\n${message}`,
        },
      ],
    },
  ];

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: { temperature: 0.2, maxOutputTokens },
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return NextResponse.json(
          { error: "Kuota Gemini telah habis atau limit sementara tercapai. Coba lagi nanti." },
          { status: 429 }
        );
      }
      if (status >= 500) {
        return NextResponse.json(
          { error: "Layanan Gemini sedang bermasalah. Silakan coba lagi." },
          { status: 502 }
        );
      }
      return NextResponse.json(
        { error: "Permintaan ke Gemini ditolak. Periksa model dan konfigurasi API." },
        { status: 502 }
      );
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };
    const candidate = data.candidates?.[0];
    const text =
      candidate?.content?.parts
        ?.map((part) => part.text?.trim())
        .filter(Boolean)
        .join("\n") ?? "";

    if (!text) {
      return NextResponse.json(
        { error: "Gemini tidak menghasilkan jawaban. Silakan coba lagi." },
        { status: 502 }
      );
    }
    const truncated =
      candidate?.finishReason === "MAX_TOKENS" ||
      candidate?.finishReason === "LENGTH";
    return NextResponse.json({
      text,
      category,
      maxOutputTokens,
      truncated,
      finishReason: candidate?.finishReason ?? null,
      usage: data.usageMetadata ?? null,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json(
        { error: "Permintaan Gemini melewati batas waktu. Silakan coba lagi." },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke Gemini. Periksa jaringan dan coba lagi." },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
    if (state) state.active = Math.max(0, state.active - 1);
  }
}
