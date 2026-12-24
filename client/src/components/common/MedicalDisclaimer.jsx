import { Info } from 'lucide-react';

export default function MedicalDisclaimer({ className = '' }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border border-border/80 bg-slate-50 px-3.5 py-2.5 text-xs text-text-secondary ${className}`}
    >
      <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-text-secondary" aria-hidden="true" />
      <span>
        Sweety is intended for personal blood glucose tracking only and does not provide medical
        diagnosis, treatment recommendations, or replace professional medical advice.
      </span>
    </div>
  );
}
