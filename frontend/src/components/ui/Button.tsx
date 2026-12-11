import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

type Variant = "primary" | "secondary" | "tertiary" | "ghost" | "danger";
type Size = "lg" | "md" | "sm";

// Carbon buttons: square corners, label left, icon right, 110ms productive colour change.
const variants: Record<Variant, string> = {
  primary: "bg-blue text-white hover:bg-blue-hover active:bg-blue-active",
  secondary: "bg-inverse-3 text-white hover:bg-[#4c4c4c] active:bg-[#6f6f6f]",
  tertiary: "border border-blue text-blue hover:bg-blue hover:text-white active:bg-blue-active",
  ghost: "text-blue hover:bg-layer-hover active:bg-[#c6c6c6]",
  danger: "bg-danger text-white hover:bg-[#b81921]",
};

const sizes: Record<Size, string> = {
  lg: "min-h-12 pl-4 pr-4 text-[14px]",
  md: "min-h-10 pl-4 pr-4 text-[14px]",
  sm: "min-h-8 px-3 text-[14px]",
};

const base =
  "group inline-flex items-center justify-between gap-6 font-normal tracking-[0.16px] transition-colors duration-[110ms] ease-productive disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#c6c6c6] disabled:text-[#8d8d8d]";

function Content({ children, arrow, icon }: { children: ReactNode; arrow?: boolean; icon?: ReactNode }) {
  return (
    <>
      <span className="flex items-center gap-2">{children}</span>
      {arrow && <ArrowRight className="size-4 shrink-0 transition-transform duration-[240ms] ease-productive group-hover:translate-x-1" />}
      {!arrow && icon}
    </>
  );
}

type Common = { children: ReactNode; variant?: Variant; size?: Size; arrow?: boolean; icon?: ReactNode; className?: string };

export function ButtonLink({ to, children, variant = "primary", size = "lg", arrow = false, icon, className = "" }: Common & { to: string }) {
  return (
    <Link to={to} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      <Content arrow={arrow} icon={icon}>{children}</Content>
    </Link>
  );
}

export function Button({ children, variant = "primary", size = "lg", arrow = false, icon, className = "", type = "button", disabled, onClick }: Common & {
  type?: "button" | "submit"; disabled?: boolean; onClick?: () => void;
}) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      <Content arrow={arrow} icon={icon}>{children}</Content>
    </button>
  );
}
