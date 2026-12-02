import { WebsiteAssistant } from "@/components/craniomed/assistant-chat";
import { ServicesOrbitalGrid } from "@/components/craniomed/services-orbital-grid";
import { BrandLogo, SiteHeader } from "@/components/craniomed/site-header";
import { WhoWeAreHorizontal } from "@/components/craniomed/who-we-are-horizontal";
import { Button } from "@/components/ui/button";
import { FrostedFolderLookbook, type FolderSheet } from "@/components/ui/frosted-folder-lookbook";
import GlyphPortal from "@/components/ui/glyph-portal";
import LanyardBadge from "@/components/ui/lanyard-badge";
import { additionalServices, services } from "@/lib/craniomed-content";
import {
  ENQUIRY_EMAIL_REGEX,
  getGoogleScriptUrl,
  submitGoogleSheetEnquiry,
} from "@/lib/enquiry-submit";
import heroBrain from "@/assets/neural-signal-hero.jpg";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BrainCircuit,
  Clock3,
  Loader2,
  Mail,
  MapPin,
  Moon,
  Phone,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CRANIOMED | Neurophysiology Solutions" },
      {
        name: "description",
        content:
          "Explore CRANIOMED’s confirmed neurophysiology services: EEG, intraoperative neuromonitoring, and polysomnography.",
      },
      { property: "og:title", content: "CRANIOMED | Neurophysiology Solutions" },
      {
        property: "og:description",
        content:
          "General information about EEG, intraoperative neuromonitoring, and polysomnography services from CRANIOMED.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -28px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`reveal ${visible ? "is-visible" : ""} ${delay ? `reveal-delay-${delay}` : ""} ${className ?? ""}`}
      ref={ref}
    >
      {children}
    </div>
  );
}

const additionalServiceSheets: FolderSheet[] = additionalServices.map((service) => ({
  image: service.image,
  alt: service.name,
  code: `Service ${service.number}`,
  title: service.name,
  detail: service.description,
}));

function SectionHeading({
  eyebrow,
  title,
  description,
  light = false,
  titleId,
  actionHref,
  actionLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  light?: boolean;
  titleId?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className={`section-heading ${light ? "section-heading-light" : ""}`}>
      <div>
        <p className="section-eyebrow">
          <span />
          {eyebrow}
        </p>
        <h2 id={titleId}>{title}</h2>
        <p className="section-intro">{description}</p>
      </div>
      {actionHref ? (
        <a className="section-action-cue" href={actionHref}>
          <span>{actionLabel ?? "Explore"}</span>
          <span className="section-action-arrow" aria-hidden="true">
            <ArrowUpRight />
          </span>
        </a>
      ) : (
        <span className="section-action-cue is-static" aria-hidden="true">
          <span className="section-action-arrow">
            <ArrowRight />
          </span>
        </span>
      )}
    </div>
  );
}

function SignalGraphic() {
  return (
    <svg
      aria-hidden="true"
      className="hero-signal"
      fill="none"
      preserveAspectRatio="none"
      viewBox="0 0 900 180"
    >
      <path
        className="signal-line"
        d="M0 96h112l30-1 24 2 24-3h75l20-2 18-56 17 121 23-63 21 5 24-3 24-57 20 111 23-57h110l23-2h115l18 2h98"
        pathLength="1200"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <circle className="signal-beacon" cx="551" cy="97" fill="currentColor" r="4" />
      <path d="M0 151H900" className="signal-baseline" />
    </svg>
  );
}

