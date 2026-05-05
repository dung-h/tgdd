"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&fm=jpg&q=80&w=1400&h=900";

export function ProductGalleryClient(props: {
  name: string;
  images: Array<{ id?: string; url: string; alt?: string | null }>;
}) {
  const gallery = useMemo(() => {
    if (props.images.length > 0) return props.images;
    return [{ id: "fallback", url: FALLBACK_IMAGE, alt: props.name }];
  }, [props.images, props.name]);

  const [activeIndex, setActiveIndex] = useState(0);
  const active = gallery[Math.min(activeIndex, gallery.length - 1)] ?? gallery[0];

  return (
    <section className="card overflow-hidden">
      <div className="relative aspect-[4/3] bg-white/70 md:aspect-square">
        <Image
          key={active.url}
          src={active.url}
          alt={active.alt ?? props.name}
          fill
          className="object-cover transition duration-200"
          sizes="(max-width: 1024px) 100vw, 56vw"
          priority
        />
        <div className="absolute bottom-3 right-3 rounded-full border border-white/35 bg-black/45 px-3 py-1 text-xs text-white backdrop-blur">
          {activeIndex + 1}/{gallery.length}
        </div>
      </div>

      {gallery.length > 1 ? (
        <div className="grid grid-cols-4 gap-2 p-3 sm:grid-cols-5">
          {gallery.slice(0, 10).map((img, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={img.id ?? `${img.url}-${idx}`}
                type="button"
                aria-label={`Preview image ${idx + 1}`}
                aria-pressed={selected}
                onClick={() => setActiveIndex(idx)}
                className={`relative aspect-square overflow-hidden rounded-xl border transition ${
                  selected
                    ? "border-[var(--primary)] ring-2 ring-blue-300/50"
                    : "border-black/10 hover:border-black/25"
                }`}
              >
                <Image
                  src={img.url}
                  alt={img.alt ?? `${props.name} preview ${idx + 1}`}
                  fill
                  className="object-cover"
                  sizes="120px"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

