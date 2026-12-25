"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Trash2 } from "lucide-react";
import type { MediaItem } from "@/lib/types";
import { MediaPickerModal } from "./MediaPickerModal";

const POSITION_PRESETS = [
  { label: "Top", value: "50% 15%" },
  { label: "Center", value: "50% 50%" },
  { label: "Bottom", value: "50% 85%" },
  { label: "Left", value: "20% 50%" },
  { label: "Right", value: "80% 50%" },
];

export function ImageField({
  label,
  value,
  alt,
  position = "50% 50%",
  folder = "General",
  media,
  onMediaUploaded,
  onChange,
  aspectClass = "aspect-[16/10]",
}: {
  label: string;
  value: string | null | undefined;
  alt?: string;
  position?: string;
  folder?: string;
  media: MediaItem[];
  onMediaUploaded: (item: MediaItem) => void;
  onChange: (next: { url: string; alt?: string; position?: string }) => void;
  aspectClass?: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div className="space-y-2.5 rounded-2xl border border-[#292929] bg-[#0B0B0F] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-white">{label}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF]/20 px-2.5 py-1 text-[11px] font-medium text-[#b5a3ff] transition hover:bg-[#7C5CFF]/30"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {value ? "Replace Image" : "Choose / Upload"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange({ url: "", alt: alt ?? "", position })}
              className="rounded-lg border border-[#292929] p-1 text-[#A0A0A0] hover:border-red-500/40 hover:text-red-400"
              title="Remove image"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {value ? (
        <div className={`relative w-full overflow-hidden rounded-xl border border-[#292929] bg-[#121212] ${aspectClass} max-h-56`}>
          <img
            src={value}
            alt={alt || label}
            className="h-full w-full object-cover"
            style={{ objectPosition: position }}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#292929] text-xs text-[#A0A0A0] transition hover:border-[#7C5CFF]/60 hover:text-white"
        >
          <ImageIcon className="h-5 w-5 opacity-70" />
          Click to upload or select from Media Library
        </button>
      )}

      {value && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#A0A0A0]">Position:</span>
            {POSITION_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => onChange({ url: value, alt, position: p.value })}
                className={`rounded-md border px-2 py-0.5 text-[10px] transition ${
                  position === p.value
                    ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                    : "border-[#292929] text-[#A0A0A0] hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {alt !== undefined && (
            <input
              type="text"
              value={alt}
              onChange={(e) => onChange({ url: value, alt: e.target.value, position })}
              placeholder="Alt text for accessibility & SEO"
              className="w-full rounded-lg border border-[#292929] bg-[#121212] px-3 py-1.5 text-xs text-white outline-none focus:border-[#7C5CFF]"
            />
          )}
        </div>
      )}

      {pickerOpen && (
        <MediaPickerModal
          media={media}
          defaultFolder={folder}
          onUploaded={onMediaUploaded}
          onSelect={(item) => {
            onChange({
              url: item.public_url,
              alt: alt !== undefined ? alt || item.alt_text : undefined,
              position: item.object_position || position,
            });
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
