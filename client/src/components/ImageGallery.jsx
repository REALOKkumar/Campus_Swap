import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export function ImageGallery({ images = [], title = 'Listing image' }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const safeImages = images.length > 0 ? images : [];
  const active = safeImages[selectedIndex] || safeImages[0];

  if (!active) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-400">
        <ImageOff className="mb-2 h-10 w-10" />
        <span className="text-sm font-medium">No images available</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        <img
          src={active.url}
          alt={`${title} - view ${selectedIndex + 1}`}
          className="aspect-[4/3] w-full object-cover"
        />
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-4 gap-2.5">
          {safeImages.map((img, idx) => (
            <button
              key={img.publicId || img.url || idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`overflow-hidden rounded-xl border-2 transition ${
                idx === selectedIndex
                  ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                  : 'border-transparent opacity-75 hover:opacity-100'
              }`}
            >
              <img
                src={img.url}
                alt={`${title} thumbnail ${idx + 1}`}
                className="aspect-square w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