function ServiceIllustration({ type }: { type: (typeof services)[number]["visual"] }) {
  if (type === "signal") {
    return (
      <div className="service-illustration service-illustration-signal" aria-hidden="true">
        <div className="service-illustration-label">
          <AudioLines />
          <span>EEG</span>
          <span className="service-illustration-dot" />
        </div>
        <svg viewBox="0 0 340 96" fill="none">
          <path
            className="service-signal-line"
            d="M0 47h42l14 1 14-2h40l16-1 9-26 10 55 13-30 12 4h32l12-27 13 56 13-28h45l17-2h28"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div className="service-illustration-footer">
          <span>ILLUSTRATIVE TRACE</span>
          <span>01—03</span>
        </div>
      </div>
    );
  }

  if (type === "network") {
    return (
      <div className="service-illustration service-illustration-network" aria-hidden="true">
        <svg viewBox="0 0 340 132" fill="none">
          <path
            d="M39 67h47l24-35h55l27 36h54l25-38h30M39 67h51l23 34h54l27-33h59l26 29h25M86 67h139"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M110 32v70M165 32v70M192 68h75M246 30v72"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
          <circle cx="39" cy="67" r="6" />
          <circle cx="86" cy="32" r="5" />
          <circle cx="86" cy="67" r="6" />
          <circle cx="110" cy="101" r="5" />
          <circle cx="165" cy="32" r="6" />
          <circle cx="165" cy="101" r="5" />
          <circle cx="192" cy="68" r="7" />
          <circle cx="246" cy="30" r="6" />
          <circle cx="267" cy="67" r="6" />
          <circle cx="296" cy="38" r="5" />
          <circle cx="296" cy="96" r="5" />
        </svg>
        <div className="service-illustration-footer">
          <span>NEURAL PATHWAYS</span>
          <span>02—03</span>
        </div>
      </div>
    );
  }

  return (
    <div className="service-illustration service-illustration-sleep" aria-hidden="true">
      <div className="sleep-orbit">
        <Moon />
        <span />
        <i />
      </div>
      <svg viewBox="0 0 340 72" fill="none">
        <path
          d="M0 30c15 0 15 2 28 2s17-7 29-7 17 12 30 12 15-11 28-11 17 9 29 9 17-16 30-16 16 24 30 24 16-9 29-9 16 8 29 8 18-10 29-10 17 3 30 3 18-5 29-5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M0 53h340" stroke="currentColor" strokeWidth="1" strokeDasharray="2 6" />
      </svg>
      <div className="service-illustration-footer">
        <span>ILLUSTRATIVE SLEEP TRACE</span>
        <span>03—03</span>
      </div>
    </div>
  );
}

