import { HelpCircle, X } from 'lucide-react';
import { useState } from 'react';

interface InfoTipProps {
  title: string;
  tips: string[];
  tone?: 'dark' | 'light';
}

export function InfoTip({ title, tips, tone = 'light' }: InfoTipProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Astuce : ${title}`}
        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 active:scale-90 transition ${
          tone === 'dark'
            ? 'bg-black/25 border-white/25 text-[#ffe6a3] hover:bg-black/40'
            : 'bg-[#e8d7b7] border-[#bfa57a] text-[#5c422c] hover:bg-[#fcf5e6]'
        }`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-[330px] bg-[#fcf5e6] border-2 border-[#5c422c] rounded-2xl p-3.5 shadow-2xl space-y-2.5 text-[#3a2618]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-black">
                <HelpCircle className="w-4 h-4 text-[#d18223]" />
                <span>{title}</span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer l'astuce"
                className="w-7 h-7 rounded-lg bg-[#efe2c8] border border-[#cbb187] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="space-y-1.5 text-xs text-[#593f28] leading-snug">
              {tips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-[#c97c1c] font-black">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
