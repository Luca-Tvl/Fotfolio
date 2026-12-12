"use client";

import { useEffect, useRef, useState } from "react";

export function useContainerWidth(initialWidth = 1200) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(initialWidth);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const next = el.clientWidth;
      if (next > 0) {
        setWidth(next);
      }
    };

    update();

    const observer = new ResizeObserver(() => {
      update();
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { containerRef, width, mounted };
}
