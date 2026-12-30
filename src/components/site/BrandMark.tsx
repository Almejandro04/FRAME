import Link from "next/link";

interface BrandMarkProps {
  readonly className?: string;
  readonly dotClassName?: string;
}

/** Marca FRAME. con la A italicizada como signo tipográfico. */
export function BrandMark({ className, dotClassName }: BrandMarkProps) {
  const classes = className ? `brand ${className}` : "brand";
  const dotClasses = dotClassName ? `brand-dot ${dotClassName}` : "brand-dot";

  return (
    <Link href="/" className={classes} aria-label="FRAME · volver a la portada">
      FR<span className="brand-a">A</span>ME<span className={dotClasses}>.</span>
    </Link>
  );
}
