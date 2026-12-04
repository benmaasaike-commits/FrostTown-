import React, { useEffect, useState } from 'react';

interface GleeBrand {
  name: string;
  studioLine: string;
  productName: string;
  loadingMessages: readonly string[];
}

export const GleeLoadingScreen: React.FC<{ brand: GleeBrand; progress: number }> = ({
  brand,
  progress,
}) => {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(
      () => setMessageIndex((v) => (v + 1) % brand.loadingMessages.length),
      800
    );
    return () => window.clearInterval(id);
  }, [brand.loadingMessages.length]);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-[#020617] text-white select-none"
      role="status"
      aria-live="polite"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(56,189,248,0.18),transparent_34%),radial-gradient(circle_at_75%_80%,rgba(244,63,94,0.12),transparent_32%)]" />
      <div className="relative z-10 w-full max-w-md px-6 text-center">
        <div className="mx-auto mb-5 grid h-24 w-24 place-items-center rounded-[28px] border border-cyan-200/20 bg-cyan-400/10 shadow-[0_0_70px_rgba(34,211,238,0.18)]">
          <div className="relative">
            <div className="h-12 w-12 rotate-6 rounded-[14px] border-2 border-cyan-100/90 bg-gradient-to-br from-cyan-200/80 via-sky-300/50 to-blue-600/60 shadow-[inset_0_0_22px_rgba(255,255,255,0.24)]" />
            <div className="absolute -right-3 -top-3 text-2xl">❄️</div>
          </div>
        </div>

        <div className="text-[10px] font-black uppercase tracking-[0.34em] text-cyan-300">
          {brand.name}
        </div>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white">
          {brand.productName}
        </h1>
        <p className="mt-2 text-xs text-slate-400">{brand.studioLine}</p>

        <div className="mx-auto mt-8 max-w-xs">
          <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
            <span>{brand.loadingMessages[messageIndex]}</span>
            <span className="font-mono tabular-nums">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500 transition-[width] duration-150"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>

        <div className="mt-6 text-[10px] uppercase tracking-[0.22em] text-slate-500">
          Glee presents
        </div>
      </div>
    </div>
  );
};
