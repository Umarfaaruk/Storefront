"use client";

import { useState } from "react";
import Image from "next/image";

export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden bg-line">
        {images[active] ? (
          <Image
            src={images[active]}
            alt={name}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
            preload
          />
        ) : (
          <div className="flex h-full items-center justify-center label-caps">No image</div>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              aria-pressed={i === active}
              className={`relative h-20 w-16 overflow-hidden border ${
                i === active ? "border-ink" : "hairline"
              }`}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
