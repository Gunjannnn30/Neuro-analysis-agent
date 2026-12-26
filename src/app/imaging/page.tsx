"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ImagePlus,
  Layers,
  ScanLine,
  Sparkles,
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
  bytes: number;
  meanIntensity: number;
  contrastStdDev: number;
  symmetryIndex: number;
  leftMean: number;
  rightMean: number;
  edgeDensity: number;
  histogram: { bucket: string; count: number }[];
  dataUrl: string;
}

function analyzeCanvas(canvas: HTMLCanvasElement, filename: string, bytes: number): ImageMetrics {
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
    bytes,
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
    variant === "balanced" ? "sample-brain-balanced.png" : "sample-brain-uneven.png",
    Math.round(canvas.toDataURL("image/png").length * 0.75)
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
      setError("Please choose a PNG, JPEG, or WebP image file (hospital DICOM files are not supported here).");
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
        setMetrics(analyzeCanvas(canvas, file.name, file.size));
      };
      img.onerror = () => setError("Could not read this image. Try another PNG, JPEG, or WebP file.");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Scan image quality check
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          <strong>What is Imaging QA?</strong> A simple technical check that measures brightness, contrast, sharpness, and left-to-right balance of a brain image file (PNG, JPEG, or WebP) directly inside your browser.
        </p>
      </div>

      {/* Clear honest disclaimer */}
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950">
        <AlertTriangle className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong>Not a medical scan reading.</strong> These numbers measure basic image pixels only and cannot detect disease. Your image stays on your device and is never uploaded to a server. Always ask a radiologist to read real medical scans.
        </p>
      </div>

      {/* Interactive Upload / Drop Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <input
          ref={fileRef}
          id="imaging-file-input"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            Choose image file
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMetrics(generateSampleBrainImage("balanced"));
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Try balanced sample
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMetrics(generateSampleBrainImage("uneven"));
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-amber-300 bg-amber-50 text-amber-950 text-xs font-semibold hover:bg-amber-100"
          >
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            Try uneven sample
          </button>
        </div>

        <p className="text-xs text-slate-600">
          Accepts PNG, JPEG, or WebP images up to 10 MB. Runs privately in your browser.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900">
          {error}
        </div>
      )}

      {!metrics ? (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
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
          className={`w-full rounded-xl border-2 border-dashed p-12 text-center space-y-2 transition-colors cursor-pointer ${
            dragging
              ? "bg-teal-50 border-teal-500"
              : "bg-white border-slate-300 hover:border-teal-400 hover:bg-slate-50"
          }`}
        >
          <ScanLine className="h-10 w-10 text-slate-400 mx-auto" aria-hidden="true" />
          <span className="block text-sm font-semibold text-slate-800">
            Click here to choose an image, or drop one here
          </span>
          <span className="block text-xs text-slate-600">
            Or use one of the two sample brain drawings above to see how the check works.
          </span>
        </button>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" aria-live="polite">
          {/* Preview */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-semibold text-slate-900 truncate">
                {metrics.filename}
              </span>
              <span className="font-mono text-slate-600 shrink-0">
                {metrics.width}×{metrics.height}px
              </span>
            </div>
            <div className="rounded-lg overflow-hidden bg-slate-950 border border-slate-200 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={metrics.dataUrl}
                alt={`Preview of ${metrics.filename}`}
                className="max-h-72 w-auto object-contain"
              />
            </div>
            <div className="text-xs text-slate-600 flex items-center justify-between">
              <span>Left brightness: {metrics.leftMean}</span>
              <span>Right brightness: {metrics.rightMean}</span>
            </div>
          </div>

          {/* Metrics & Histogram */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-600">Left/Right balance</div>
                <div
                  className={`text-2xl font-bold mt-1 tabular-nums ${
                    metrics.symmetryIndex >= 94 ? "text-emerald-800" : "text-amber-800"
                  }`}
                >
                  {metrics.symmetryIndex}%
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  100% means both halves have the same average brightness.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-600">Average brightness</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metrics.meanIntensity}
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Measured on a 0 (black) to 255 (white) scale.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-600">Contrast spread</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metrics.contrastStdDev}
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Higher means clearer separation between dark and light areas.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-600">Edge sharpness</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metrics.edgeDensity}%
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Share of pixels sitting along a sharp boundary.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                <BarChart3 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Brightness distribution (histogram)
              </div>
              <p className="text-xs text-slate-600 mb-3">
                Shows how much of the image is dark (left side) vs. bright (right side).
              </p>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.histogram} margin={{ left: -10, right: 8, top: 4, bottom: 0 }}>
                    <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: "#475569" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#475569" }} unit="%" />
                    <Tooltip
                      formatter={(val: number) => [`${val}%`, "Pixels"]}
                      labelFormatter={(lbl) => `Brightness ${lbl}–${Number(lbl) + 15}`}
                      contentStyle={{ fontSize: "12px", borderRadius: "8px" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#0f766e"
                      fill="#ccfbf1"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Developer roadmap collapsed by default */}
      <details className="group bg-white rounded-xl border border-slate-200">
        <summary className="disclosure-summary cursor-pointer px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl">
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
            <Layers className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
            For developers: Future clinical imaging roadmap
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </summary>
        <div className="px-5 pb-5 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-700">
          {[
            { t: "Hospital DICOM support", d: "Parse native .dcm medical scan metadata (slice thickness, window/level) using Cornerstone3D." },
            { t: "Validated AI models", d: "Connect encrypted storage to dedicated segmentation models such as MONAI or SageMaker." },
            { t: "Privacy de-identification", d: "Strip patient names, IDs, and study tags before any remote processing." },
            { t: "Standardized reporting", d: "Map findings to standardized radiology terms (RSNA RadLex) for specialist sign-off." },
          ].map((item) => (
            <div key={item.t} className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
              <div className="font-semibold text-slate-900 mb-1">{item.t}</div>
              <p className="leading-relaxed">{item.d}</p>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
