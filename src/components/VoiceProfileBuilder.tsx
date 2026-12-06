"use client";

import React, { useState } from "react";
import { Check, Loader2, Mic, MicOff, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export interface VoiceExtractedData {
  full_name?: string;
  profession?: string;
  experience_years?: number;
  location?: string;
  skills: string[];
  bio: string;
}

export function VoiceProfileBuilder({
  onApply,
}: {
  onApply: (data: VoiceExtractedData) => void;
}) {
  const { t } = useApp();
  const [speechLang, setSpeechLang] = useState<"mr-IN" | "hi-IN" | "en-IN">("mr-IN");
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<VoiceExtractedData | null>(null);
  const [error, setError] = useState("");

  const sampleTranscripts: Record<string, string> = {
    "mr-IN":
      "माझं नाव राहुल आहे. मला इलेक्ट्रिशियन म्हणून 8 वर्षांचा अनुभव आहे. मी पुण्यात घरातील वायरिंग आणि इलेक्ट्रिकल रिपेअरिंग करतो.",
    "hi-IN":
      "मेरा नाम सुरेश है। मुझे प्लंबर के काम का 10 साल का अनुभव है। मैं मुंबई में पाइप फिटिंग और बाथरूम रिपेयर करता हूँ।",
    "en-IN":
      "My name is Mahesh. I am a carpenter with 6 years of experience in Pune doing modular kitchen and door fitting.",
  };

  const startListening = () => {
    setError("");
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setError(
        "Live microphone speech recognition is not supported in this browser. You can type or try one of the sample voice transcripts below."
      );
      return;
    }

    const recognition = new Rec();
    recognition.lang = speechLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);
    recognition.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript || "";
      setTranscript((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    recognition.onerror = () => {
      setError("Could not capture audio. Please type or use a sample phrase below.");
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleExtract = async () => {
    if (!transcript.trim()) {
      setError("Please speak or enter a brief self-introduction first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ai/voice-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const data = (await res.json()) as {
        error?: string;
        extracted?: VoiceExtractedData;
      };
      if (!res.ok || !data.extracted) {
        setError(data.error || "Could not extract profile fields.");
      } else {
        setPreview(data.extracted);
      }
    } catch {
      setError("Network error while processing voice transcript.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-blue-950 flex items-center gap-2">
            <Mic className="h-4 w-4 text-blue-700" />
            {t("voiceTitle")}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">{t("voiceSubtitle")}</p>
        </div>

        <select
          value={speechLang}
          onChange={(e) => setSpeechLang(e.target.value as "mr-IN" | "hi-IN" | "en-IN")}
          className="rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <option value="mr-IN">मराठी (Marathi)</option>
          <option value="hi-IN">हिंदी (Hindi)</option>
          <option value="en-IN">English (India)</option>
        </select>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={startListening}
          disabled={listening}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          {listening ? "Listening..." : "Speak Now"}
        </button>

        <button
          type="button"
          onClick={() => setTranscript(sampleTranscripts[speechLang])}
          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50"
        >
          Try Sample Voice Input
        </button>
      </div>

      <textarea
        rows={3}
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Speak or type in Marathi, Hindi, or English..."
        className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
      />

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleExtract()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Extract Profile Fields
        </button>
      </div>

      {error && <p className="mt-2 text-xs text-rose-700 font-medium">{error}</p>}

      {preview && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
            Review Extracted Details Before Applying
          </p>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
            {preview.full_name && (
              <div>
                <span className="font-semibold">Name:</span> {preview.full_name}
              </div>
            )}
            {preview.profession && (
              <div>
                <span className="font-semibold">Profession:</span> {preview.profession}
              </div>
            )}
            {preview.experience_years !== undefined && (
              <div>
                <span className="font-semibold">Experience:</span> {preview.experience_years} yrs
              </div>
            )}
            {preview.location && (
              <div>
                <span className="font-semibold">Location:</span> {preview.location}
              </div>
            )}
            <div className="sm:col-span-2">
              <span className="font-semibold">Skills:</span> {preview.skills.join(", ") || "—"}
            </div>
            <div className="sm:col-span-2">
              <span className="font-semibold">Bio:</span> {preview.bio}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onApply(preview);
              setPreview(null);
            }}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Check className="h-4 w-4" />
            Approve & Fill Form
          </button>
        </div>
      )}
    </div>
  );
}
