"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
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
  aspectRatio: string;
  meanIntensity: number;
  contrastStdDev: number;
  symmetryIndex: number; // 0-100%, 100% = identical left/right luminance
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
    aspectRatio: (width / Math.max(1, height)).toFixed(2),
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

function generateSyntheticPhantom(variant: "symmetric" | "asymmetric"): ImageMetrics {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, 320, 320);

  // Outer skull ring
  ctx.save();
  ctx.translate(160, 160);
  ctx.scale(0.86, 1.0);
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fillStyle = "#cbd5e1";
  ctx.fill();

  // CSF dark ring
  ctx.beginPath();
  ctx.arc(0, 0, 114, 0, Math.PI * 2);
  ctx.fillStyle = "#1e293b";
  ctx.fill();

  // Brain parenchyma (axial stylized tissue)
  const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, 106);
  grad.addColorStop(0, "#64748b");
  grad.addColorStop(0.65, "#94a3b8");
  grad.addColorStop(1, "#475569");
  ctx.beginPath();
  ctx.arc(0, 0, 106, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle midline falx
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(0, 104);
  ctx.stroke();

  // Lateral ventricles (butterfly shape)
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(-18, -6, 10, 26, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(18, -6, 10, 26, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Optional synthetic bright hyperintensity on right hemisphere for symmetry demo
  if (variant === "asymmetric") {
    const lesion = ctx.createRadialGradient(54, -18, 4, 54, -18, 34);
    lesion.addColorStop(0, "rgba(248, 250, 252, 0.95)");
    lesion.addColorStop(1, "rgba(248, 250, 252, 0)");
    ctx.fillStyle = lesion;
    ctx.beginPath();
    ctx.arc(54, -18, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Subtle midline overlay dashed marker
  ctx.strokeStyle = "rgba(20, 184, 166, 0.65)";
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(160, 16);
  ctx.lineTo(160, 304);
  ctx.stroke();

  return analyzeCanvas(
    canvas,
    variant === "symmetric"
      ? "synthetic-axial-phantom-symmetric.png"
      : "synthetic-axial-phantom-asymmetric.png",
    Math.round(canvas.toDataURL("image/png").length * 0.75)
  );
}

export default function ImagingPage() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [metrics, setMetrics] = useState<ImageMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file?: File) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please upload a PNG, JPEG, or WebP image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be under 10 MB.");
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

        // Compute metrics before drawing dashed visual guide
        const result = analyzeCanvas(canvas, file.name, file.size);
        setMetrics(result);
      };
      img.onerror = () => setError("Could not decode the uploaded image.");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Neuroimaging Technical QA Inspector
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Client-side pixel-statistics workbench for MRI/CT image quality inspection — computes real luminance histograms, contrast dispersion, edge density, and left/right hemisphere intensity symmetry.
        </p>
      </div>

      {/* Clear honest disclaimer */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
        <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>Technical QA Prototype (Not a Radiology Diagnosis):</strong>{" "}
          Unlike black-box placeholders, every number below is genuinely calculated from the image&apos;s pixels right in your browser (images are never uploaded to external servers). For clinical diagnosis, a board-certified radiologist must interpret DICOM studies on a diagnostic workstation.
        </div>
      </div>

      {/* Upload / Phantom Controls */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors"
          >
            <ImagePlus className="h-4 w-4" />
            Upload MRI / CT Slice
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMetrics(generateSyntheticPhantom("symmetric"));
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            Load Symmetric Phantom
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMetrics(generateSyntheticPhantom("asymmetric"));
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100"
          >
            <ScanLine className="h-3.5 w-3.5" />
            Load Asymmetric Phantom
          </button>
        </div>
        <span className="text-xs text-slate-500">
          Processed locally in browser memory · PNG / JPEG / WebP up to 10 MB
        </span>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!metrics ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-2">
          <ScanLine className="h-10 w-10 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-700">
            No slice loaded yet
          </p>
          <p className="text-xs text-slate-500">
            Upload your own brain scan image or click one of the synthetic axial phantoms above to inspect live intensity metrics.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Preview Canvas */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 truncate pr-2">
                {metrics.filename}
              </span>
              <span className="font-mono text-slate-500 shrink-0">
                {metrics.width}×{metrics.height}px
              </span>
            </div>
            <div className="rounded-lg overflow-hidden bg-slate-950 border border-slate-200 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={metrics.dataUrl}
                alt="Inspected axial slice preview"
                className="max-h-80 w-auto object-contain"
              />
            </div>
            <div className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>Left mean: {metrics.leftMean}</span>
              <span className="text-teal-700 font-semibold">
                Midline Split Comparison
              </span>
              <span>Right mean: {metrics.rightMean}</span>
            </div>
          </div>

          {/* Metrics & Histogram */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-[11px] text-slate-500 font-medium">Symmetry Index</div>
                <div
                  className={`text-2xl font-bold mt-1 tabular-nums ${
                    metrics.symmetryIndex >= 94 ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {metrics.symmetryIndex}%
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  L/R luminance balance
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-[11px] text-slate-500 font-medium">Mean Brightness</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metrics.meanIntensity}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">0–255 grayscale</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-[11px] text-slate-500 font-medium">Contrast (σ)</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metrics.contrastStdDev}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Std. deviation</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-[11px] text-slate-500 font-medium">Edge Density</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {metrics.edgeDensity}%
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Gradient sharpness</div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
                <BarChart3 className="h-4 w-4 text-teal-700" />
                Grayscale Pixel Intensity Histogram (% of pixels)
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.histogram} margin={{ left: -12, right: 8, top: 4, bottom: 0 }}>
                    <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: "#64748b" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#64748b" }} unit="%" />
                    <Tooltip
                      formatter={(val: number) => [`${val}%`, "Pixels"]}
                      labelFormatter={(lbl) => `Luminance ${lbl}–${Number(lbl) + 15}`}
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

      {/* Production Roadmap Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
          <Layers className="h-4 w-4 text-teal-700" />
          Production Medical Imaging Roadmap
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-600">
          {[
            { t: "DICOM Ingestion", d: "Parse native `.dcm` metadata (modality, slice thickness, window/level) with Cornerstone3D." },
            { t: "MONAI / SageMaker", d: "Connect encrypted object storage to GPU segmentation models (U-Net / SwinUNETR)." },
            { t: "De-Identification", d: "Strip patient name, MRN, and study tags before inference for HIPAA-aligned pipelines." },
            { t: "RadLex Reporting", d: "Map structured findings to standardized RSNA RadLex terminology for radiologist sign-off." },
          ].map((item) => (
            <div key={item.t} className="rounded-lg bg-slate-50 border border-slate-100 p-3">
              <div className="font-semibold text-slate-800 mb-1">{item.t}</div>
              <p>{item.d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
