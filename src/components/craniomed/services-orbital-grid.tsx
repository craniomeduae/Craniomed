import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export interface ServiceCardItem {
  id: string;
  number: string;
  name: string;
  fullName: string;
  description: string;
  image: string;
  badge: string;
}

export function ServiceCardArticle({
  service,
  metaLabel = "SERVICE",
}: {
  service: ServiceCardItem;
  metaLabel?: string;
}) {
  return (
    <article className="service-item">
      <div className="service-card-media">
        <img
          src={service.image}
          alt={service.name}
          className="service-card-img"
          loading="lazy"
        />
        <div className="service-card-gradient" />
        <div className="service-card-badge">
          <span className="service-card-dot" />
          <span>{service.badge}</span>
        </div>
        <span className="service-card-num">{service.number}</span>
      </div>
      <div className="service-body">
        <div className="service-meta">
          <span>
            {metaLabel} {service.number}
          </span>
          <span className="service-meta-line" />
        </div>
        <h3>{service.name}</h3>
        <p className="service-fullname">{service.fullName}</p>
        <p className="service-description">{service.description}</p>
        <a className="service-link" href="#contact">
          Ask about this service <ArrowRight aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

/** Compute the circular orbital offset from a card's un-transformed grid position. */
function getOrbitalOffset(
  cardEl: HTMLElement,
  gridEl: HTMLElement,
  index: number,
  total: number,
  angleOffsetRad: number,
  isDesktop: boolean,
) {
  const gridWidth = gridEl.clientWidth;
  const gridHeight = gridEl.clientHeight;
  if (!gridWidth || !gridHeight) {
    return { x: 0, y: 0, rotation: 0 };
  }

  const cardCenterX = cardEl.offsetLeft + cardEl.offsetWidth / 2;
  const cardCenterY = cardEl.offsetTop + cardEl.offsetHeight / 2;

  const orbitCenterX = gridWidth / 2;
  const orbitCenterY = Math.min(250, gridHeight * 0.36);

  const rx = isDesktop ? Math.min(gridWidth * 0.3, 350) : Math.min(gridWidth * 0.25, 190);
  const ry = isDesktop ? 165 : 115;

  const theta = (index / total) * Math.PI * 2 - Math.PI / 2 + angleOffsetRad;
  const orbitX = orbitCenterX + Math.cos(theta) * rx;
  const orbitY = orbitCenterY + Math.sin(theta) * ry;

  return {
    x: orbitX - cardCenterX,
    y: orbitY - cardCenterY,
    rotation: Math.cos(theta) * (isDesktop ? 13 : 8),
  };
}

export function ServicesOrbitalGrid({ services }: { services: readonly ServiceCardItem[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    gsap.registerPlugin(ScrollTrigger);

    const stage = stageRef.current;
    const grid = gridRef.current;
    if (!stage || !grid) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          isTablet: "(min-width: 640px) and (max-width: 1023px)",
          isMobile: "(max-width: 639px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, isTablet, isMobile, reduceMotion } = context.conditions as {
            isDesktop: boolean;
            isTablet: boolean;
            isMobile: boolean;
            reduceMotion: boolean;
          };

          if (reduceMotion) return;

          const cards = Array.from(grid.querySelectorAll<HTMLElement>(".service-orbital-card"));
          if (cards.length === 0) return;

          if (isDesktop || isTablet) {
            const total = cards.length;
            const initialScale = isDesktop ? 0.56 : 0.68;

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: stage,
                start: "top 88%",
                end: "top 18%",
                scrub: 0.85,
                invalidateOnRefresh: true,
              },
            });

            if (ringRef.current) {
              tl.fromTo(
                ringRef.current,
                { rotation: -24, scale: 0.88, opacity: 0.35 },
                { rotation: 48, scale: 1.06, opacity: 1, duration: 0.45, ease: "power1.out" },
                0,
              ).to(
                cueRef.current,
                { opacity: 0, y: -12, duration: 0.35, ease: "power2.in" },
                0.65,
              );
            }

            cards.forEach((card, i) => {
              // Phase 1: Circular orbital sweep before expanding outward
              tl.fromTo(
                card,
                {
                  x: () => getOrbitalOffset(card, grid, i, total, -0.45, isDesktop).x,
                  y: () => getOrbitalOffset(card, grid, i, total, -0.45, isDesktop).y,
                  rotation: () => getOrbitalOffset(card, grid, i, total, -0.45, isDesktop).rotation,
                  scale: initialScale,
                  opacity: 0.4,
                },
                {
                  x: () => getOrbitalOffset(card, grid, i, total, 0.18, isDesktop).x,
                  y: () => getOrbitalOffset(card, grid, i, total, 0.18, isDesktop).y,
                  rotation: () =>
                    getOrbitalOffset(card, grid, i, total, 0.18, isDesktop).rotation * 0.7,
                  scale: initialScale + 0.08,
                  opacity: 0.88,
                  duration: 0.36,
                  ease: "sine.inOut",
                },
                i * 0.012,
              ).to(
                card,
                {
                  x: 0,
                  y: 0,
                  rotation: 0,
                  scale: 1,
                  opacity: 1,
                  duration: 0.64,
                  ease: "power2.out",
                  clearProps: "transform",
                },
                0.32 + i * 0.025,
              );
            });
          } else if (isMobile) {
            cards.forEach((card, i) => {
              const dir = i % 2 === 0 ? -1 : 1;
              gsap.fromTo(
                card,
                {
                  x: dir * 28,
                  y: 40,
                  rotation: dir * 4,
                  scale: 0.92,
                  opacity: 0.35,
                },
                {
                  x: 0,
                  y: 0,
                  rotation: 0,
                  scale: 1,
                  opacity: 1,
                  ease: "power2.out",
                  clearProps: "transform",
                  scrollTrigger: {
                    trigger: card,
                    start: "top 92%",
                    end: "top 64%",
                    scrub: 0.65,
                    invalidateOnRefresh: true,
                  },
                },
              );
            });
          }
        },
      );
    }, stageRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <div ref={stageRef} className="services-orbital-stage">
      {/* Subtle circular orbital track indicator immediately before the services list */}
      <div ref={cueRef} className="services-orbital-cue" aria-hidden="true">
        <svg ref={ringRef} viewBox="0 0 120 120" className="services-orbital-ring" fill="none">
          <circle
            cx="60"
            cy="60"
            r="52"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.35"
          />
          <path
            d="M60 8 A52 52 0 0 1 112 60"
            stroke="var(--brand-red)"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="112" cy="60" r="3" fill="var(--brand-red)" />
          <circle cx="60" cy="8" r="2.5" fill="currentColor" />
        </svg>
        <span className="services-orbital-cue-label">ORBITAL CLINICAL SPECTRUM</span>
      </div>

      <div ref={gridRef} className="service-grid services-orbital-grid">
        {services.map((service) => (
          <div className="service-orbital-card" key={service.id}>
            <ServiceCardArticle service={service} />
          </div>
        ))}
      </div>
    </div>
  );
}