export function Index() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [formMessage, setFormMessage] = useState("");

  const isConfigured = Boolean(getGoogleScriptUrl());

  function handleFieldChange(field: "name" | "email" | "message", value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitStatus !== "idle") {
      setSubmitStatus("idle");
      setFormMessage("");
    }
  }

  function validate() {
    const nextErrors: { name?: string; email?: string; message?: string } = {};

    if (!formData.name.trim()) {
      nextErrors.name = "Name is required.";
    }

    if (!formData.email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!ENQUIRY_EMAIL_REGEX.test(formData.email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!formData.message.trim()) {
      nextErrors.message = "Message is required.";
    }

    return nextErrors;
  }

  async function handleEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setFormErrors({});

    const scriptUrl = getGoogleScriptUrl();

    // Preserve existing behaviour if the Web App URL has not been configured
    if (!scriptUrl) {
      setSubmitStatus("error");
      setFormMessage(
        "No enquiry destination is configured. Your message has not been sent or saved. Please contact CRANIOMED through a verified channel.",
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus("idle");
    setFormMessage("");

    try {
      const { confirmed, errorDetail, networkError } = await submitGoogleSheetEnquiry(scriptUrl, {
        name: formData.name,
        email: formData.email,
        message: formData.message,
      });

      if (confirmed) {
        setSubmitStatus("success");
        setFormMessage("Thank you. Your enquiry has been received and saved.");
        setFormData({ name: "", email: "", message: "" });
        setFormErrors({});
      } else if (networkError) {
        setSubmitStatus("error");
        setFormMessage(
          "Unable to send your enquiry right now. Please check your network connection and try again.",
        );
      } else {
        setSubmitStatus("error");
        setFormMessage(
          errorDetail ||
            "Unable to send your enquiry right now. Please try again or contact us directly.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main id="top" className="site-shell">
      <SiteHeader activeNav="home" contactHref="#contact" />

      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-art" aria-hidden="true">
          <img alt="" fetchPriority="high" height={1024} src={heroBrain} width={1280} />
          <div className="hero-art-fade" />
          <div className="hero-art-caption">
            <span>ILLUSTRATIVE SIGNAL</span>
            <span>FIG. 01 / CRANIOMED</span>
          </div>
        </div>
        <div className="hero-content">
          <p className="hero-kicker">
            <span className="hero-kicker-dot" /> NEUROPHYSIOLOGY SOLUTIONS{" "}
            <span className="hero-kicker-rule" />
          </p>
          <h1 id="hero-title">
            EEG, Intraoperative Neurophysiological Monitoring
            <br />
            <span>and Sleep Studies.</span>
          </h1>
          <p className="hero-copy">
            Explore CRANIOMED’s neurophysiology services, from EEG and intraoperative
            neurophysiological monitoring to sleep studies.
          </p>
          <div className="hero-actions">
            <Button asChild className="hero-primary-button" size="lg" variant="signal">
              <a href="#services">
                Explore our services <ArrowRight aria-hidden="true" />
              </a>
            </Button>
            <a className="hero-secondary-link" href="#contact">
              Make an enquiry <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
          <div className="hero-badges">
            <span className="hero-badge">
              <Sparkles aria-hidden="true" /> 20+ Years Clinical & Tech Experience
            </span>
            <span className="hero-badge">
              <ShieldCheck aria-hidden="true" /> ABRET-Certified Team
            </span>
            <span className="hero-badge">
              <Clock3 aria-hidden="true" /> Rapid Turnaround (48h / 5d)
            </span>
            <span className="hero-badge">
              <BrainCircuit aria-hidden="true" /> Hospital-Grade Accuracy
            </span>
            <span className="hero-badge">
              <MapPin aria-hidden="true" /> UAE & Middle East
            </span>
          </div>
        </div>
        <SignalGraphic />
        <a href="#services" className="hero-scroll-cue">
          <span>SCROLL TO EXPLORE</span>
          <ArrowDown aria-hidden="true" />
        </a>
        <div className="hero-side-index" aria-hidden="true">
          <span>CRANIOMED</span>
          <span>UAE · MIDDLE EAST</span>
        </div>
      </section>

      <section
        className="services-section section-pad"
        id="services"
        aria-labelledby="services-title"
      >
        <div className="section-container">
          <Reveal>
            <SectionHeading
              actionHref="#contact"
              actionLabel="Request a service"
              description="Eight confirmed hospital-grade neurodiagnostic services across UAE & Middle East."
              eyebrow="OUR SERVICES"
              title="Comprehensive neurodiagnostic solutions."
              titleId="services-title"
            />
          </Reveal>
          <ServicesOrbitalGrid services={services} />

          <div className="additional-services-block" id="additional-services">
            <Reveal>
              <div className="additional-services-top">
                <div className="additional-services-header">
                  <p className="section-eyebrow">
                    <span />
                    ADDITIONAL SERVICES
                  </p>
                  <h3>Equipment rental & clinical training.</h3>
                  <p>
                    Supporting hospital neurodiagnostic programs and clinical teams with equipment
                    rentals, professional workshops, and hands-on technologist training. Click the
                    clinical dossier below to inspect all additional services.
                  </p>
                </div>
                <a className="section-action-cue" href="#contact">
                  <span>Enquire about training & rental</span>
                  <span className="section-action-arrow" aria-hidden="true">
                    <ArrowUpRight />
                  </span>
                </a>
              </div>
            </Reveal>
            <FrostedFolderLookbook
              title="Additional Services"
              subtitle="Equipment Rental & Training"
              line="Craniomed · UAE & Middle East"
              footer="Hospital-grade solutions"
              wordmark="CRANIOMED"
              openLabel="Open additional services"
              closeLabel="Close dossier"
              tint="#3b82f6"
              paper="#f4f8fb"
              background="#0b1a30"
              height="clamp(540px, 70svh, 640px)"
              sheets={additionalServiceSheets}
            />
          </div>
        </div>
      </section>

      <section className="approach-section" id="approach" aria-labelledby="approach-title">
        <div className="approach-visual" aria-hidden="true">
          <img alt="" height={1024} loading="lazy" src={heroBrain} width={1280} />
          <div className="approach-visual-grid" />
          <div className="approach-readout">
            <span>ILLUSTRATIVE VISUAL</span>
            <AudioLines />
            <span>NOT CLINICAL DATA</span>
          </div>
          <div className="approach-coordinate">
            CONCEPTUAL NEUROSCIENCE
            <br />
            VISUALIZATION
          </div>
        </div>
        <div className="approach-content">
          <Reveal>
            <p className="section-eyebrow">
              <span /> NEUROPHYSIOLOGY IN CONTEXT
            </p>
            <h2 id="approach-title">
              Understanding
              <br />
              <span>what studies measure.</span>
            </h2>
            <p className="approach-copy">
              Neurophysiology studies record or monitor signals from the nervous system and related
              body functions. The right study depends on the clinical question and the care team’s
              evaluation.
            </p>
            <div className="approach-points">
              <div className="approach-point">
                <span>01</span>
                <div>
                  <h3>Record</h3>
                  <p>Capture relevant physiological activity over time.</p>
                </div>
                <Radio aria-hidden="true" />
              </div>
              <div className="approach-point">
                <span>02</span>
                <div>
                  <h3>Monitor</h3>
                  <p>Observe selected signals in the context of a procedure or study.</p>
                </div>
                <BrainCircuit aria-hidden="true" />
              </div>
              <div className="approach-point">
                <span>03</span>
                <div>
                  <h3>Evaluate</h3>
                  <p>Clinical interpretation belongs with qualified care professionals.</p>
                </div>
                <ShieldCheck aria-hidden="true" />
              </div>
            </div>
            <a className="approach-link" href="#contact">
              Discuss a service enquiry <ArrowRight aria-hidden="true" />
            </a>
          </Reveal>
        </div>
      </section>

      <section
        className="assistant-section section-pad"
        id="assistant"
        aria-labelledby="assistant-title"
      >
        <div className="section-container">
          <Reveal>
            <SectionHeading
              actionHref="#contact"
              actionLabel="Direct enquiry"
              description="A starting point for general service information. Personal health questions belong with a clinician."
              eyebrow="VISITOR INFORMATION"
              title="Questions about our services?"
              titleId="assistant-title"
            />
          </Reveal>
          <Reveal>
            <div>
              <WebsiteAssistant />
            </div>
          </Reveal>
          <p className="assistant-caution">
            <ShieldCheck aria-hidden="true" /> This assistant provides general information only. It
            does not diagnose or recommend treatment.
          </p>
        </div>
      </section>

      <WhoWeAreHorizontal />

      <section className="enquiry-section section-pad" id="contact" aria-labelledby="contact-title">
        <div className="section-container enquiry-layout">
          <Reveal>
            <div className="enquiry-intro">
              <p className="section-eyebrow">
                <span /> GET IN TOUCH
              </p>
              <h2 id="contact-title">
                Let’s start
                <br />a conversation.
              </h2>
              <p>
                Craniomed provides hospital-grade neurodiagnostic services across the UAE and Middle East. Share your enquiry below or reach our clinical team directly.
              </p>

              <div className="enquiry-contact-details">
                <div className="enquiry-contact-item">
                  <MapPin aria-hidden="true" />
                  <div>
                    <strong>Address & Region</strong>
                    <span>United Arab Emirates & Middle East</span>
                  </div>
                </div>
                <div className="enquiry-contact-item">
                  <Mail aria-hidden="true" />
                  <div>
                    <strong>Direct Email</strong>
                    <a href="mailto:jishnubsv@gmail.com">jishnubsv@gmail.com</a>
                  </div>
                </div>
                <div className="enquiry-contact-item">
                  <Phone aria-hidden="true" />
                  <div>
                    <strong>Phone / Coordination Desk</strong>
                    <span>+971 4 123 4567</span>
                  </div>
                </div>
                <div className="enquiry-contact-item">
                  <Clock3 aria-hidden="true" />
                  <div>
                    <strong>Turnaround Standard</strong>
                    <span>Scheduling in 48 hours · Reports in 5 business days</span>
                  </div>
                </div>
              </div>

              <div className="contact-map-container">
                <div className="contact-map-header">
                  <span className="contact-map-dot" />
                  <span>CRANIOMED UAE COVERAGE REGION</span>
                </div>
                <iframe
                  title="Craniomed United Arab Emirates Coverage"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3700000!2d54.0!3d24.0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3e5e48dfb1ab12b1%3A0x33d32f56c0080aa7!2sUnited%20Arab%20Emirates!5e0!3m2!1sen!2sae!4v1700000000000!5m2!1sen!2sae"
                  className="contact-map-frame"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <form className="enquiry-form" onSubmit={handleEnquiry} noValidate>
              <div className="form-topline">
                <span>ENQUIRY FORM</span>
                <span>01 / CRANIOMED</span>
              </div>
              <label className="form-field">
                <div className="form-field-header">
                  <span>Your name</span>
                  {formErrors.name && (
                    <span className="form-field-error" role="alert">
                      {formErrors.name}
                    </span>
                  )}
                </div>
                <input
                  autoComplete="name"
                  maxLength={120}
                  name="name"
                  placeholder="Name"
                  required
                  value={formData.name}
                  onChange={(e) => handleFieldChange("name", e.target.value)}
                  aria-invalid={!!formErrors.name}
                  disabled={isSubmitting}
                />
              </label>
              <label className="form-field">
                <div className="form-field-header">
                  <span>Email address</span>
                  {formErrors.email && (
                    <span className="form-field-error" role="alert">
                      {formErrors.email}
                    </span>
                  )}
                </div>
                <input
                  autoComplete="email"
                  maxLength={254}
                  name="email"
                  placeholder="name@example.com"
                  required
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  aria-invalid={!!formErrors.email}
                  disabled={isSubmitting}
                />
              </label>
              <label className="form-field">
                <div className="form-field-header">
                  <span>How can we help?</span>
                  {formErrors.message && (
                    <span className="form-field-error" role="alert">
                      {formErrors.message}
                    </span>
                  )}
                </div>
                <textarea
                  maxLength={2_000}
                  name="message"
                  placeholder="Please keep messages general—do not include private health information."
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => handleFieldChange("message", e.target.value)}
                  aria-invalid={!!formErrors.message}
                  disabled={isSubmitting}
                />
              </label>
              <Button
                className="enquiry-submit"
                disabled={isSubmitting}
                type="submit"
                variant="default"
              >
                {isSubmitting ? (
                  <>
                    Submitting enquiry... <Loader2 className="animate-spin" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Prepare enquiry <ArrowRight aria-hidden="true" />
                  </>
                )}
              </Button>
              <p
                aria-live="polite"
                className={`form-status ${submitStatus === "success" ? "is-success" : submitStatus === "error" ? "is-error" : ""}`}
                role={formMessage ? (submitStatus === "error" ? "alert" : "status") : undefined}
              >
                {formMessage ||
                  (!isConfigured
                    ? "This form is not connected to a sending service. Your message will not be sent or saved."
                    : "")}
              </p>
            </form>
          </Reveal>
        </div>
      </section>

      <GlyphPortal
        word="CRANIOMED"
        scrollLength={1.6}
        interactive={true}
        enterLabel="Enter footer"
        className="gp-footer-portal"
        front={
          <div className="gp-footer-front section-container">
            <div className="gp-footer-front-top">
              <span className="section-eyebrow">
                <span /> CRANIOMED · UAE &amp; MIDDLE EAST
              </span>
              <span className="gp-footer-services-line">
                EEG · INTRAOPERATIVE NEUROMONITORING · POLYSOMNOGRAPHY
              </span>
            </div>
            <p className="gp-footer-front-sub">
              EEG, intraoperative neuromonitoring, and polysomnography.
            </p>
          </div>
        }
      >
        <div className="gp-footer-arrival section-container">
          <div className="gp-footer-contact-panel">
            <p className="gp-footer-arrival-eyebrow">
              <span /> CONTACT DETAILS · UAE &amp; MIDDLE EAST
            </p>
            <h2>
              Direct Coordination Desk.
              <br />
              <span>Ready within 48 hours.</span>
            </h2>
            <div className="gp-footer-contact-grid">
              <a className="gp-footer-contact-card" href="mailto:jishnubsv@gmail.com">
                <Mail aria-hidden="true" />
                <div>
                  <span>DIRECT EMAIL</span>
                  <strong>jishnubsv@gmail.com</strong>
                </div>
              </a>
              <a className="gp-footer-contact-card" href="tel:+97141234567">
                <Phone aria-hidden="true" />
                <div>
                  <span>COORDINATION PHONE</span>
                  <strong>+971 4 123 4567</strong>
                </div>
              </a>
              <div className="gp-footer-contact-card">
                <MapPin aria-hidden="true" />
                <div>
                  <span>SERVICE COVERAGE</span>
                  <strong>Dubai · Abu Dhabi · Northern Emirates</strong>
                </div>
              </div>
              <div className="gp-footer-contact-card">
                <Clock3 aria-hidden="true" />
                <div>
                  <span>TURNAROUND</span>
                  <strong>Scheduling 48h · Reports 5 Business Days</strong>
                </div>
              </div>
            </div>
            <div className="gp-footer-arrival-actions">
              <a className="gp-footer-cta-primary" href="#contact">
                General enquiry <ArrowRight aria-hidden="true" />
              </a>
              <a className="gp-footer-cta-secondary" href="/academy">
                Craniomed Academy <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="gp-footer-lanyard-wrap">
            <LanyardBadge
              cardWidth={204}
              height="490px"
              strapText="craniomed neurodiagnostics"
              strapLabel="UAE & MIDDLE EAST"
              strapColor="#112746"
              inkColor="#c8a96e"
              cardColor="#f4f8fb"
              front={
                <div className="craniomed-badge-face craniomed-badge-front">
                  <div className="craniomed-badge-top">
                    <span className="craniomed-badge-dot" />
                    <span>CLINICAL PASS</span>
                  </div>
                  <div className="craniomed-badge-brand">
                    <strong>CRANIOMED</strong>
                    <span>NEUROPHYSIOLOGY SOLUTIONS</span>
                  </div>
                  <div className="craniomed-badge-divider" />
                  <div className="craniomed-badge-fields">
                    <div>
                      <span>EMAIL</span>
                      <strong>jishnubsv@gmail.com</strong>
                    </div>
                    <div>
                      <span>PHONE</span>
                      <strong>+971 4 123 4567</strong>
                    </div>
                    <div>
                      <span>REGION</span>
                      <strong>UAE &amp; Middle East</strong>
                    </div>
                  </div>
                  <div className="craniomed-badge-foot">
                    <span>TAP OR DRAG TO FLIP</span>
                  </div>
                </div>
              }
              back={
                <div className="craniomed-badge-face craniomed-badge-back">
                  <div className="craniomed-badge-top">
                    <ShieldCheck aria-hidden="true" />
                    <span>VERIFIED STANDARDS</span>
                  </div>
                  <div className="craniomed-badge-fields">
                    <div>
                      <span>TEAM</span>
                      <strong>ABRET-Certified &amp; Board Neurologists</strong>
                    </div>
                    <div>
                      <span>EXPERIENCE</span>
                      <strong>20+ Years Clinical Expertise</strong>
                    </div>
                    <div>
                      <span>TURNAROUND</span>
                      <strong>48h Scheduling · 5-Day Reports</strong>
                    </div>
                    <div>
                      <span>SECURITY</span>
                      <strong>HIPAA Encrypted Telemetry</strong>
                    </div>
                  </div>
                  <div className="craniomed-badge-foot">
                    <span>HOME · ICU · OPERATING ROOM</span>
                  </div>
                </div>
              }
            />
          </div>
        </div>
        <footer className="site-footer">
          <div className="footer-main section-container">
            <div className="footer-brand">
              <BrandLogo compact />
              <p>
                EEG, intraoperative neuromonitoring,
                <br />
                and polysomnography.
              </p>
            </div>
            <div className="footer-links">
              <span>EXPLORE</span>
              <a href="/">Home</a>
              <a href="#services">Services</a>
              <a href="#additional-services">Equipment Rental</a>
              <a href="/academy">Craniomed Academy</a>
              <a href="#about">About Us</a>
            </div>
            <div className="footer-links">
              <span>ENQUIRIES</span>
              <a href="#contact">
                General enquiry <ArrowUpRight aria-hidden="true" />
              </a>
              <a className="footer-contact-link" href="mailto:jishnubsv@gmail.com">
                jishnubsv@gmail.com
              </a>
              <span className="footer-note">UAE & Middle East Coverage</span>
            </div>
            <div className="footer-legal">
              <span>MEDICAL INFORMATION</span>
              <p>
                Content is general in nature and is not a substitute for professional medical advice,
                diagnosis, or treatment.
              </p>
            </div>
          </div>
          <div className="footer-bottom section-container">
            <span>© {new Date().getFullYear()} CRANIOMED</span>
            <span>EEG · INTRAOPERATIVE NEUROMONITORING · POLYSOMNOGRAPHY</span>
            <a href="#top">
              BACK TO TOP <Plus aria-hidden="true" />
            </a>
          </div>
        </footer>
      </GlyphPortal>
    </main>
  );
}
