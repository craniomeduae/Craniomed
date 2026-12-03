import { useEffect, useRef, useState } from "react";
import { BrainCircuit, Clock3, ShieldCheck, ArrowRight, Activity, CheckCircle2, Lock } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function WhoWeAreHorizontal() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [activePanel, setActivePanel] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    gsap.registerPlugin(ScrollTrigger);

    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions as {
            isDesktop: boolean;
            reduceMotion: boolean;
          };

          if (isDesktop && !reduceMotion) {
            const getScrollDistance = () => track.scrollWidth - window.innerWidth;

            const horizontalTween = gsap.to(track, {
              x: () => -getScrollDistance(),
              ease: "none",
              scrollTrigger: {
                trigger: section,
                pin: true,
                scrub: 0.8,
                start: "top top",
                end: () => `+=${getScrollDistance()}`,
                invalidateOnRefresh: true,
                anticipatePin: 1,
                onUpdate: (self) => {
                  if (progressRef.current) {
                    progressRef.current.style.width = `${Math.min(100, Math.max(0, self.progress * 100))}%`;
                  }
                  const index = Math.min(4, Math.floor(self.progress * 5));
                  setActivePanel(index);
                },
              },
            });

            // Panel 1: Waveform signal line animation
            gsap.to(".who-wave-path", {
              strokeDashoffset: 0,
              duration: 2.2,
              repeat: -1,
              ease: "linear",
            });

            // Panels: Subtle staggered reveals as each enters viewport
            const panels = track.querySelectorAll(".who-story-panel");
            panels.forEach((panel) => {
              const elements = panel.querySelectorAll(".who-reveal-item");
              if (elements.length > 0) {
                gsap.from(elements, {
                  y: 28,
                  opacity: 0,
                  duration: 0.7,
                  stagger: 0.08,
                  ease: "power2.out",
                  scrollTrigger: {
                    trigger: panel,
                    containerAnimation: horizontalTween,
                    start: "left 85%",
                    toggleActions: "play none none reverse",
                  },
                });
              }
            });
          }
        },
      );
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="who-horizontal-section"
      aria-label="Who We Are — Craniomed Neurodiagnostics"
    >
      {/* Top Clinical Progress Bar & Live Status Indicator (Desktop) */}
      <div className="who-timeline-hud" aria-hidden="true">
        <div className="who-hud-inner">
          <div className="who-hud-brand">
            <span className="who-hud-dot" />
            <span className="who-hud-label">CRANIOMED / WHO WE ARE</span>
          </div>

          <div className="who-hud-milestones">
            {["01. Overview", "02. Credentialed", "03. Turnaround", "04. Security", "05. Trust"].map(
              (label, idx) => (
                <span
                  key={label}
                  className={`who-hud-step ${activePanel === idx ? "is-active" : ""}`}
                >
                  {label}
                </span>
              ),
            )}
          </div>

          <div className="who-hud-progress-track">
            <div ref={progressRef} className="who-hud-progress-fill" />
          </div>
        </div>
      </div>

      {/* Main Horizontal Story Track */}
      <div ref={trackRef} className="who-horizontal-track">
        {/* PANEL 01 — INTRODUCTION / WHO WE ARE */}
        <article className="who-story-panel panel-intro">
          <div className="who-panel-background-pattern" aria-hidden="true">
            <div className="who-panel-grid" />
          </div>

          <div className="who-panel-content">
            <div className="who-reveal-item who-panel-eyebrow">
              <span className="who-eyebrow-rule" />
              <span>WHO WE ARE</span>
              <span className="who-panel-num">PANEL 01 / 05</span>
            </div>

            <h2 className="who-reveal-item who-intro-headline">
              Hospital-grade neurodiagnostics.
              <br />
              <span className="who-headline-accent">Wherever care happens.</span>
            </h2>

            <p className="who-reveal-item who-intro-lead">
              Craniomed provides hospital-grade neurodiagnostic services across the United Arab
              Emirates — in the home, the ICU, and the operating room. We combine on-site
              credentialed technologists with remote board-certified physician oversight, so every
              study meets hospital standards without the hospital stay.
            </p>

            <div className="who-reveal-item who-intro-experience">
              <h3>Experience That Makes a Difference</h3>
              <p>
                With over 20 years of combined professional experience, our team brings extensive
                expertise in clinical neurophysiology, EEG monitoring, electrodiagnostic studies,
                and intraoperative neurophysiological monitoring.
              </p>
            </div>

            <div className="who-reveal-item who-intro-signals">
              <div className="who-signal-graphic" aria-hidden="true">
                <svg viewBox="0 0 420 60" fill="none" className="who-eeg-trace">
                  <path
                    className="who-wave-path"
                    d="M0 30h45l8-14 10 28 8-14h50l12-22 10 44 14-36 8 14h60l10-18 12 36 10-24 8 6h75l10-15 12 30 8-15h40"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="who-signal-meta">
                  <span className="who-meta-beacon" />
                  <span>CONTINUOUS CLINICAL TELEMETRY · 24/7 OVERSIGHT</span>
                </div>
              </div>

              <div className="who-intro-scroll-hint">
                <span>SCROLL HORIZONTALLY TO EXPLORE</span>
                <ArrowRight aria-hidden="true" />
              </div>
            </div>
          </div>
        </article>

        {/* PANEL 02 — CREDENTIALED EXPERTISE */}
        <article className="who-story-panel panel-credentials">
          <div className="who-panel-content who-split-layout">
            <div className="who-split-text">
              <div className="who-reveal-item who-panel-eyebrow">
                <span className="who-eyebrow-rule" />
                <span>CLINICAL EXCELLENCE</span>
                <span className="who-panel-num">PANEL 02 / 05</span>
              </div>

              <h2 className="who-reveal-item who-panel-headline">
                Expertise you can <span className="who-headline-accent">trust.</span>
              </h2>

              <div className="who-reveal-item who-card-badge">
                <ShieldCheck className="who-badge-icon" aria-hidden="true" />
                <h3>Credentialed team</h3>
              </div>

              <p className="who-reveal-item who-panel-body">
                American Board Certified EEG / EMG / Polysomnography Technologists and
                board-certified neurologists — backed by a dedicated team with 20+ years of
                clinical & technical experience.
              </p>

              <div className="who-reveal-item who-credential-tags">
                <div className="who-cred-tag">
                  <CheckCircle2 aria-hidden="true" />
                  <span>20+ Years of Neurodiagnostic & Technical Experience</span>
                </div>
                <div className="who-cred-tag">
                  <CheckCircle2 aria-hidden="true" />
                  <span>American Board Certified EEG / EMG / Polysomnography Technologist On-Site</span>
                </div>
                <div className="who-cred-tag">
                  <CheckCircle2 aria-hidden="true" />
                  <span>Board-Certified Neurologist Reading & Oversight</span>
                </div>
              </div>
            </div>

            <div className="who-split-visual" aria-hidden="true">
              <div className="who-technical-radar">
                <div className="who-radar-circle circle-1" />
                <div className="who-radar-circle circle-2" />
                <div className="who-radar-circle circle-3" />
                <div className="who-radar-crosshair-h" />
                <div className="who-radar-crosshair-v" />
                <div className="who-radar-center">
                  <ShieldCheck />
                </div>
                <span className="who-radar-metric top-left">20+ YRS EXPERIENCE</span>
                <span className="who-radar-metric bottom-right">AMERICAN BOARD CERTIFIED</span>
              </div>
            </div>
          </div>
        </article>

        {/* PANEL 03 — RAPID TURNAROUND */}
        <article className="who-story-panel panel-turnaround">
          <div className="who-panel-content">
            <div className="who-reveal-item who-panel-eyebrow">
              <span className="who-eyebrow-rule" />
              <span>TIMELY EVALUATION</span>
              <span className="who-panel-num">PANEL 03 / 05</span>
            </div>

            <h2 className="who-reveal-item who-panel-headline">
              Precision, without <span className="who-headline-accent">unnecessary waiting.</span>
            </h2>

            <div className="who-reveal-item who-card-badge">
              <Clock3 className="who-badge-icon" aria-hidden="true" />
              <h3>Rapid turnaround</h3>
            </div>

            <p className="who-reveal-item who-panel-body">
              Scheduling in 48 hours, reports in 5 business days.
            </p>

            <div className="who-reveal-item who-timeline-track">
              <div className="who-timeline-step">
                <div className="who-step-time">48</div>
                <div className="who-step-unit">HOURS</div>
                <div className="who-step-bar" />
                <div className="who-step-desc">
                  <strong>Rapid Scheduling</strong>
                  <span>On-site technologist dispatch across the UAE</span>
                </div>
              </div>

              <div className="who-timeline-connector">
                <div className="who-connector-line" />
                <ArrowRight className="who-connector-arrow" aria-hidden="true" />
              </div>

              <div className="who-timeline-step">
                <div className="who-step-time">05</div>
                <div className="who-step-unit">BUSINESS DAYS</div>
                <div className="who-step-bar bar-accent" />
                <div className="who-step-desc">
                  <strong>Physician Report</strong>
                  <span>Board-certified clinical interpretation delivered</span>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* PANEL 04 — SECURITY AND CONFIDENTIALITY */}
        <article className="who-story-panel panel-security">
          <div className="who-panel-content who-split-layout">
            <div className="who-split-text">
              <div className="who-reveal-item who-panel-eyebrow">
                <span className="who-eyebrow-rule" />
                <span>CONFIDENTIALITY & COMPLIANCE</span>
                <span className="who-panel-num">PANEL 04 / 05</span>
              </div>

              <h2 className="who-reveal-item who-panel-headline">
                Patient information deserves the <span className="who-headline-accent">highest care.</span>
              </h2>

              <div className="who-reveal-item who-card-badge">
                <BrainCircuit className="who-badge-icon" aria-hidden="true" />
                <h3>HIPAA compliant</h3>
              </div>

              <p className="who-reveal-item who-panel-body">
                Hospital-grade security standards, patient confidentiality, and encrypted
                neurophysiological data transmission.
              </p>

              <div className="who-reveal-item who-security-features">
                <div className="who-sec-pill">
                  <Lock aria-hidden="true" />
                  <span>Encrypted Neuro Telemetry</span>
                </div>
                <div className="who-sec-pill">
                  <ShieldCheck aria-hidden="true" />
                  <span>Hospital-Grade Privacy Protocols</span>
                </div>
                <div className="who-sec-pill">
                  <Activity aria-hidden="true" />
                  <span>Secure Physician Remote Access</span>
                </div>
              </div>
            </div>

            <div className="who-split-visual" aria-hidden="true">
              <div className="who-security-matrix">
                <div className="who-matrix-node node-a">
                  <span>HOSPITAL OR / ICU</span>
                  <div className="who-node-pulse" />
                </div>
                <div className="who-matrix-line line-1" />
                <div className="who-matrix-node node-center">
                  <Lock />
                  <span>ENCRYPTED CLOUD TELEMETRY</span>
                </div>
                <div className="who-matrix-line line-2" />
                <div className="who-matrix-node node-b">
                  <span>PHYSICIAN OVERSIGHT</span>
                  <div className="who-node-pulse" />
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* PANEL 05 — TRUST AND CREDENTIALS */}
        <article className="who-story-panel panel-trust">
          <div className="who-panel-content">
            <div className="who-reveal-item who-panel-eyebrow">
              <span className="who-eyebrow-rule" />
              <span>CONFIRMED STANDARDS</span>
              <span className="who-panel-num">PANEL 05 / 05</span>
            </div>

            <h2 className="who-reveal-item who-panel-headline">
              Uncompromising standards across the <span className="who-headline-accent">United Arab Emirates.</span>
            </h2>

            <p className="who-reveal-item who-trust-subtext">
              Our clinical model delivers hospital-standard neurodiagnostics to ICUs, operating
              theatres, and patient homes throughout the region.
            </p>

            <div className="who-reveal-item who-trust-quad">
              <div className="who-trust-box">
                <span className="who-trust-box-num">01</span>
                <span className="who-trust-box-dot" />
                <h4>
                  American Board Certified EEG / EMG / Polysomnography Technologist · 20+ Years
                  Experience
                </h4>
                <p>Seasoned team with 20+ years of technical expertise in precision electrode placement, impedance verification, and artifact rejection.</p>
              </div>

              <div className="who-trust-box">
                <span className="who-trust-box-num">02</span>
                <span className="who-trust-box-dot" />
                <h4>Board-Certified Neurologists</h4>
                <p>Real-time review and formal clinical diagnostic interpretations meeting hospital criteria.</p>
              </div>

              <div className="who-trust-box">
                <span className="who-trust-box-num">03</span>
                <span className="who-trust-box-dot" />
                <h4>Rapid Turnaround (48h / 5 days)</h4>
                <p>Urgent studies arranged within 48 hours; complete physician reports delivered in 5 business days.</p>
              </div>

              <div className="who-trust-box">
                <span className="who-trust-box-num">04</span>
                <span className="who-trust-box-dot" />
                <h4>HIPAA Compliant</h4>
                <p>End-to-end encrypted signals safeguarding sensitive neurological records and clinical evaluations.</p>
              </div>
            </div>

            <div className="who-reveal-item who-trust-cta">
              <a href="#contact" className="who-cta-link">
                <span>Start a clinical enquiry</span>
                <ArrowRight aria-hidden="true" />
              </a>
              <span className="who-cta-note">Serving Dubai, Abu Dhabi, and the Northern Emirates</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
