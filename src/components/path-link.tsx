import { Link } from "@tanstack/react-router";
import type { AnchorHTMLAttributes } from "react";

/** Links to an address that is only known at run time, such as where a notification leads. */
export default function PathLink({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <Link {...props} to="." href={href} />;
}
