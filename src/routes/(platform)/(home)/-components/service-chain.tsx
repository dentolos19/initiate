import { Link } from "@tanstack/react-router";

import ImageWrapper from "#/components/ui/image-wrapper";
import type { Service } from "#/lib/client/schema";

// The logo's triangle: three points, joined by chains.
const corners = [
  { x: 240, y: 84 },
  { x: 396, y: 340 },
  { x: 84, y: 340 },
];
const cornerSize = 112;
const linksPerSide = 7;

/** Draws the logo's chained triangle, with a service people can open at each corner. */
export default function ServiceChain({ services = [] }: { services?: Service[] }) {
  return (
    <div className={"relative mx-auto h-110 w-120 max-lg:hidden"}>
      <svg aria-hidden={"true"} className={"absolute inset-0"} fill={"none"} viewBox={"0 0 480 440"}>
        {corners.map((from, side) => {
          const to = corners[(side + 1) % corners.length]!;
          const distance = Math.hypot(to.x - from.x, to.y - from.y);
          const across = (to.x - from.x) / distance;
          const down = (to.y - from.y) / distance;
          const angle = (Math.atan2(down, across) * 180) / Math.PI;
          // The chain runs between the edges of two corners, with its ends hooked just behind them.
          const start = cornerSize / 2 / Math.max(Math.abs(across), Math.abs(down)) - 4;
          const length = (distance - 2 * start) / linksPerSide;
          return Array.from({ length: linksPerSide }, (_, index) => {
            const at = start + (index + 0.5) * length;
            const x = from.x + across * at;
            const y = from.y + down * at;
            // Every other link of a chain is seen from its edge.
            const flat = index % 2 === 0;
            const height = flat ? 14 : 4;
            return (
              <rect
                key={`${side}-${index}`}
                className={"fill-mode-backwards motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in"}
                height={height}
                rx={height / 2}
                stroke={"currentColor"}
                strokeWidth={flat ? 3.5 : 0}
                fill={flat ? "none" : "currentColor"}
                style={{ animationDelay: `${(side * linksPerSide + index) * 28}ms` }}
                transform={`rotate(${angle} ${x} ${y})`}
                width={length + 7}
                x={x - (length + 7) / 2}
                y={y - height / 2}
              />
            );
          });
        })}
      </svg>
      {corners.map((corner, index) => {
        const service = services[index];
        const position = { left: corner.x, top: corner.y };
        const shape = "absolute size-28 -translate-1/2 overflow-hidden rounded-2xl bg-brand-foreground";
        if (!service) return <div key={corner.x} className={shape} style={position} />;
        return (
          <Link
            key={corner.x}
            className={`${shape} transition-shadow outline-none hover:ring-4 hover:ring-brand-foreground/40 focus-visible:ring-4 focus-visible:ring-ring`}
            params={{ id: service.id }}
            style={position}
            title={service.name}
            to="/services/$id"
          >
            <ImageWrapper
              priority
              alt={service.name}
              className={"size-full"}
              src={service.imageUrl ?? service.bannerUrl}
            />
          </Link>
        );
      })}
    </div>
  );
}
