import React from 'react';

export function BrandName({ className = "" }: { className?: string }) {
  return (
    <span className={`font-semibold tracking-tight ${className}`}>
      up<span className="underline decoration-[1.5px] underline-offset-2">Q</span>ue
    </span>
  );
}
