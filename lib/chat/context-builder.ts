import type { ResearchMetadata } from "@/lib/data/types";
import type { AnalysisSessionRecord } from "@/lib/storage/indexed-db";

interface ContextInput {
  pathname: string;
  metadata: ResearchMetadata;
  activeSession: AnalysisSessionRecord | null;
  preferencesAlgorithm: string;
}

function pct(value: number): string {
  return `${Number(value).toFixed(2)}%`;
}

export function buildChatContext({
  pathname,
  metadata,
  activeSession,
  preferencesAlgorithm,
}: ContextInput): string {
  const d = metadata.dataset;
  const nb = metadata.models.naiveBayes;
  const knn = metadata.models.knn;
  const tfidf = metadata.models.tfidf;

  const researchSummary =
    `Ringkasan riset aktual:\n` +
    `- Dataset: ${d.totalReviews} ulasan; ${d.positiveReviews} positif (${pct(d.positivePct)}), ${d.negativeReviews} negatif (${pct(d.negativePct)}).\n` +
    `- Kolom dataset: ${d.columns.join(", ")}.\n` +
    `- Mobile Legends: ${d.games["Mobile Legends"].total} ulasan, positif ${d.games["Mobile Legends"].positive} (${pct(d.games["Mobile Legends"].positivePct)}), negatif ${d.games["Mobile Legends"].negative} (${pct(d.games["Mobile Legends"].negativePct)}).\n` +
    `- Dota 2: ${d.games["Dota 2"].total} ulasan, positif ${d.games["Dota 2"].positive} (${pct(d.games["Dota 2"].positivePct)}), negatif ${d.games["Dota 2"].negative} (${pct(d.games["Dota 2"].negativePct)}).\n` +
    `- Kualitas metadata: null=${d.nullCount}, duplikat=${d.duplicateCount}.`;

  const modelSummary =
    `Konfigurasi dan evaluasi aktual:\n` +
    `- TF-IDF: vocab=${tfidf.vocabularySize}, ngram=${tfidf.ngramRange.join("-")}, min_df=${tfidf.minDf}, max_features=${tfidf.maxFeatures}, norm=${tfidf.norm}, stop_words=${tfidf.stopWords}, sublinear_tf=${tfidf.sublinearTf}.\n` +
    `- Naive Bayes: alpha=${nb.params.alpha}, fit_prior=${nb.params.fitPrior}. Accuracy=${pct(nb.evaluation.accuracy * 100)}, precision positif=${pct(nb.evaluation.precisionPositive * 100)}, recall positif=${pct(nb.evaluation.recallPositive * 100)}, F1 positif=${pct(nb.evaluation.f1Positive * 100)}.\n` +
    `- Confusion matrix Naive Bayes: TN=${nb.evaluation.confusionMatrix.tn}, FP=${nb.evaluation.confusionMatrix.fp}, FN=${nb.evaluation.confusionMatrix.fn}, TP=${nb.evaluation.confusionMatrix.tp}.\n` +
    `- KNN: k=${knn.params.nNeighbors}, metric=${knn.params.metric}, algorithm=${knn.params.algorithm}, weights=${knn.params.weights}. Accuracy=${pct(knn.evaluation.accuracy * 100)}, precision positif=${pct(knn.evaluation.precisionPositive * 100)}, recall positif=${pct(knn.evaluation.recallPositive * 100)}, F1 positif=${pct(knn.evaluation.f1Positive * 100)}.\n` +
    `- Confusion matrix KNN: TN=${knn.evaluation.confusionMatrix.tn}, FP=${knn.evaluation.confusionMatrix.fp}, FN=${knn.evaluation.confusionMatrix.fn}, TP=${knn.evaluation.confusionMatrix.tp}.`;

  let pageContext = "";
  if (pathname.startsWith("/models")) {
    pageContext =
      "Halaman aktif: Model & Evaluation.\n" +
      modelSummary;
  } else if (pathname.startsWith("/analyzer")) {
    const result = activeSession?.rows?.[0];
    pageContext =
      "Halaman aktif: Sentiment Analyzer.\n" +
      `Model preferensi pengguna: ${preferencesAlgorithm}.\n`;
    if (activeSession) {
      pageContext +=
        `Sesi analisis aktif terpisah dari dataset penelitian utama:\n` +
        `- Nama: ${activeSession.sessionName}\n` +
        `- Sumber: ${activeSession.sourceType}\n` +
        `- Algoritma: ${activeSession.algorithm}\n` +
        `- Total=${activeSession.totalRows}, positif=${activeSession.positiveCount}, negatif=${activeSession.negativeCount}, gagal=${activeSession.failedCount}.\n`;
    }
    if (result) {
      pageContext +=
        `- Teks yang dianalisis terakhir: ${result.review.slice(0, 1500)}\n` +
        `- Prediksi: ${result.predictedLabel}\n` +
        `- Skor: ${pct(result.score * 100)}\n` +
        `- Tipe skor: ${result.scoreType}.`;
    } else {
      pageContext += "Belum ada hasil prediksi aktif yang tersedia.";
    }
  } else if (pathname.startsWith("/datasets")) {
    pageContext =
      "Halaman aktif: Dataset Explorer.\n" +
      researchSummary +
      "\nDataset penelitian utama dipisahkan dari dataset impor pengguna.";
    if (activeSession) {
      pageContext +=
        `\nSesi/import aktif: ${activeSession.sessionName}; sumber=${activeSession.sourceType}; file=${activeSession.fileName ?? "tidak tersedia"}; jumlah=${activeSession.totalRows}; positif=${activeSession.positiveCount}; negatif=${activeSession.negativeCount}; algoritma=${activeSession.algorithm}.`;
    }
  } else if (pathname.startsWith("/comparison")) {
    pageContext =
      "Halaman aktif: Game Comparison.\n" +
      `- Mobile Legends: total ${d.games["Mobile Legends"].total}, positif ${d.games["Mobile Legends"].positive} (${pct(d.games["Mobile Legends"].positivePct)}), negatif ${d.games["Mobile Legends"].negative} (${pct(d.games["Mobile Legends"].negativePct)}).\n` +
      `- Dota 2: total ${d.games["Dota 2"].total}, positif ${d.games["Dota 2"].positive} (${pct(d.games["Dota 2"].positivePct)}), negatif ${d.games["Dota 2"].negative} (${pct(d.games["Dota 2"].negativePct)}).`;
  } else if (pathname.startsWith("/reports")) {
    pageContext =
      "Halaman aktif: Reports & Export.\n" +
      researchSummary +
      "\n" +
      modelSummary +
      (activeSession
        ? `\nSumber laporan aktif: ${activeSession.sessionName}; total=${activeSession.totalRows}; positif=${activeSession.positiveCount}; negatif=${activeSession.negativeCount}; algoritma=${activeSession.algorithm}.`
        : "\nTidak ada sesi laporan aktif; sumber utama adalah dataset penelitian.");
  } else {
    pageContext =
      "Halaman aktif: Dashboard.\n" +
      researchSummary +
      "\n" +
      modelSummary;
  }

  return pageContext.slice(0, 12000);
}

