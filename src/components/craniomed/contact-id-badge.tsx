import logoMark from "@/assets/craniomed-symbol.png";
import LanyardBadge from "@/components/ui/lanyard-badge";
import { Clock3, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

/**
 * Interactive vertical Craniomed clinical ID badge for the Contact section,
 * reusing the same hanging LanyardBadge physics, clip, lanyard, and 3D flip
 * interaction pattern used in the footer.
 */
export function ContactIdBadge() {
  return (
    <div className="contact-id-lanyard-stage">
      <LanyardBadge
        cardWidth={248}
        height="560px"
        strapText="craniomed neurodiagnostics"
        strapLabel="UAE & MIDDLE EAST"
        strapColor="#112746"
        inkColor="#c8a96e"
        cardColor="#f8fbff"
        front={
          <div className="craniomed-badge-face craniomed-badge-front contact-id-card-front">
            <div className="contact-id-card-bar">
              <div className="craniomed-badge-top">
                <span className="craniomed-badge-dot" />
                <span>CLINICAL CONTACT ID</span>
              </div>
              <span className="contact-id-card-code">CM · UAE</span>
            </div>

            <div className="contact-id-card-brand">
              <img alt="CRANIOMED logo" height={28} src={logoMark} width={28} />
              <div>
                <strong>CRANIOMED</strong>
                <span>NEUROPHYSIOLOGY SOLUTIONS</span>
              </div>
            </div>

            <div className="craniomed-badge-divider" />

            <div className="contact-id-card-rows">
              <div className="contact-id-card-row">
                <MapPin aria-hidden="true" />
                <div>
                  <span>ADDRESS &amp; REGION</span>
                  <strong>
                    Business Centre, Sharjah Publishing City Free Zone, Sharjah, United Arab
                    Emirates
                  </strong>
                </div>
              </div>

              <div className="contact-id-card-row">
                <Mail aria-hidden="true" />
                <div>
                  <span>DIRECT EMAIL</span>
                  <a href="mailto:info@craniomed.me">info@craniomed.me</a>
                </div>
              </div>

              <div className="contact-id-card-row">
                <Phone aria-hidden="true" />
                <div>
                  <span>PHONE / COORDINATION DESK</span>
                  <a href="tel:+97141234567">+971 4 123 4567</a>
                  <a href="tel:+971543850963">+971 54 385 0963</a>
                </div>
              </div>

              <div className="contact-id-card-row">
                <Clock3 aria-hidden="true" />
                <div>
                  <span>TURNAROUND STANDARD</span>
                  <strong>Scheduling in 48 hours · Reports in 5 business days</strong>
                </div>
              </div>
            </div>

            <div className="craniomed-badge-foot">
              <span>TAP OR DRAG TO FLIP · CLICK EMAIL / PHONE</span>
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
                <strong>
                  American Board Certified EEG / EMG / Polysomnography Technologist &amp;
                  Board-Certified Neurologists
                </strong>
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
  );
}
