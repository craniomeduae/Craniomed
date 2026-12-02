import {
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  RequestRejectedError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

import {
  additionalServices,
  assistantInstructions,
  services,
} from "@/lib/craniomed-content";
import type { AssistantChatMessage } from "@/lib/craniomed-assistant-validation";

type ServiceId = (typeof services)[number]["id"];
type ContextTopic =
  | ServiceId
  | "academy"
  | "rental"
  | "security"
  | "trust"
  | "experience"
  | "about"
  | "website"
  | "";

function detectTopicIds(text: string): ServiceId[] {
  const q = text.toLowerCase();
  const matched: ServiceId[] = [];
  if (/\bambul\w*\b/.test(q)) matched.push("ambulatory-eeg");
  if (/\bhome\b/.test(q)) matched.push("home-eeg");
  if (/\bicu\b|critical\s*care/.test(q)) matched.push("icu-eeg");
  if (/\bionm\b|intra\s*op\w*|neuromonitor\w*|neurophys\w*\s*monitor\w*|\bsurg\w*\b/.test(q)) {
    matched.push("ionm");
  }
  if (/\bqsart\b|\bqeeg\b|sudomotor|brain\s*map\w*|autonomic|quantitativ\w*/.test(q)) {
    matched.push("qsart");
  }
  if (/\btcp\b|\btcd\b|dopl?\w*er|trans\s*cranial|hemodynamic|blood\s*flow/.test(q)) {
    matched.push("tcp");
  }
  if (/\bncs\b|\bemg\b|nerve\s*cond\w*|electrodiag\w*|neuropath\w*/.test(q)) {
    matched.push("ncs");
  }
  if (/\bpoly\w*somno\w*|\bpsg\b|\bsleep\w*\b|level\s*[234]|apnea|snor\w*/.test(q)) {
    matched.push("polysomnography");
  }
  return matched;
}

function getPriorContextTopic(messages: AssistantChatMessage[]): ContextTopic {
  const prior = messages.slice(0, -1).reverse();
  for (const msg of prior) {
    const ids = detectTopicIds(msg.content);
    if (ids.length > 0) return ids[0] ?? "";
    if (/\b(acad\w*|train\w*|workshop\w*|seminar\w*|vep|bera)\b/i.test(msg.content)) {
      return "academy";
    }
    if (/\b(rent\w*|equ?ip\w*|lease)\b/i.test(msg.content)) {
      return "rental";
    }
    if (/\b(hipaa|secur\w*|encrypt\w*|privac\w*)\b/i.test(msg.content)) {
      return "security";
    }
    if (/\b(trust\w*|abret|standard\w*)\b/i.test(msg.content)) {
      return "trust";
    }
    if (/\b(exper\w*|20\+?)\b/i.test(msg.content)) {
      return "experience";
    }
  }
  return "";
}

function buildGroundedReply(messages: AssistantChatMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const q = lastUser.trim().toLowerCase();
  const priorTopic = getPriorContextTopic(messages);

  // 1. Short greeting
  if (
    /^(hi|hello|hey|good\s*(morning|afternoon|evening)|salam|greetings|assalam|hola|how are you)[!.,?\s]*$/i.test(
      q,
    )
  ) {
    return (
      "Hello! I’m CRANIOMED’s website information assistant. I can answer questions across everything on our site — " +
      "our **8 neurodiagnostic services**, **patient preparation & modality comparisons**, **team experience & ABRET credentials**, " +
      "**HIPAA data security**, **48h scheduling & 5-day reporting**, **Equipment Rental**, **Craniomed Academy**, and **how to contact us**. What would you like to explore?"
    );
  }

  // 2. Polite thank-you / acknowledgment
  if (/^(thanks|thank\s*you|thx|ok|okay|great|got it|cool|helpful|nice)[!.,?\s]*$/i.test(q)) {
    return (
      "You’re very welcome! Ask me anytime about any CRANIOMED test, preparation tips, data security, Craniomed Academy, " +
      "or reach our coordination desk directly at **jishnubsv@gmail.com** or **+971 4 123 4567**."
    );
  }

  // 3. Limitations / Weaknesses / Scope Boundaries (checked BEFORE team/experience so "team weakness" gets an honest, specific answer)
  if (
    /\b(weak\w*|flaw\w*|shortcom\w*|disadvant\w*|drawback\w*|limit\w*|gap\w*|what\s+don'?t\s+you|what\s+can'?t\s+you|cannot\s+do|not\s+offer|cons\b)\b/.test(
      q,
    )
  ) {
    return (
      "Here is a transparent look at CRANIOMED’s **scope and practical limitations** based on what we provide:\n\n" +
      "• **Diagnostic & Educational Focus Only**: CRANIOMED specializes in neurodiagnostic testing, monitoring, hospital equipment rental, and clinical education. We are not an emergency room, do not prescribe medications, and do not provide direct medical treatment — your physician uses our neurologist-signed report to guide treatment.\n" +
      "• **Standard Turnaround Windows**: Elective/referred studies are scheduled within **48 hours** and formal physician reports take **5 business days** (rather than walk-in instant reporting).\n" +
      "• **No Public Fixed Pricing or Clinician Roster Online**: Exact study fees, insurance coverage arrangements, and upcoming **Craniomed Academy** cohort dates vary by case and are provided directly via **jishnubsv@gmail.com** or **+971 4 123 4567** rather than posted as static tables.\n" +
      "• **Online Privacy Guardrail**: For patient confidentiality, neither this chat assistant nor our online enquiry forms collect private medical records or personal health information (PHI)."
    );
  }

  // 4. Personal Medical Symptom / Diagnosis Guardrail (requires personal/treatment context so clinical test questions like "does ICU EEG detect seizures?" pass through)
  if (
    /\b(diagnos\w*|prescri\w*|wrong with me|cure|medic\w*|should i take|do i have|i have|i feel|my symptoms)\b/.test(
      q,
    ) ||
    (/\b(symptom\w*|dizzy|seizure\w*|headache\w*|numbness|tingling|pain)\b/.test(q) &&
      detectTopicIds(q).length === 0 &&
      !/\b(hurt|prep\w*|what is|how does|explain)\b/.test(q))
  ) {
    return (
      "I can explain any of CRANIOMED’s neurodiagnostic tests and website information, but I cannot diagnose symptoms, interpret personal medical cases, or recommend treatment.\n\n" +
      "Personal health symptoms should be evaluated by a physician or emergency services if urgent. If your doctor has ordered a study (such as EEG, NCS, or Polysomnography), CRANIOMED schedules studies across the UAE within **48 hours**, with board-certified neurologist reports delivered in **5 business days**."
    );
  }

  // 5. Security, HIPAA Compliance & Data Privacy (Dedicated Panel 04 answer)
  if (
    /\b(secur\w*|hipaa|privac\w*|confident\w*|encrypt\w*|telemetr\w*|protect\w*|data\s*safe\w*|patient\s*data|phi)\b/.test(
      q,
    )
  ) {
    return (
      "**Security & Patient Confidentiality at CRANIOMED**:\n\n" +
      "• **HIPAA Compliant**: All clinical workflows follow strict HIPAA compliance and hospital-grade privacy protocols.\n" +
      "• **Encrypted Neuro Telemetry**: Recorded brain, nerve, and surgical neurophysiological signals are transmitted securely from the home, ICU, or operating room to our clinical servers.\n" +
      "• **Secure Physician Remote Access**: Only authorized board-certified neurologists access encrypted studies for clinical interpretation.\n" +
      "• **Website & Chat Privacy**: Our online General Enquiry form, Academy form, and this chat assistant intentionally advise visitors **not** to enter private medical records online."
    );
  }

  // 6. Trust, Clinical Standards & Quality Assurance (Dedicated Panel 02 + Panel 05 answer)
  if (
    /\b(trust\w*|reliab\w*|credib\w*|accredit\w*|standard\w*|accura\w*|verif\w*|qualit\w*|why\s+choose|why\s+craniomed)\b/.test(
      q,
    )
  ) {
    return (
      "**Why Hospitals, Surgeons & Patients Trust CRANIOMED**:\n\n" +
      "• **ABRET-Certified Technologists**: On-site specialists trained in precision 10–20 electrode placement, impedance verification, and artifact rejection so signal quality matches hospital labs.\n" +
      "• **Board-Certified Neurologists**: Independent formal interpretation and oversight meeting strict hospital diagnostic criteria.\n" +
      "• **Proven Track Record**: Over **20+ years** of combined clinical and technical expertise across the home, hospital ICU, and operating room.\n" +
      "• **Verified SLAs & Protection**: Predictable **48-hour** scheduling, **5-business-day** reporting, and end-to-end **HIPAA-compliant** data handling across the UAE & Middle East."
    );
  }

  // 7. Team Experience & Credentials (Dedicated Panel 01 Experience + Panel 02 Team answer)
  if (
    /\b(exper\w*|20\s*\+?|\byears?\b|team|staff|technolog\w*|neurolog\w*|physician\w*|doctor\w*|abret|credent\w*|qualif\w*)\b/.test(
      q,
    ) &&
    !/\b(hospital|clinic|partner)\b/.test(q)
  ) {
    return (
      "**CRANIOMED’s Clinical Team & Experience**:\n\n" +
      "• **20+ Years Combined Experience**: Our leadership and clinical staff bring two decades of hands-on expertise in clinical neurophysiology, ambulatory/ICU EEG monitoring, electrodiagnostics (NCS), sleep diagnostics, and intraoperative neuromonitoring (IONM).\n" +
      "• **On-Site Specialists**: **ABRET-certified technologists** travel directly to patient homes, hospital ICUs, and surgical theatres across the UAE.\n" +
      "• **Remote Physician Oversight**: **Board-certified neurologists** review recordings remotely and author diagnostic reports within **5 business days**.\n" +
      "• **Educators at Craniomed Academy**: Our experienced practitioners also lead seminars, live demonstrations, and technician training via `/academy`."
    );
  }

  // 8. Website Structure, Navigation, Enquiry Forms, Map & Disclaimer
  if (
    /\b(websit\w*|page\w*|\bsite\b|navigat\w*|menu|header|footer|portal|form\w*|google\s*sheet\w*|map|disclaim\w*|legal|sections?)\b/.test(
      q,
    )
  ) {
    return (
      "Here is a quick guide to everything available on the **CRANIOMED website**:\n\n" +
      "• **Navigation**: **Home** (`/`), **Services** (`/#services` — 8 core neurodiagnostic modalities), **Equipment Rental** (`/#additional-services` — clinical dossier for rental & training), **Craniomed Academy** (`/academy`), **About Us** (`/#about` — 5-panel *Who We Are* story), and **Contact** (`/#contact`).\n" +
      "• **Two Enquiry Forms**: The **General Enquiry Form** (`/#contact`, with Name, Email, Message + UAE coverage map) and the **Academy Training Enquiry Form** (`/academy#academy-enquiry`, with Name, Phone, Email, Area of interest, Message).\n" +
      "• **Neurophysiology in Context**: Explains how studies follow three pillars — **01 Record**, **02 Monitor**, **03 Evaluate**.\n" +
      "• **Medical Notice**: All information on the site is general in nature and is not a substitute for professional medical advice, diagnosis, or treatment."
    );
  }

  // 9. Who We Are / About CRANIOMED / Approach (Record · Monitor · Evaluate)
  if (
    /\b(who\s+are\s+you|who\s+we\s+are|about\s*(craniomed|you|company)?|what\s+is\s+craniomed|mission|vision|approach|record\b.*monitor|philosoph\w*|wherever\s+care\s+happens)\b/.test(
      q,
    )
  ) {
    return (
      "**About CRANIOMED — Hospital-grade neurodiagnostics. Wherever care happens.**\n\n" +
      "CRANIOMED bridges hospital neurology standards and flexible care delivery across the **United Arab Emirates & Middle East** (Dubai, Abu Dhabi, and the Northern Emirates) — bringing studies to the **home, ICU, and operating room**.\n\n" +
      "**Our Clinical Approach (Neurophysiology in Context)**:\n" +
      "• **01 Record**: Capture relevant physiological brain, nerve, or sleep signals over time.\n" +
      "• **02 Monitor**: Observe targeted neural pathways continuously during ICU stays or surgery.\n" +
      "• **03 Evaluate**: Deliver encrypted studies to board-certified neurologists for qualified clinical interpretation."
    );
  }

  // 10. Modality comparison / "difference between" questions
  if (/\b(differen\w*|compar\w*|\bvs\b|versus|between|which\s+(one|eeg|test|study|sleep))\b/.test(q)) {
    if (/\bsleep|polysomnography|level\s*[234]\b/.test(q) || priorTopic === "polysomnography") {
      return (
        "**Polysomnography (Sleep Study Level 2–4)** adapts to the clinical question:\n\n" +
        "• **Level 2 (Full Unattended Polysomnography)**: Comprehensive multi-channel study (EEG brainwaves, eye movements, chin/leg EMG, ECG, airflow, respiratory effort, and blood oxygen) conducted comfortably at home or in a clinical suite.\n" +
        "• **Level 3 (Home Sleep Apnea Testing)**: Focused cardiopulmonary channels (airflow, breathing effort, oxygen saturation, heart rate) primarily evaluating obstructive sleep apnea.\n" +
        "• **Level 4 (Continuous Oximetry / Limited Screening)**: Basic 1–2 channel overnight screening such as pulse oximetry and airflow.\n\n" +
        "Your physician determines which level fits the clinical evaluation."
      );
    }
    if (/\b(ncs|emg|nerve)\b/.test(q) || priorTopic === "ncs") {
      return (
        "**NCS vs. EMG (Electrodiagnostic Testing)**:\n\n" +
        "• **Nerve Conduction Studies (NCS)** use surface electrodes and mild, brief electrical impulses to measure how fast and strongly signals travel along peripheral nerves.\n" +
        "• **Electromyography (EMG)** evaluates electrical activity produced by skeletal muscles to assess nerve-to-muscle communication.\n\n" +
        "Together, they help clinicians evaluate neuropathies, nerve entrapments, and neuromuscular disorders."
      );
    }
    if (/\b(eeg|ambulatory|home|icu|qeeg)\b/.test(q)) {
      return (
        "Here is how CRANIOMED’s **EEG & Brain-Mapping modalities** differ:\n\n" +
        "• **Home EEG**: Comfortable, scheduled EEG monitoring at home with on-site ABRET-certified technologist setup.\n" +
        "• **Ambulatory EEG**: Extended multi-hour or multi-day recording while the patient goes about normal daily routines.\n" +
        "• **ICU EEG**: Continuous bedside monitoring in hospital critical care units to detect non-convulsive seizures and monitor acute brain status.\n" +
        "• **QSART / QEEG**: Quantitative EEG brain mapping and sudomotor autonomic reflex testing for specialized neurological & autonomic assessment."
      );
    }
  }

  // 11. Preparation, comfort, pain, safety, or duration questions (uses current or prior topic!)
  if (
    /\b(pain\w*|hurt\w*|uncomfort\w*|safe\w*|invasive|prep\w*|ready|wash|hair|eat|fast|how\s*long|duration|time\s*take|lasts?|what\s*happens)\b/.test(
      q,
    )
  ) {
    const activeIds = detectTopicIds(q);
    const topic = activeIds[0] ?? priorTopic;

    if (topic === "ncs") {
      return (
        "**What to expect for Nerve Conduction Studies (NCS)**:\n\n" +
        "• **Comfort**: Non-surgical using surface electrodes and brief, mild electrical pulses that feel like a quick static tap—well tolerated by most patients.\n" +
        "• **Preparation**: Avoid applying lotions, creams, or oils on your arms or legs before the test, and wear comfortable clothing that allows access to the limbs.\n" +
        "• **Oversight & Report**: Performed by credentialed technologists with board-certified neurologist interpretation delivered within **5 business days**."
      );
    }
    if (topic === "polysomnography") {
      return (
        "**What to expect for Polysomnography (Sleep Study Level 2–4)**:\n\n" +
        "• **Comfort**: Completely non-invasive surface sensors (lightweight scalp leads, nasal airflow sensor, respiratory belts, and fingertip pulse oximeter) designed to let you sleep comfortably.\n" +
        "• **Preparation**: Follow your normal evening routine as advised by your doctor, avoid caffeine late in the day, and keep hair clean and free of heavy oils or sprays.\n" +
        "• **Turnaround**: Scheduled within **48 hours** across the UAE, with formal physician reporting in **5 business days**."
      );
    }
    if (topic === "tcp") {
      return (
        "**What to expect for Transcranial Doppler (TCP)**:\n\n" +
        "• **Comfort & Safety**: 100% non-invasive, radiation-free ultrasound using a gentle handheld acoustic probe over the temples or neck—completely painless.\n" +
        "• **Purpose**: Assesses cerebral blood flow velocities and intracranial hemodynamics in real time."
      );
    }
    return (
      "**General Preparation & Patient Comfort at CRANIOMED**:\n\n" +
      "• **Non-Invasive Monitoring**: EEG, Home/Ambulatory EEG, Transcranial Doppler (TCP), and Sleep Studies use gentle surface sensors and are painless.\n" +
      "• **Before an EEG Study**: Arrive with clean, dry hair free of gels, oils, or hairspray so electrodes achieve clear signal impedance; continue prescribed medications unless your physician advises otherwise.\n" +
      "• **Hospital-Grade Standards**: ABRET-certified technologists handle setup in the home, ICU, or OR, and clinical reports are delivered in **5 business days**."
    );
  }

  // 12. VEP & BERA (evoked potentials / Academy topics)
  if (/\b(vep|bera|evoked\s*potential)\b/.test(q)) {
    return (
      "**VEP & BERA** are specialized evoked potential modalities covered in **Craniomed Academy’s Neurophysiology Technician Training**:\n\n" +
      "• **VEP (Visual Evoked Potentials)**: Measures electrical brain responses along the visual pathways from the eye to the visual cortex.\n" +
      "• **BERA (Brainstem Evoked Response Audiometry)**: Records auditory pathway signals from the ear through the brainstem.\n\n" +
      "Through **Craniomed Academy** (`/academy`), we offer practical technician training across **EEG, ICU EEG, NCS, VEP, BERA, and IONM**."
    );
  }

  // 13. Equipment Rental vs Craniomed Academy / Academic Services
  if (
    /\b(acad\w*|acadam\w*|train\w*|workshop\w*|seminar\w*|educat\w*|student\w*|rent\w*|equ?ip\w*|lease|course\w*|learn\w*|teach\w*|curricul\w*)\b/.test(
      q,
    )
  ) {
    const wantsRental = /\b(rent\w*|equ?ip\w*|lease|machine\w*|device\w*)\b/.test(q);
    const wantsTraining =
      /\b(acad\w*|acadam\w*|train\w*|workshop\w*|seminar\w*|educat\w*|student\w*|course\w*|learn\w*|teach\w*|curricul\w*)\b/.test(
        q,
      );

    if (wantsRental && !wantsTraining) {
      const rental = additionalServices.find((s) => s.id === "medical-equipment-rental");
      return (
        `**${rental?.name} (${rental?.fullName})**: ${rental?.description}\n\n` +
        "Available under **Additional Services** (`/#additional-services`), CRANIOMED supports hospitals and clinics across the UAE & Middle East with hospital-grade neurodiagnostic systems. " +
        "Reach us via the **General Enquiry Form** (`/#contact`), **+971 4 123 4567**, or **jishnubsv@gmail.com** to check availability and arrangements."
      );
    }

    return (
      "**Craniomed Academy (`/academy`) — Where Brain Science Education Begins**:\n\n" +
      "Our educational arm advances practical neurophysiology competence across the UAE & Middle East, backed by **20+ years** of combined clinical experience:\n\n" +
      "• **Core Training Areas**: (1) **EEG Monitoring** (10–20 placement, impedance verification, ambulatory/home/ICU EEG), (2) **EMG & Nerve Conduction Studies** (sensor positioning & stimulation accuracy), and (3) **VEP, BERA & IONM** (evoked potentials & OR monitoring).\n" +
      "• **Teaching Format**: **Theoretical Learning & Seminars** (ABRET-aligned protocols), **Practical Demonstrations** (live equipment & waveform reviews), and **Hands-On Clinical Training**.\n" +
      "• **Additional Hospital Support**: We also offer **Medical Equipment Rental** for EEG, IONM, and clinical neurodiagnostics (`/#additional-services`).\n\n" +
      "Submit a training enquiry at `/academy#academy-enquiry` (selecting your area of interest) or email **jishnubsv@gmail.com**."
    );
  }

  // 14. Hospital / Clinic Partnerships / Physician Referrals
  if (/\b(hospital\w*|clinic\w*|partner\w*|refer\w*|outsource|b2b|contract|department|surgeons?)\b/.test(q)) {
    return (
      "**Partnering with CRANIOMED for Hospitals, Clinics & Surgeons**:\n\n" +
      "• **Turnkey Clinical Coverage**: On-site ABRET-certified technologists for ICU EEG, Intraoperative Neuromonitoring (IONM), Transcranial Doppler (TCP), NCS, and inpatient/outpatient studies.\n" +
      "• **Remote Physician Oversight**: HIPAA-compliant encrypted data transmission to board-certified neurologists (reports in **5 business days**).\n" +
      "• **Medical Equipment Rental & Staff Training**: EEG, IONM, and neurodiagnostic equipment rental plus practical staff workshops via **Craniomed Academy**.\n\n" +
      "To discuss hospital or clinic coverage across the UAE & Middle East, email **jishnubsv@gmail.com** or call **+971 4 123 4567**."
    );
  }

  // 15. Specific core clinical service matches
  const matchedIds = detectTopicIds(q);
  const matchedCore = services.filter((s) => matchedIds.includes(s.id));
  if (matchedCore.length > 0 && !/\b(all|list|what services|every service)\b/.test(q)) {
    const details = matchedCore
      .map((s) => `• **${s.name}** (${s.fullName}): ${s.description}`)
      .join("\n");
    const extraMonitoringNote =
      /\bneurophys\w*\s*monitor\w*\b/.test(q) && !/\bintra/i.test(q)
        ? "\n\n*(Note: CRANIOMED also provides continuous **ICU EEG** monitoring in critical care and **Home / Ambulatory EEG** brain monitoring outside the hospital.)*"
        : "";
    return (
      `${details}${extraMonitoringNote}\n\n` +
      "Delivered across the UAE & Middle East by ABRET-certified technologists with remote board-certified neurologist oversight, **48-hour** scheduling, and **5-business-day** reporting. Ask me about preparation, comparisons, or contact **jishnubsv@gmail.com**."
    );
  }

  // 16. Broad EEG overview
  if (/\beeg\b/.test(q) && !/\b(all|list|what services)\b/.test(q)) {
    return (
      "CRANIOMED offers four specialized EEG & brain-mapping modalities:\n\n" +
      "• **Ambulatory EEG**: Extended studies while patients continue daily activities.\n" +
      "• **Home EEG**: Comfortable home-based monitoring with on-site technologist setup.\n" +
      "• **ICU EEG**: Continuous critical-care hospital monitoring.\n" +
      "• **QSART / QEEG**: Quantitative EEG brain mapping and autonomic assessment.\n\n" +
      "Scheduling takes place within **48 hours** and board-certified neurologist reports are delivered in **5 business days**. Want to compare them or ask about preparation?"
    );
  }

  // 17. Pricing / Cost / Insurance
  if (/\b(pric\w*|cost\w*|fee\w*|rate\w*|how much|quot\w*|charg\w*|insur\w*|pay\w*)\b/.test(q)) {
    return (
      "Study pricing and insurance arrangements vary based on the specific modality (e.g., Home EEG vs. IONM vs. Sleep Study Level 2–4), location (home, ICU, or OR), and clinical scope.\n\n" +
      "For an exact quote or hospital coordination details, submit a general enquiry on this page (`/#contact`), call **+971 4 123 4567**, or email **jishnubsv@gmail.com**."
    );
  }

  // 18. Booking / Scheduling / How it works / Turnaround
  if (
    /\b(book\w*|sched\w*|appoint\w*|turnaround|how fast|when|days|hours|48|report\w*|process\w*|how does it work|how it works|step\w*)\b/.test(
      q,
    )
  ) {
    return (
      "Here is how CRANIOMED arranges and completes a study:\n\n" +
      "1. **Scheduling (Within 48 Hours)**: Reach out via the Enquiry Form, **+971 4 123 4567**, or **jishnubsv@gmail.com**.\n" +
      "2. **On-Site Clinical Setup**: An ABRET-certified technologist arrives at the home, ICU, or operating room with hospital-grade equipment.\n" +
      "3. **Physician Review & Report (5 Business Days)**: Encrypted, HIPAA-compliant data is reviewed by board-certified neurologists with formal reports delivered within **5 business days**."
    );
  }

  // 19. Location / Contact / UAE Coverage
  if (
    /\b(where|locat\w*|address|uae|dubai|abu dhabi|sharjah|emirat\w*|middle east|contact|email|phone|call|reach)\b/.test(
      q,
    )
  ) {
    return (
      "CRANIOMED serves patients, physicians, and hospitals across the **United Arab Emirates & Middle East** (Dubai, Abu Dhabi, and the Northern Emirates) — in the home, the ICU, and the operating room.\n\n" +
      "• **Direct Email**: jishnubsv@gmail.com\n" +
      "• **Phone / Coordination Desk**: +971 4 123 4567\n" +
      "• **Online Enquiry Forms**: General Enquiries (`/#contact`) or Training Enquiries at **Craniomed Academy** (`/academy#academy-enquiry`)."
    );
  }

  // 20. Explicit request for full service list
  if (/\b(service\w*|offer\w*|provid\w*|do you do|list|what all|everything)\b/.test(q)) {
    const allServices = services.map((s) => `• **${s.name}** — ${s.fullName}`).join("\n");
    return (
      "CRANIOMED provides eight confirmed hospital-grade neurodiagnostic services across the UAE & Middle East:\n\n" +
      `${allServices}\n\n` +
      "Plus **Medical Equipment Rental**, **Educational Training**, and **Neurophysiology Technician Training** through **Craniomed Academy** (`/academy`). Ask me to explain or compare any specific service!"
    );
  }

  // 21. Multi-turn short continuation using prior topic
  if (priorTopic && /^(yes|more|tell me more|details|explain|go on|elaborate)[!.,?\s]*$/i.test(q)) {
    const priorService = services.find((s) => s.id === priorTopic);
    if (priorService) {
      return (
        `More about **${priorService.name}** (${priorService.fullName}): ${priorService.description}\n\n` +
        "Our ABRET-certified technologists conduct setup within **48 hours** and board-certified neurologist reports are finalized in **5 business days**. Would you like to know about patient preparation or how to schedule?"
      );
    }
    if (priorTopic === "academy") {
      return (
        "At **Craniomed Academy** (`/academy`), learners progress through **Theoretical Learning & Seminars**, **Practical Demonstrations**, and **Hands-On Clinical Training** across **EEG Monitoring**, **EMG/NCS**, and **VEP, BERA & IONM**. You can submit a training enquiry directly at `/academy#academy-enquiry`."
      );
    }
    if (priorTopic === "rental") {
      return (
        "Our **Medical Equipment Rental** (`/#additional-services`) supplies EEG, IONM, and neurodiagnostic equipment to hospitals and clinics across the UAE & Middle East. Email **jishnubsv@gmail.com** or call **+971 4 123 4567** for availability."
      );
    }
  }

  return (
    `I can answer questions about everything across the CRANIOMED website — including our **8 neurodiagnostic tests**, **patient preparation & modality comparisons**, **team experience & ABRET credentials**, **HIPAA data security**, **honest scope & limitations**, **Craniomed Academy** (\`/academy\`), **Equipment Rental**, and **UAE scheduling/contact** — though I don’t have specific details on "${lastUser.slice(0, 75).trim()}" outside those areas.\n\n` +
    "Try asking *“What security do you provide?”*, *“Compare Home EEG vs. Ambulatory EEG”*, *“Tell me about Craniomed Academy”*, or reach our team at **jishnubsv@gmail.com** / **+971 4 123 4567**."
  );
}

function streamTextAsSseResponse(text: string): Response {
  const encoder = new TextEncoder();
  const words = text.split(/(?<=\s)/);

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of words) {
        const frame = `data: ${JSON.stringify({ type: "response.output_text.delta", delta: chunk })}\n\n`;
        controller.enqueue(encoder.encode(frame));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
    },
  });
}