export function getQuickQuestions(pathname: string): string[] {
  if (pathname.startsWith("/models")) {
    return [
      "Bandingkan Naive Bayes dan KNN.",
      "Jelaskan hasil F1-score.",
      "Mengapa performa model ini lebih rendah?",
      "Jelaskan confusion matrix saya.",
    ];
  }
  if (pathname.startsWith("/analyzer")) {
    return [
      "Mengapa teks ini mendapat label tersebut?",
      "Jelaskan hasil prediksi ini.",
      "Bagaimana proses klasifikasinya?",
    ];
  }
  if (pathname.startsWith("/datasets")) {
    return [
      "Ringkas dataset yang sedang dibuka.",
      "Bagaimana distribusi label sentimennya?",
      "Apakah ada potensi masalah pada dataset?",
      "Jelaskan struktur dataset ini.",
    ];
  }
  if (pathname.startsWith("/comparison")) {
    return [
      "Bandingkan sentimen Dota 2 dan Mobile Legends.",
      "Game mana dengan proporsi sentimen positif lebih tinggi?",
      "Jelaskan perbedaan distribusi sentimen.",
    ];
  }
  if (pathname.startsWith("/reports")) {
    return [
      "Ringkas hasil penelitian.",
      "Apa temuan utama dari evaluasi model?",
      "Bantu jelaskan hasil penelitian ini.",
    ];
  }
  return [
    "Ringkas hasil penelitian saya.",
    "Model mana yang memiliki performa terbaik?",
    "Bagaimana distribusi sentimen kedua game?",
    "Apa temuan utama penelitian saya?",
  ];
}
