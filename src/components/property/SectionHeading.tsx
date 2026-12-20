export default function SectionHeading({
  title,
  eyebrow,
  description,
}: {
  title: string
  eyebrow?: string
  description?: string
}) {
  return (
    <div className="mb-6">
      {eyebrow && (
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-sage">{eyebrow}</p>
      )}
      <h2 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h2>
      {description && <p className="mt-2 max-w-2xl text-sm text-charcoal/70">{description}</p>}
    </div>
  )
}
