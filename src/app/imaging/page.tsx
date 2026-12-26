"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ImagePlus,
  ScanLine,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ImageMetrics {
  filename: string;
  width: number;
  height: number;
  meanIntensity: number;
  contrastStdDev: number;
  symmetryIndex: number;
  leftMean: number;
  rightMean: number;
  edgeDensity: number;
  histogram: { bucket: string; count: number }[];
  dataUrl: string;
}

function analyzeCanvas(canvas: HTMLCanvasElement, filename: string): ImageMetrics {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  const { width, height } = canvas;
  const img = ctx.getImageData(0, 0, width, height);
  const data = img.data;
  const pixels = width * height;

  const bins = new Array<number>(16).fill(0);
  let sum = 0;
  let leftSum = 0;
  let rightSum = 0;
  let leftCount = 0;
  let rightCount = 0;
  const gray = new Float32Array(pixels);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      gray[y * width + x] = lum;
      sum += lum;
      bins[Math.min(15, Math.floor(lum / 16))] += 1;

      if (x < width / 2) {
        leftSum += lum;
        leftCount += 1;
      } else {
        rightSum += lum;
        rightCount += 1;
      }
    }
  }

  const mean = sum / pixels;
  let varianceSum = 0;
  let edgeCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const g = gray[y * width + x];
      varianceSum += (g - mean) ** 2;
      if (x > 0 && y > 0) {
        const dx = Math.abs(g - gray[y * width + (x - 1)]);
        const dy = Math.abs(g - gray[(y - 1) * width + x]);
        if (dx + dy > 28) edgeCount += 1;
      }
    }
  }

  const stdDev = Math.sqrt(varianceSum / pixels);
  const leftMean = leftSum / Math.max(1, leftCount);
  const rightMean = rightSum / Math.max(1, rightCount);
  const diff = Math.abs(leftMean - rightMean);
  const symmetryIndex = Math.max(0, Math.min(100, 100 - (diff / Math.max(1, mean)) * 100));

  return {
    filename,
    width,
    height,
    meanIntensity: Math.round(mean * 10) / 10,
    contrastStdDev: Math.round(stdDev * 10) / 10,
    symmetryIndex: Math.round(symmetryIndex * 10) / 10,
    leftMean: Math.round(leftMean * 10) / 10,
    rightMean: Math.round(rightMean * 10) / 10,
    edgeDensity: Math.round((edgeCount / pixels) * 1000) / 10,
    histogram: bins.map((count, i) => ({
      bucket: `${i * 16}`,
      count: Math.round((count / pixels) * 1000) / 10,
    })),
    dataUrl: canvas.toDataURL("image/png"),
  };
}

