import { ButtonLink } from "../components/ui/Button";
import { Logo } from "../components/layout/Logo";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col px-6 py-6 sm:px-12">
      <Logo />
      <main className="flex flex-1 flex-col justify-center">
        <p className="text-[14px] text-text-2">Error 404</p>
        <h1 className="mt-2 text-[42px] font-light leading-tight">This page doesn't exist</h1>
        <p className="mt-4 max-w-lg text-[16px] text-text-2">The link may be broken or the page was moved.</p>
        <div className="mt-8 flex flex-wrap gap-px">
          <ButtonLink to="/" arrow className="min-w-56">Back to overview</ButtonLink>
          <ButtonLink to="/app" variant="tertiary" className="min-w-56">Open platform</ButtonLink>
        </div>
      </main>
    </div>
  );
}
