"use client";

import React, { useCallback, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Check, Loader2, X } from "lucide-react";

const ASPECT_OPTIONS = [
  { label: "Free / 16:10", value: 16 / 10 },
  { label: "16:9", value: 16 / 9 },
  { label: "4:3", value: 4 / 3 },
  { label: "4:5", value: 4 / 5 },
  { label: "1:1 Square", value: 1 },
];

async function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

async function getCroppedBlob(
  imageSrc: string,
  pixelCrop: Area,
  maxWidth = 1600
): Promise<{ blob: Blob; width: number; height: number }> {
  const image = await createImage(imageSrc);
  const scale = pixelCrop.width > maxWidth ? maxWidth / pixelCrop.width : 1;
  const outWidth = Math.max(1, Math.round(pixelCrop.width * scale));
  const outHeight = Math.max(1, Math.round(pixelCrop.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outWidth,
    outHeight
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("Crop failed"));
        resolve({ blob, width: outWidth, height: outHeight });
      },
      "image/webp",
      0.9
    );
  });
}

export function ImageCropperModal({
  imageSrc,
  fileName,
  initialAspect = 16 / 10,
  onCancel,
  onComplete,
}: {
  imageSrc: string;
  fileName: string;
  initialAspect?: number;
  onCancel: () => void;
  onComplete: (file: File, width: number, height: number) => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState<number>(initialAspect);
  const [maxWidth, setMaxWidth] = useState<number>(1600);
  const [croppedPixels, setCroppedPixels] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedPixels(pixels);
  }, []);

  async function handleApply() {
    if (!croppedPixels) return;
    setProcessing(true);
    try {
      const { blob, width, height } = await getCroppedBlob(
        imageSrc,
        croppedPixels,
        maxWidth
      );
      const base = fileName.replace(/\.[a-zA-Z0-9]+$/, "");
      const file = new File([blob], `${base}-cropped.webp`, { type: "image/webp" });
      onComplete(file, width, height);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#292929] bg-[#121212] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#292929] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold">Crop &amp; Resize Image</h3>
            <p className="text-[11px] text-[#A0A0A0]">{fileName}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative h-[380px] w-full bg-[#080808]">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="space-y-4 border-t border-[#292929] p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-[#A0A0A0]">Aspect:</span>
            {ASPECT_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.label}
                onClick={() => setAspect(opt.value)}
                className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                  Math.abs(aspect - opt.value) < 0.01
                    ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                    : "border-[#292929] text-[#A0A0A0] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-[#A0A0A0]">
              <span>Zoom ({zoom.toFixed(1)}x)</span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#7C5CFF]"
              />
            </label>
            <label className="space-y-1 text-xs text-[#A0A0A0]">
              <span>Max Width ({maxWidth}px)</span>
              <input
                type="range"
                min={400}
                max={2400}
                step={100}
                value={maxWidth}
                onChange={(e) => setMaxWidth(Number(e.target.value))}
                className="w-full accent-[#7C5CFF]"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-[#292929] px-4 py-2 text-xs font-medium text-[#A0A0A0] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={processing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6a49f5] disabled:opacity-60"
            >
              {processing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              Apply &amp; Upload
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
