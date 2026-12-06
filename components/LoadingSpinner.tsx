/** Spinning ring in the site colors. `className` is added to the centering wrapper. */
export default function LoadingSpinner({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`.trim()}>
      <div
        className="w-12 h-12 rounded-full animate-spin-custom"
        style={{
          borderWidth: '4px',
          borderStyle: 'solid',
          borderColor: 'var(--foreground) transparent var(--secondary-background) transparent',
          transformOrigin: 'center',
        }}
      />
    </div>
  );
}
