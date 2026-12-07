import React from 'react';
import { HeartHandshake, Phone, MessageSquare, AlertCircle } from 'lucide-react';
import { CrisisResource } from '../../types/index.js';

export interface CrisisBannerProps {
  message?: string;
  resources?: CrisisResource[];
  onDismiss?: () => void;
}

export const CrisisBanner: React.FC<CrisisBannerProps> = ({
  message = 'If you are experiencing distress, you are not alone and support is always available.',
  resources = [],
  onDismiss,
}) => {
  return (
    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-6 shadow-md text-amber-950">
      <div className="flex items-start gap-4 mb-4">
        <div className="rounded-xl bg-amber-200 p-2.5 text-amber-800 shrink-0">
          <HeartHandshake className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-amber-900">We Care About Your Well-Being</h3>
          <p className="text-sm mt-1 text-amber-800 leading-relaxed font-normal">{message}</p>
        </div>
      </div>

      {resources && resources.length > 0 && (
        <div className="mt-4 pt-4 border-t border-amber-200/60">
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 mb-3">
            Verified 24/7 Free & Confidential Support Helplines:
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {resources.map((res, i) => (
              <div
                key={i}
                className="flex items-start gap-3 bg-white/80 rounded-xl p-3 border border-amber-200 shadow-sm"
              >
                {res.type === 'phone' ? (
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : res.type === 'text' ? (
                  <MessageSquare className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-xs text-slate-900">{res.name}</div>
                  <div className="text-sm font-bold text-primary mt-0.5">{res.contact}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {res.region} • {res.available}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {onDismiss && (
        <div className="mt-4 pt-3 flex justify-end">
          <button
            onClick={onDismiss}
            className="text-xs font-semibold text-amber-900 underline hover:text-amber-950 cursor-pointer"
          >
            Acknowledge & Close
          </button>
        </div>
      )}
    </div>
  );
};
