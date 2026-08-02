import Image from 'next/image';

export function LogoIcon({ className }: { className?: string }) {
  return (
    <img 
      src="/icons/logo.png" 
      alt="upQue Logo"
      suppressHydrationWarning
      className={`object-contain ${className || ""}`}
    />
  );
}
