"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Cpu,
  Database,
  ExternalLink,
  Info,
  Users,
  X,
} from "lucide-react";

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RESEARCH_TEAM = [
  "Edwardo Rinaldi",
  "Rizki Dwi Saputra",
  "Eki Ardiansyah",
  "Alvin Azrian Fajar Irawan",
];

const RESEARCH_METHODS = [
  {
    name: "Natural Language Processing (NLP)",
    desc: "Pembersihan dan normalisasi teks ulasan sebelum tahap ekstraksi fitur.",
  },
  {
    name: "TF-IDF",
    desc: "Pembobotan kata berdasarkan frekuensi kemunculan dan kepentingannya di dalam korpus.",
  },
  {
    name: "Multinomial Naive Bayes",
    desc: "Model probabilistik berbasis teorema Bayes yang efektif untuk klasifikasi teks.",
  },
  {
    name: "K-Nearest Neighbors (KNN)",
    desc: "Klasifikasi berbasis kemiripan vektor (cosine) terhadap tetangga terdekat.",
  },
];

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Lock page scroll while modal is open & handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    contentRef.current?.scrollTo(0, 0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Move focus to close button for keyboard accessibility
    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      cancelAnimationFrame(raf);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[35] md:z-50 flex items-end justify-center md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-gamesent-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            aria-hidden="true"
          />

          {/* Modal / Mobile Bottom Sheet Container (sits cleanly above mobile bottom nav) */}
          <motion.div
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, y: 24, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? undefined
                : { opacity: 0, y: 18, scale: 0.98 }
            }
            transition={{
              duration: shouldReduceMotion ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex w-full flex-col overflow-hidden border-2 border-[#202020] bg-[#F7F4EC] shadow-[4px_4px_0px_#202020] max-h-[calc(85vh-5.25rem)] mb-[calc(4.85rem+env(safe-area-inset-bottom))] rounded-t-2xl md:mb-0 md:max-h-[80vh] md:max-w-[680px] md:rounded-2xl"
          >
            {/* Mobile Drag Handle Accent */}
            <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
              <span className="h-1.5 w-10 rounded-full bg-[#202020]/25" />
            </div>

            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#202020] bg-[#FFFDFC] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#202020] bg-[#A78BFA] shadow-[2px_2px_0px_#202020]">
                  <Info className="h-4 w-4 text-[#171717]" />
                </span>
                <div>
                  <h2
                    id="about-gamesent-title"
                    className="font-display text-base sm:text-lg font-extrabold text-[#171717]"
                  >
                    Tentang GameSent
                  </h2>
                  <p className="text-[11px] font-medium text-[#666666]">
                    Informasi Platform, Tim, Dataset &amp; Metode Penelitian
                  </p>
                </div>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Tutup informasi GameSent"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#202020] bg-[#FFFDFC] text-[#171717] shadow-[2px_2px_0px_#202020] hover:bg-[#FA7777] active:translate-y-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8060D8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Single-Source Content */}
            <div
              ref={contentRef}
              className="flex-1 overflow-y-auto p-5 space-y-5 text-xs sm:text-[13px] text-[#171717]"
            >
              {/* A. Tentang GameSent */}
              <section className="rounded-xl border-2 border-[#202020] bg-[#FFFDFC] p-4 shadow-[2.5px_2.5px_0px_#202020]">
                <span className="inline-block rounded border border-[#202020] bg-[#DDD6FE] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]">
                  Tentang Platform
                </span>
                <p className="mt-2 leading-relaxed text-[#333333]">
                  GameSent adalah platform penelitian untuk menganalisis dan membandingkan sentimen pemain terhadap{" "}
                  <strong className="text-[#D94B43]">Dota 2</strong> dan{" "}
                  <strong className="text-[#3479D4]">Mobile Legends</strong> menggunakan{" "}
                  <strong>Natural Language Processing (NLP)</strong> dan <strong>Machine Learning</strong>.
                </p>
              </section>

              {/* B. Tim Penelitian */}
              <section className="rounded-xl border-2 border-[#202020] bg-[#FFFDFC] p-4 shadow-[2.5px_2.5px_0px_#202020]">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="h-4 w-4 text-[#8060D8]" />
                  <h3 className="font-display text-sm font-extrabold text-[#171717]">
                    Tim Penelitian
                  </h3>
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RESEARCH_TEAM.map((name, idx) => (
                    <li
                      key={name}
                      className="flex items-center gap-2.5 rounded-lg border-1.5 border-[#202020] bg-[#F7F4EC] px-3 py-2 font-semibold text-[#171717]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#202020] bg-[#A78BFA] font-mono text-[10px] font-bold text-[#171717]">
                        {idx + 1}
                      </span>
                      <span>{name}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {/* C. Informasi Dataset */}
              <section className="rounded-xl border-2 border-[#202020] bg-[#FFFDFC] p-4 shadow-[2.5px_2.5px_0px_#202020] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-[#8060D8]" />
                    <h3 className="font-display text-sm font-extrabold text-[#171717]">
                      Informasi Dataset
                    </h3>
                  </div>
                  <span className="rounded-lg border-1.5 border-[#202020] bg-[#DDD6FE] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#171717]">
                    Total dataset: 4.997 ulasan
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Dota 2 Card */}
                  <div className="rounded-xl border-2 border-[#202020] bg-[#FFF5F4] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-[#D94B43]">
                        Dota 2
                      </span>
                      <span
                        className="inline-flex items-center gap-1 rounded border border-[#202020] bg-[#FFFDFC] px-1.5 py-0.5 text-[10px] font-bold text-[#171717]"
                        title="Steam Platform"
                      >
                        <Image
                          src="/images/icon-steam.png"
                          alt=""
                          aria-hidden="true"
                          width={16}
                          height={16}
                          className="h-3 w-3 object-contain"
                        />
                        Steam
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#333333]">
                      <li>
                        Jumlah data: <strong className="text-[#171717]">2.498 ulasan</strong>
                      </li>
                      <li>
                        Sumber: <strong className="text-[#171717]">Steam Reviews API</strong>
                      </li>
                    </ul>
                    <a
                      href="https://store.steampowered.com/appreviews/570"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D94B43] hover:underline break-all"
                    >
                      <span>store.steampowered.com/appreviews/570</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>

                  {/* Mobile Legends Card */}
                  <div className="rounded-xl border-2 border-[#202020] bg-[#EFF6FF] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-[#3479D4]">
                        Mobile Legends
                      </span>
                      <span
                        className="inline-flex items-center gap-1 rounded border border-[#202020] bg-[#FFFDFC] px-1.5 py-0.5 text-[10px] font-bold text-[#171717]"
                        title="Google Play Store"
                      >
                        <Image
                          src="/images/icon-google-play-store.png"
                          alt=""
                          aria-hidden="true"
                          width={16}
                          height={16}
                          className="h-3 w-3 object-contain"
                        />
                        Play Store
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#333333]">
                      <li>
                        Jumlah data: <strong className="text-[#171717]">2.499 ulasan</strong>
                      </li>
                      <li>
                        Sumber: <strong className="text-[#171717]">Google Play Store</strong>
                      </li>
                    </ul>
                    <a
                      href="https://play.google.com/store/apps/details?id=com.mobile.legends"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3479D4] hover:underline break-all"
                    >
                      <span>play.google.com/store/apps/details?id=com.mobile.legends</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </div>

                {/* Metode Pengumpulan */}
                <div className="rounded-lg border-1.5 border-[#202020] bg-[#F7F4EC] p-3 text-xs">
                  <div className="font-bold text-[#171717] mb-1">Metode Pengumpulan:</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[#444444]">
                    <li>Pengumpulan dilakukan menggunakan Google Colab.</li>
                    <li>Dota 2 menggunakan Steam Reviews API.</li>
                    <li>Mobile Legends menggunakan scraping Google Play Store.</li>
                  </ul>
                </div>
              </section>

              {/* D. Metode Penelitian */}
              <section className="rounded-xl border-2 border-[#202020] bg-[#FFFDFC] p-4 shadow-[2.5px_2.5px_0px_#202020]">
                <div className="flex items-center gap-2 mb-3">
                  <Cpu className="h-4 w-4 text-[#8060D8]" />
                  <h3 className="font-display text-sm font-extrabold text-[#171717]">
                    Metode Penelitian
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {RESEARCH_METHODS.map((m) => (
                    <div
                      key={m.name}
                      className="rounded-lg border-1.5 border-[#202020] bg-[#F7F4EC] p-3"
                    >
                      <div className="font-display text-xs font-extrabold text-[#171717]">
                        {m.name}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#555555]">
                        {m.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
