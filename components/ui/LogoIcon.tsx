import Image from 'next/image';

export function LogoIcon({ className }: { className?: string }) {
  return (
    <img 
      src="/icons/logo.png" 
      alt="Zyntune Logo" 
      className={`object-contain ${className || ""}`}
    />
  );
}