async function streamOpenAiDirect(
  apiKey: string,
  messages: AssistantChatMessage[],
  signal: AbortSignal,
): Promise<Response> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      stream: true,
      max_tokens: 700,
      messages: [
        { role: "system", content: assistantInstructions },
        ...messages.map(({ role, content }) => ({ role, content })),
      ],
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`OpenAI API status ${res.status}`);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data) as {
                choices?: Array<{ delta?: { content?: string } }>;
              };
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ type: "response.output_text.delta", delta })}\n\n`,
                  ),
                );
              }
            } catch {
              continue;
            }
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
    },
  });
}

async function streamGeminiDirect(
  apiKey: string,
  messages: AssistantChatMessage[],
  signal: AbortSignal,
): Promise<Response> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: assistantInstructions }] },
      contents: messages.map(({ role, content }) => ({
        role: role === "assistant" ? "model" : "user",
        parts: [{ text: content }],
      })),
      generationConfig: { maxOutputTokens: 700 },
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Gemini API status ${res.status}`);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data) as {
                candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
              };
              const delta = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
              if (delta) {
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ type: "response.output_text.delta", delta })}\n\n`,
                  ),
                );
              }
            } catch {
              continue;
            }
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
    },
  });
}

export async function streamCraniomedAssistant(
  messages: AssistantChatMessage[],
  signal: AbortSignal,
): Promise<Response> {
  const lovableKey = process.env["LOVABLE_API_KEY"]?.trim();
  if (lovableKey) {
    try {
      const stream = await streamResponse(
        {
          model: "openai/gpt-6-astra",
          input: [
            { role: "developer", content: assistantInstructions },
            ...messages.map(({ role, content }) => ({ role, content })),
          ],
          max_output_tokens: 700,
        },
        { signal },
      );

      return stream.toResponse({
        headers: { "cache-control": "no-store, no-transform" },
      });
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn("CRANIOMED gateway unavailable, trying direct LLM or grounded responder.");
    }
  }

  const openAiKey = process.env["OPENAI_API_KEY"]?.trim();
  if (openAiKey) {
    try {
      return await streamOpenAiDirect(openAiKey, messages, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn("OpenAI direct call failed, falling back to grounded responder.");
    }
  }

  const geminiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (geminiKey) {
    try {
      return await streamGeminiDirect(geminiKey, messages, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn("Gemini direct call failed, falling back to grounded responder.");
    }
  }

  return streamTextAsSseResponse(buildGroundedReply(messages));
}

export function assistantGatewayError(error: unknown): Response {
  if (!(error instanceof GatewayError)) {
    console.error("CRANIOMED assistant request failed.");
    return Response.json({ error: "The assistant is temporarily unavailable." }, { status: 503 });
  }

  console.error("CRANIOMED assistant gateway failure", {
    attemptCount: error.attemptCount,
    code: error.code,
    httpStatus: error.httpStatus,
    ids: error.ids,
    outcome: error.outcome,
    recovery: error.recovery,
    remote: error.remote,
  });

  if (error instanceof PaymentRequiredError) {
    return Response.json({ error: "The assistant is temporarily unavailable." }, { status: 402 });
  }

  if (error instanceof RateLimitError) {
    return Response.json(
      { error: "Please wait a moment before sending another message." },
      { status: 429 },
    );
  }

  if (error instanceof PermissionDeniedError) {
    return Response.json(
      { error: "The assistant is not available for this request." },
      { status: 403 },
    );
  }

  if (error instanceof RequestRejectedError) {
    return Response.json(
      { error: "The assistant could not process that message." },
      { status: 400 },
    );
  }

  return Response.json({ error: "The assistant is temporarily unavailable." }, { status: 503 });
}
