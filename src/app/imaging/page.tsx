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
    <div className="container page">
      <div className="mb-8">
        <p className="eyebrow mb-3">Image quality check</p>
        <h1 className="h1">Is this picture good enough to read?</h1>
        <p className="lede mt-2 max-w-[58ch]">
          Brightness, contrast, sharpness and left-right balance of a PNG, JPEG or WebP image,
          measured in your browser. Nothing is uploaded.
        </p>
      </div>

      <div className="split">
        <div className="split-main stack">
          <div className="notice notice-warn">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>This is not a scan reading.</strong> The image never leaves your device, and
              picture quality says nothing about disease.
            </span>
          </div>

          <input
            ref={fileRef}
            id="imaging-file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {error && (
            <div role="alert" className="notice notice-danger">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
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
              className="dropzone"
              data-active={dragging ? "true" : "false"}
            >
              <ScanLine className="h-8 w-8" aria-hidden="true" style={{ color: "var(--text-3)" }} />
              <h2 className="h3">Drop an image here, or choose a file</h2>
              <p className="body-sm" style={{ maxWidth: "40ch" }}>
                PNG, JPEG or WebP up to 10 MB. Hospital DICOM files are not supported.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-primary">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" /> Choose image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMetrics(generateSampleBrainImage("uneven"));
                  }}
                  className="btn btn-secondary"
                >
                  Use a sample
                </button>
              </div>
            </div>
          ) : (
            <div className="stack" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="caption mono">
                  {metrics.filename} · {metrics.width}×{metrics.height}px
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="btn btn-secondary btn-sm"
                  >
                    Choose another
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMetrics(null);
                      setError(null);
                    }}
                    className="btn btn-ghost btn-sm"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div
                className="card flex justify-center p-4"
                style={{ background: "linear-gradient(180deg, #0d1522, #111d2c)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={metrics.dataUrl}
                  alt={`Preview of ${metrics.filename}`}
                  className="max-h-80 w-auto object-contain rounded-md"
                />
              </div>

              <div className="stat-grid stat-grid-4">
                <div className="stat">
                  <div className="stat-label">Left/right balance</div>
                  <div
                    className="stat-value"
                    style={{
                      color: metrics.symmetryIndex >= 94 ? "var(--teal-dark)" : "var(--amber-ink)",
                    }}
                  >
                    {metrics.symmetryIndex}%
                  </div>
                  <div className="meter mt-2">
                    <span style={{ width: `${Math.min(100, metrics.symmetryIndex)}%` }} />
                  </div>
                  <p className="caption mt-1.5">100% means both halves match.</p>
                </div>
                <div className="stat">
                  <div className="stat-label">Average brightness</div>
                  <div className="stat-value">{metrics.meanIntensity}</div>
                  <div className="meter mt-2">
                    <span style={{ width: `${Math.min(100, (metrics.meanIntensity / 255) * 100)}%` }} />
                  </div>
                  <p className="caption mt-1.5">0 is black, 255 is white.</p>
                </div>
                <div className="stat">
                  <div className="stat-label">Contrast spread</div>
                  <div className="stat-value">{metrics.contrastStdDev}</div>
                  <p className="caption mt-1.5">Higher means more dark-to-light separation.</p>
                </div>
                <div className="stat">
                  <div className="stat-label">Edge sharpness</div>
                  <div className="stat-value">{metrics.edgeDensity}%</div>
                  <p className="caption mt-1.5">Share of pixels sitting on sharp edges.</p>
                </div>
              </div>

              <details className="disclosure card">
                <summary className="card-head">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" style={{ color: "var(--teal)" }} />
                    Brightness histogram
                  </span>
                  <ChevronDown className="chev h-4 w-4" aria-hidden="true" />
                </summary>
                <div className="card-section">
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={metrics.histogram} margin={{ left: -10, right: 8, top: 4, bottom: 0 }}>
                        <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: "#475569" }} />
                        <YAxis tick={{ fontSize: 10, fill: "#475569" }} unit="%" />
                        <Tooltip
                          formatter={(val: number) => [`${val}%`, "Pixels"]}
                          contentStyle={{ fontSize: "12px", borderRadius: "8px" }}
                        />
                        <Area type="monotone" dataKey="count" stroke="#0e7c6b" fill="#d8efe9" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="caption mt-2">
                    Buckets run from dark on the left to bright on the right. A picture pushed to
                    either edge has lost detail.
                  </p>
                </div>
              </details>
            </div>
          )}

          <details className="disclosure card">
            <summary className="card-head">
              <span className="text-sm font-semibold">What this can and cannot tell you</span>
              <ChevronDown className="chev h-4 w-4" aria-hidden="true" />
            </summary>
            <div className="card-section stack-sm">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMetrics(generateSampleBrainImage("balanced"));
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  Load a balanced sample
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMetrics(generateSampleBrainImage("uneven"));
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  Load an uneven sample
                </button>
              </div>
              <p className="body-sm">
                This pixel check is imaging quality assurance. It measures the file, not the patient.
                A real hospital pipeline would need DICOM files, de-identification, a validated
                medical model and a radiologist&apos;s sign-off.
              </p>
            </div>
          </details>
        </div>

        <aside className="rail">
          <div className="card card-pad">
            <h2 className="h3 mb-3">What the numbers mean</h2>
            <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
              <li>
                <strong style={{ color: "var(--text)" }}>Balance under 94%</strong> usually means the
                head is tilted, the crop is off-centre, or one side is brighter.
              </li>
              <li>
                <strong style={{ color: "var(--text)" }}>Brightness near 0 or 255</strong> means the
                picture is crushed at one end and detail is gone.
              </li>
              <li>
                <strong style={{ color: "var(--text)" }}>Low contrast</strong> makes edges hard to
                see; a scan should spread across the range.
              </li>
            </ul>
          </div>
          <div className="notice">
            <div>
              <strong>Nothing is stored.</strong> The image is read into a canvas in this tab, and
              the preview disappears when you clear it or close the page.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
