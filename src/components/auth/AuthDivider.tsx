export default function AuthDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-4 text-xs uppercase tracking-wider text-charcoal/50">
      <span className="h-px flex-1 bg-champagne" />
      <span>{label}</span>
      <span className="h-px flex-1 bg-champagne" />
    </div>
  )
}
