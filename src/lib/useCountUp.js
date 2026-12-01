import { useEffect, useState } from "react";

// Anime un nombre de 0 jusqu'à `target` (effet compteur). Respecte la
// préférence système « réduire les animations » : dans ce cas, affiche
// directement la valeur finale, sans animation.
export function useCountUp(target, { duration = 1200 } = {}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const final = Number(target) || 0;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    // Animation réduite : durée nulle → un seul frame qui pose la valeur
    // finale (évite un setState synchrone dans l'effet).
    const dur = reduce ? 0 : duration;

    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = dur <= 0 ? 1 : Math.min(1, (now - start) / dur);
      // easeOutCubic : démarre vite, ralentit en approchant de la cible.
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(final * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}
