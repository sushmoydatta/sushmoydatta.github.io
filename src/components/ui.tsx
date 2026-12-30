import type { AnchorHTMLAttributes } from "react";

const external = (href?: string) => (href?.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {});

export function ButtonLink({ variant = "solid", ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: "solid" | "quiet" }) {
  return <a className={`btn btn-${variant}`} {...external(rest.href)} {...rest} />;
}

export function TextLink({ className = "", ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={`font-semibold underline decoration-1 underline-offset-4 hover:decoration-2 ${className}`} {...external(rest.href)} {...rest} />;
}
