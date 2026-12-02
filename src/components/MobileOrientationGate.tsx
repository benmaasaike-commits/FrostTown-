import React, { useEffect, useState } from 'react';

interface MobileOrientationGateProps {
  visible: boolean;
}

function readPortrait() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(orientation: portrait)').matches;
}

export const MobileOrientationGate: React.FC<MobileOrientationGateProps> = ({ visible }) => {
  const [portrait, setPortrait] = useState(readPortrait);

  useEffect(() => {
    const query = window.matchMedia('(orientation: portrait)');
    const update = () => setPortrait(query.matches);
    update();
    query.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      query.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  if (!visible || !portrait) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/98 p-8 text-center">
      <div className="max-w-sm rounded-3xl border border-cyan-300/20 bg-slate-900/95 p-8 shadow-2xl">
        <div className="mb-4 text-6xl">📱↔️</div>
        <h2 className="text-2xl font-black text-white">Turn your phone sideways</h2>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          Frostpine is designed for landscape play. Rotate your phone for the best driving, combat, and exploration controls.
        </p>
      </div>
    </div>
  );
};
