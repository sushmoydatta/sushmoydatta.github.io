import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center rounded-md px-5 py-2 text-base font-semibold select-none cursor-pointer transition-colors duration-150";
const variants = {
  primary: "bg-accent text-on-accent hover:bg-ink hover:text-page",
  quiet: "border border-ink/45 text-ink hover:border-ink hover:bg-ink/10",
  // For use on the accent-coloured contact band
  band: "bg-on-accent text-accent hover:opacity-85",
  bandQuiet: "border border-on-accent/50 text-on-accent hover:border-on-accent hover:bg-on-accent/10",
};
type Variant = keyof typeof variants;

const external = (href?: string) => (href?.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {});

export function ButtonLink({ variant = "primary", className = "", ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant }) {
  return <a className={`${base} ${variants[variant]} ${className}`} {...external(rest.href)} {...rest} />;
}

export function Button({ variant = "primary", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

export function TextLink({ className = "", ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      className={`font-semibold text-accent underline decoration-accent/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-accent ${className}`}
      {...external(rest.href)}
      {...rest}
    />
  );
}

export function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="wrap py-20 lg:py-32">
      <h2 className="type-section max-w-[18ch]">{title}</h2>
      {intro && <p className="mt-5 max-w-[60ch] text-dim">{intro}</p>}
      <div className="mt-12 lg:mt-20">{children}</div>
    </section>
  );
}
