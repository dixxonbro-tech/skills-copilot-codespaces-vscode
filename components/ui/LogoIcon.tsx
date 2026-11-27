export function LogoIcon({ className }: { className?: string }) {
  return (
    <img 
      src="/icons/logo.png?v=2" 
      alt="upQue Logo"
      suppressHydrationWarning
      className={`object-contain ${className || ""}`}
    />
  );
}
