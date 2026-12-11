import { Link } from "react-router";

/** Flat product mark: a pulse line drawn through two qubit nodes. */
export function LogoMark({ className = "size-6", inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect width="24" height="24" fill={inverse ? "#ffffff" : "#0f62fe"} />
      <path d="M3 13h4l2-5 3 9 2.5-6H21" fill="none" stroke={inverse ? "#0f62fe" : "#ffffff"} strokeWidth="1.8" strokeLinejoin="miter" />
    </svg>
  );
}

export function Logo({ to = "/", inverse = false, product }: { to?: string; inverse?: boolean; product?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="QHeartNet home">
      <LogoMark inverse={inverse} />
      <span className={`text-[16px] tracking-tight ${inverse ? "text-white" : "text-text"}`}>
        <span className="font-semibold">QHeart</span>Net
        {product && <span className={`ml-1.5 font-normal ${inverse ? "text-text-inverse-2" : "text-text-2"}`}>{product}</span>}
      </span>
    </Link>
  );
}