function generateSampleBrainImage(variant: "balanced" | "uneven"): ImageMetrics {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, 320, 320);

  ctx.save();
  ctx.translate(160, 160);
  ctx.scale(0.86, 1.0);
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fillStyle = "#cbd5e1";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 114, 0, Math.PI * 2);
  ctx.fillStyle = "#1e293b";
  ctx.fill();

  const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, 106);
  grad.addColorStop(0, "#64748b");
  grad.addColorStop(0.65, "#94a3b8");
  grad.addColorStop(1, "#475569");
  ctx.beginPath();
  ctx.arc(0, 0, 106, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(0, 104);
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(-18, -6, 10, 26, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(18, -6, 10, 26, 0.25, 0, Math.PI * 2);
  ctx.fill();

  if (variant === "uneven") {
    const spot = ctx.createRadialGradient(54, -18, 4, 54, -18, 34);
    spot.addColorStop(0, "rgba(248, 250, 252, 0.95)");
    spot.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(54, -18, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.strokeStyle = "rgba(20, 184, 166, 0.7)";
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(160, 16);
  ctx.lineTo(160, 304);
  ctx.stroke();

  return analyzeCanvas(
    canvas,
    variant === "balanced" ? "sample-brain-balanced.png" : "sample-brain-uneven.png"
  );
}

export default function ImagingPage() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [metrics, setMetrics] = useState<ImageMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (file?: File) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Choose a PNG, JPEG, or WebP image file (hospital scan files like DICOM are not supported here).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be under 10 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setMetrics(analyzeCanvas(canvas, file.name));
      };
      img.onerror = () => setError("Could not read this image. Try another PNG, JPEG, or WebP file.");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Image quality check
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Checks brightness, contrast, sharpness, and left-right balance of a PNG, JPEG, or WebP image directly inside your browser.
        </p>
      </div>

      <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 flex items-start gap-2.5 text-sm text-amber-950 leading-relaxed">
        <AlertTriangle className="h-4 w-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Not a medical scan reading.</strong> Your image stays on your device and cannot diagnose disease.
        </span>
      </p>

      <input
        ref={fileRef}
        id="imaging-file-input"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {error && (
        <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900">
          {error}
        </div>
      )}

      {!metrics ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`rounded-xl border-2 border-dashed p-10 text-center space-y-4 transition-colors ${
            dragging ? "bg-teal-50 border-teal-500" : "bg-white border-slate-300"
          }`}
        >
          <ScanLine className="h-9 w-9 text-slate-400 mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900">No image selected yet</p>
            <p className="text-xs text-slate-600">
              PNG, JPEG, or WebP up to 10 MB — never uploaded anywhere.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Choose image file
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMetrics(generateSampleBrainImage("uneven"));
              }}
              className="min-h-[40px] text-sm font-medium text-teal-800 hover:underline underline-offset-4"
            >
              Try a sample drawing
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700 truncate">
              {metrics.filename} ({metrics.width}×{metrics.height}px)
            </span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[38px] px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Choose another image
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 flex justify-center bg-slate-950/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={metrics.dataUrl}
              alt={`Preview of ${metrics.filename}`}
              className="max-h-72 rounded-lg w-auto object-contain"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-600">Left/right balance</div>
              <div
                className={`text-2xl font-bold mt-1 tabular-nums ${
                  metrics.symmetryIndex >= 94 ? "text-emerald-800" : "text-amber-800"
                }`}
              >
                {metrics.symmetryIndex}%
              </div>
              <p className="text-xs text-slate-600 mt-1">100% means both halves match.</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-600">Average brightness</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {metrics.meanIntensity}
              </div>
              <p className="text-xs text-slate-600 mt-1">0 (black) to 255 (white).</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-600">Contrast spread</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {metrics.contrastStdDev}
              </div>
              <p className="text-xs text-slate-600 mt-1">Dark-to-light separation.</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-600">Edge sharpness</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {metrics.edgeDensity}%
              </div>
              <p className="text-xs text-slate-600 mt-1">Pixels along sharp edges.</p>
            </div>
          </div>

          <details className="group bg-white rounded-xl border border-slate-200">
            <summary className="disclosure-summary cursor-pointer px-5 py-3.5 flex items-center justify-between text-sm font-medium text-slate-800">
              <span className="inline-flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Brightness chart (histogram)
              </span>
              <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="px-5 pb-5 pt-2 border-t border-slate-100">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.histogram} margin={{ left: -10, right: 8, top: 4, bottom: 0 }}>
                    <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: "#475569" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#475569" }} unit="%" />
                    <Tooltip
                      formatter={(val: number) => [`${val}%`, "Pixels"]}
                      contentStyle={{ fontSize: "12px", borderRadius: "8px" }}
                    />
                    <Area type="monotone" dataKey="count" stroke="#0f766e" fill="#ccfbf1" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </details>
        </div>
      )}

      {/* Optional samples & future roadmap hidden behind disclosure */}
      <details className="group border-t border-slate-200 pt-4">
        <summary className="disclosure-summary cursor-pointer inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-slate-800 hover:text-teal-800">
          <span>More options &amp; technical notes</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-3 space-y-4 text-xs text-slate-700">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMetrics(generateSampleBrainImage("balanced"));
              }}
              className="min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white font-medium text-slate-800 hover:bg-slate-50"
            >
              Load balanced sample
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMetrics(generateSampleBrainImage("uneven"));
              }}
              className="min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white font-medium text-slate-800 hover:bg-slate-50"
            >
              Load uneven sample
            </button>
          </div>
          <p className="leading-relaxed">
            This pixel check is called <strong>imaging quality assurance (imaging QA)</strong>. It checks basic file brightness and symmetry only. A real hospital imaging pipeline would require native hospital scan files (DICOM), de-identification, validated medical AI models, and radiologist sign-off.
          </p>
        </div>
      </details>
    </div>
  );
}
