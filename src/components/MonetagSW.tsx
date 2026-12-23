"use client";

import { useEffect } from 'react';

export default function MonetagSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Registro silencioso para no contaminar consola en navegadores con bloqueo de SW.
      });
    }
  }, []);

  return null;
}
