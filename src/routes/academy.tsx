import { BrandLogo, SiteHeader } from "@/components/craniomed/site-header";
import { Button } from "@/components/ui/button";
import heroBrain from "@/assets/neural-signal-hero.jpg";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
  Clock3,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Microscope,
  Plus,
  Presentation,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";

export const Route = createFileRoute("/academy")({
  head: () => ({
    meta: [
      { title: "Craniomed Academy | Clinical Neurophysiology Education" },
      {
        name: "description",
        content:
          "Explore clinical neurophysiology education, professional training, workshops, and learning opportunities with Craniomed Academy.",
      },
      { property: "og:title", content: "Craniomed Academy | Where Brain Science Education Begins" },
      {
        property: "og:description",
        content:
          "Explore clinical neurophysiology education, professional training, and practical workshops in EEG, NCS/EMG, VEP, BERA, and IONM.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: AcademyPage,
});

const trainingAreas = [
  {
    id: "eeg-monitoring",
    number: "01",
    title: "EEG Monitoring",
    subtitle: "Routine, Ambulatory, Home & ICU EEG",
    description:
      "Practical and clinical instruction covering 10–20 electrode application, impedance verification, ambulatory and home monitoring workflows, and continuous ICU EEG interpretation fundamentals.",
    image: "/services/ambulatory-eeg.jpg",
    badge: "EEG & ICU Monitoring",
  },
  {
    id: "emg-ncs",
    number: "02",
    title: "EMG & Nerve Conduction Studies",
    subtitle: "Electrodiagnostic Protocols",
    description:
      "Hands-on technical foundations for nerve conduction studies (NCS) and electrodiagnostic testing, focusing on sensor positioning, stimulation accuracy, and reliable signal recording.",
    image: "/services/ncs.jpg",
    badge: "Electrodiagnostics",
  },
  {
    id: "vep-bera-ionm",
    number: "03",
    title: "VEP, BERA & IONM",
    subtitle: "Evoked Potentials & Surgical Monitoring",
    description:
      "Focused clinical training in Visual Evoked Potentials (VEP), Brainstem Evoked Response Audiometry (BERA), and real-time Intraoperative Neurophysiological Monitoring (IONM).",
    image: "/services/ionm.jpg",
    badge: "Evoked Potentials & OR",
  },
] as const;

const learningApproachCards = [
  {
    id: "theoretical-learning",
    number: "01",
    title: "Theoretical Learning & Seminars",
    description:
      "Structured clinical neurophysiology seminars and foundational theory sessions grounded in real-world hospital protocols and ABRET-aligned standards.",
    icon: BookOpen,
    image: "/services/qsart.jpg",
  },
  {
    id: "practical-demonstrations",
    number: "02",
    title: "Practical Demonstrations",
    description:
      "Live equipment walk-throughs and waveform review demonstrations illustrating diagnostic setups across EEG, NCS, VEP, BERA, and intraoperative systems.",
    icon: Presentation,
    image: "/services/educational-training.jpg",
  },
  {
    id: "hands-on-training",
    number: "03",
    title: "Hands-On Clinical Training",
    description:
      "Guided practical workshops led by experienced neurophysiology professionals with 20+ years of combined technical and clinical expertise.",
    icon: Users,
    image: "/services/technician-training.jpg",
  },
] as const;

function getGoogleScriptUrl() {
  return (import.meta.env["NEXT_PUBLIC_GOOGLE_SCRIPT_URL"] as string | undefined)?.trim() || "";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AcademyPage() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    area: "EEG Monitoring",
    message: "",
  });
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    phone?: string;
    email?: string;
    message?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [formMessage, setFormMessage] = useState("");

  const scriptUrl = getGoogleScriptUrl();
  const isConfigured = Boolean(scriptUrl);

  function validateForm() {
    const errors: { name?: string; phone?: string; email?: string; message?: string } = {};
    const name = formData.name.trim();
    const phone = formData.phone.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();

    if (!name) errors.name = "Name is required.";
    if (!phone) {
      errors.phone = "Phone number is required.";
    } else if (phone.replace(/\D/g, "").length < 7) {
      errors.phone = "Please enter a valid phone number.";
    }
    if (!email) {
      errors.email = "Email address is required.";
    } else if (!EMAIL_PATTERN.test(email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!message) errors.message = "Message is required.";

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleFieldChange(field: keyof typeof formData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field !== "area" && formErrors[field]) {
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

  async function handleEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (!validateForm()) return;

    if (!scriptUrl) {
      setSubmitStatus("error");
      setFormMessage(
        "Training enquiry service is not configured yet. Please reach us directly at jishnubsv@gmail.com.",
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus("idle");
    setFormMessage("");

    try {
      const formattedMessage = `[Academy Enquiry — ${formData.area}]\nPhone: ${formData.phone.trim()}\n\n${formData.message.trim()}`;
      const response = await fetch(scriptUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          message: formattedMessage,
          date: new Date().toISOString(),
        }),
      });

      let confirmed = false;
      let errorDetail = "";

      if (response.ok) {
        const text = await response.text();
        try {
          const data = JSON.parse(text);
          if (data && (data.result === "success" || data.status === "success" || data.success === true)) {
            confirmed = true;
          } else if (data?.error || data?.message) {
            errorDetail = data.error || data.message;
          } else {
            confirmed = true;
          }
        } catch {
          confirmed = response.status === 200;
        }
      }

      if (confirmed) {
        setSubmitStatus("success");
        setFormMessage(
          "Thank you. Your Craniomed Academy enquiry has been received and our team will respond shortly.",
        );
        setFormData({
          name: "",
          phone: "",
          email: "",
          area: "EEG Monitoring",
          message: "",
        });
        setFormErrors({});
      } else {
        setSubmitStatus("error");
        setFormMessage(
          errorDetail ||
            "Unable to send your enquiry right now. Please try again or email jishnubsv@gmail.com.",
        );
      }
    } catch {
      setSubmitStatus("error");
      setFormMessage(
        "Unable to send your enquiry right now. Please check your network connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main id="top" className="site-shell">
      <SiteHeader activeNav="academy" contactHref="#academy-enquiry" />

      {/* 1. Hero Section */}
      <section className="hero-section academy-hero" aria-labelledby="academy-hero-title">
        <div className="hero-art" aria-hidden="true">
          <img alt="" fetchPriority="high" height={1024} src={heroBrain} width={1280} />
          <div className="hero-art-fade" />
          <div className="hero-art-caption">
            <span>CRANIOMED ACADEMY</span>
            <span>CLINICAL NEUROPHYSIOLOGY</span>
          </div>
        </div>

        <div className="hero-content">
          <p className="hero-kicker">
            <span className="hero-kicker-dot" /> CRANIOMED ACADEMY{" "}
            <span className="hero-kicker-rule" />
          </p>
          <h1 id="academy-hero-title">
            Where Brain Science
            <br />
            <span>Education Begins.</span>
          </h1>
          <p className="hero-copy">
            Explore clinical neurophysiology education, professional training, and learning
            opportunities with Craniomed.
          </p>
          <div className="hero-actions">
            <Button asChild className="hero-primary-button" size="lg" variant="signal">
              <a href="#training-areas">
                Explore Training <ArrowRight aria-hidden="true" />
              </a>
            </Button>
            <a className="hero-secondary-link" href="#academy-enquiry">
              Enquire Now <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
          <div className="hero-badges">
            <span className="hero-badge">
              <GraduationCap aria-hidden="true" /> Clinical Neurophysiology
            </span>
            <span className="hero-badge">
              <ShieldCheck aria-hidden="true" /> 20+ Years Clinical Expertise
            </span>
            <span className="hero-badge">
              <MapPin aria-hidden="true" /> UAE & Middle East
            </span>
          </div>
        </div>
      </section>

      {/* 2. About Craniomed Academy */}
      <section
        className="academy-about-section section-pad"
        id="academy-about"
        aria-labelledby="academy-about-title"
      >
        <div className="section-container academy-about-grid">
          <div className="academy-about-copy">
            <p className="section-eyebrow">
              <span /> ABOUT CRANIOMED ACADEMY
            </p>
            <h2 id="academy-about-title">
              Bridging hospital-grade clinical practice with structured neurophysiology education.
            </h2>
            <p>
              Craniomed Academy is the educational and training initiative of Craniomed, dedicated
              to advancing practical competence in clinical neurophysiology across the United Arab
              Emirates and Middle East.
            </p>
            <p>
              Connected directly to our active clinical services—spanning EEG monitoring,
              electrodiagnostic testing, sleep diagnostics, and intraoperative neuromonitoring—the
              academy connects healthcare professionals and aspiring technologists with real-world
              hospital methodologies, practical demonstrations, and structured workshops.
            </p>
            <div className="academy-about-points">
              <div className="academy-about-point">
                <BrainCircuit aria-hidden="true" />
                <div>
                  <strong>Rooted in Real Clinical Practice</strong>
                  <span>
                    Curriculum shaped by active hospital, ICU, and surgical monitoring workflows.
                  </span>
                </div>
              </div>
              <div className="academy-about-point">
                <Microscope aria-hidden="true" />
                <div>
                  <strong>20+ Years of Combined Team Experience</strong>
                  <span>
                    Guided by seasoned technologists and specialists in clinical neurophysiology.
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="academy-about-media">
            <img
              src="/services/educational-training.jpg"
              alt="Craniomed clinical neurophysiology seminar and demonstration"
              loading="lazy"
            />
            <div className="academy-media-tag">
              <Activity aria-hidden="true" />
              <span>WORKSHOPS · SEMINARS · DEMONSTRATIONS</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Clinical Training Areas */}
      <section
        className="academy-areas-section section-pad"
        id="training-areas"
        aria-labelledby="training-areas-title"
      >
        <div className="section-container">
          <div className="section-heading">
            <div>
              <p className="section-eyebrow">
                <span /> CLINICAL TRAINING AREAS
              </p>
              <h2 id="training-areas-title">Core neurodiagnostic disciplines.</h2>
              <p className="section-intro">
                Training topics aligned with Craniomed’s clinical services and practical technician
                education programs. Contact us to confirm upcoming session schedules and cohort
                availability.
              </p>
            </div>
            <a className="section-action-cue" href="#academy-enquiry">
              <span>Ask about topics</span>
              <span className="section-action-arrow" aria-hidden="true">
                <ArrowUpRight />
              </span>
            </a>
          </div>

          <div className="academy-cards-grid">
            {trainingAreas.map((area) => (
              <article className="service-item" key={area.id}>
                <div className="service-card-media">
                  <img
                    src={area.image}
                    alt={area.title}
                    className="service-card-img"
                    loading="lazy"
                  />
                  <div className="service-card-gradient" />
                  <div className="service-card-badge">
                    <span className="service-card-dot" />
                    <span>{area.badge}</span>
                  </div>
                  <span className="service-card-num">{area.number}</span>
                </div>
                <div className="service-body">
                  <div className="service-meta">
                    <span>TRAINING AREA {area.number}</span>
                    <span className="service-meta-line" />
                  </div>
                  <h3>{area.title}</h3>
                  <p className="service-fullname">{area.subtitle}</p>
                  <p className="service-description">{area.description}</p>
                  <a
                    className="service-link"
                    href="#academy-enquiry"
                    onClick={() => handleFieldChange("area", area.title)}
                  >
                    Enquire about {area.title} <ArrowRight aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Learning & Workshop Approach */}
      <section
        className="academy-approach-section section-pad"
        id="learning-approach"
        aria-labelledby="learning-approach-title"
      >
        <div className="section-container">
          <div className="section-heading">
            <div>
              <p className="section-eyebrow">
                <span /> LEARNING &amp; WORKSHOP APPROACH
              </p>
              <h2 id="learning-approach-title">How Craniomed Academy teaches.</h2>
              <p className="section-intro">
                Balanced clinical instruction combining structured neurophysiology theory, live
                demonstrations, and guided hands-on workshops.
              </p>
            </div>
          </div>

          <div className="academy-cards-grid">
            {learningApproachCards.map((card) => {
              const Icon = card.icon;
              return (
                <article className="academy-approach-card" key={card.id}>
                  <div className="academy-approach-media">
                    <img src={card.image} alt={card.title} loading="lazy" />
                  </div>
                  <div className="academy-approach-body">
                    <div className="academy-approach-top">
                      <span className="academy-approach-icon">
                        <Icon aria-hidden="true" />
                      </span>
                      <span className="academy-approach-num">{card.number}</span>
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Training Enquiry Section */}
      <section
        className="enquiry-section section-pad"
        id="academy-enquiry"
        aria-labelledby="academy-enquiry-title"
      >
        <div className="section-container enquiry-layout">
          <div className="enquiry-intro">
            <p className="section-eyebrow">
              <span /> TRAINING ENQUIRY
            </p>
            <h2 id="academy-enquiry-title">Start Your Learning Journey</h2>
            <p>
              Interested in clinical workshops, seminars, demonstrations, or neurophysiology
              technician training? Send us an enquiry and our clinical education coordinator will
              share current availability and program details.
            </p>

            <div className="enquiry-contact-details">
              <div className="enquiry-contact-item">
                <MapPin aria-hidden="true" />
                <div>
                  <strong>Location &amp; Region</strong>
                  <span>United Arab Emirates &amp; Middle East</span>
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
                <Clock3 aria-hidden="true" />
                <div>
                  <strong>Training Formats</strong>
                  <span>Workshops · Seminars · Practical Demonstrations</span>
                </div>
              </div>
            </div>
          </div>

          <form className="enquiry-form" onSubmit={handleEnquiry} noValidate>
            <div className="form-topline">
              <span>ACADEMY ENQUIRY FORM</span>
              <span>CRANIOMED ACADEMY</span>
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
                placeholder="Full name"
                required
                value={formData.name}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                aria-invalid={!!formErrors.name}
                disabled={isSubmitting}
              />
            </label>

            <div className="academy-form-row">
              <label className="form-field">
                <div className="form-field-header">
                  <span>Phone number</span>
                  {formErrors.phone && (
                    <span className="form-field-error" role="alert">
                      {formErrors.phone}
                    </span>
                  )}
                </div>
                <input
                  autoComplete="tel"
                  maxLength={32}
                  name="phone"
                  placeholder="+971 50 000 0000"
                  required
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  aria-invalid={!!formErrors.phone}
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
            </div>

            <label className="form-field">
              <div className="form-field-header">
                <span>Area of interest</span>
              </div>
              <select
                name="area"
                value={formData.area}
                onChange={(e) => handleFieldChange("area", e.target.value)}
                disabled={isSubmitting}
                className="academy-select"
              >
                <option value="EEG Monitoring">EEG Monitoring</option>
                <option value="EMG & Nerve Conduction Studies">
                  EMG &amp; Nerve Conduction Studies
                </option>
                <option value="VEP, BERA & IONM">VEP, BERA &amp; IONM</option>
                <option value="Workshops & Educational Seminars">
                  Workshops &amp; Educational Seminars
                </option>
                <option value="Neurophysiology Technician Training">
                  Neurophysiology Technician Training
                </option>
              </select>
            </label>

            <label className="form-field">
              <div className="form-field-header">
                <span>Message</span>
                {formErrors.message && (
                  <span className="form-field-error" role="alert">
                    {formErrors.message}
                  </span>
                )}
              </div>
              <textarea
                maxLength={2_000}
                name="message"
                placeholder="Tell us about your background or the clinical training area you would like to ask about."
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
                  Send training enquiry <ArrowRight aria-hidden="true" />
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
                  ? "Training enquiry service is currently in offline preview mode."
                  : "")}
            </p>
          </form>
        </div>
      </section>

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
            <a href="/#services">Services</a>
            <a href="/#additional-services">Equipment Rental</a>
            <a href="/academy">Craniomed Academy</a>
            <a href="/#about">About Us</a>
          </div>
          <div className="footer-links">
            <span>ENQUIRIES</span>
            <a href="#academy-enquiry">
              Training enquiry <ArrowUpRight aria-hidden="true" />
            </a>
            <a className="footer-contact-link" href="mailto:jishnubsv@gmail.com">
              jishnubsv@gmail.com
            </a>
            <span className="footer-note">UAE &amp; Middle East Coverage</span>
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
          <span>CRANIOMED ACADEMY · CLINICAL NEUROPHYSIOLOGY EDUCATION</span>
          <a href="#top">
            BACK TO TOP <Plus aria-hidden="true" />
          </a>
        </div>
      </footer>
    </main>
  );
}
