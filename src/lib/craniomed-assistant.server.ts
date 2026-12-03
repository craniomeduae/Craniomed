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
  | "additional"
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
  if (/\btcd\b|\btcp\b|dopl?\w*er|trans\s*cranial|hemodynamic|blood\s*flow/.test(q)) {
    matched.push("tcd");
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
    if (/\badditional\s*service\w*\b/i.test(msg.content)) {
      return "additional";
    }
    if (/\b(acad\w*|train\w*|workshop\w*|seminar\w*|vep|bera)\b/i.test(msg.content)) {
      return "academy";
    }
    if (/\b(rent\w*|equ?ip\w*|lease)\b/i.test(msg.content)) {
      return "rental";
    }
    if (/\b(hipaa|secur\w*|encrypt\w*|privac\w*)\b/i.test(msg.content)) {
      return "security";
    }
    if (/\b(trust\w*|abret|american\s+board|standard\w*)\b/i.test(msg.content)) {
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

  // 1. Greeting
  if (
    /^(hi|hello|hey|good\s*(morning|afternoon|evening)|salam|greetings|assalam|hola|how are you)[!.,?\s]*$/i.test(
      q,
    )
  ) {
    return (
      "Hello! I’m CRANIOMED’s assistant. I can help with clear, straightforward answers about our neurodiagnostic services, " +
      "patient preparation, team credentials, data security, **Craniomed Academy**, equipment rental, and booking across the UAE. How may I assist you?"
    );
  }

  // 2. Polite acknowledgment
  if (/^(thanks|thank\s*you|thx|ok|okay|great|got it|cool|helpful|nice)[!.,?\s]*$/i.test(q)) {
    return (
      "You’re very welcome. Please feel free to ask any other questions, or contact our coordination desk anytime at **info@craniomed.me** or **+971 4 123 4567 / +971 54 385 0963**."
    );
  }

  // 3. Scope, Limitations & Weaknesses
  if (
    /\b(weak\w*|flaw\w*|shortcom\w*|disadvant\w*|drawback\w*|limit\w*|gap\w*|what\s+don'?t\s+you|what\s+can'?t\s+you|cannot\s+do|not\s+offer|cons\b)\b/.test(
      q,
    )
  ) {
    return (
      "To be transparent, here are CRANIOMED’s practical scope and boundaries:\n\n" +
      "• **Diagnostics, Not Emergency Treatment**: We focus on neurodiagnostic testing, monitoring, equipment rental, and education—we do not diagnose patients directly, prescribe medication, or provide urgent emergency room care.\n" +
      "• **Scheduled Turnaround**: Studies are arranged within **48 hours**, with board-certified neurologist reports delivered in **5 business days**.\n" +
      "• **Custom Pricing & Cohorts**: Specific fees, insurance details, and Academy schedules are shared upon direct enquiry rather than listed as fixed rates online.\n" +
      "• **Strict Privacy**: Our chat and online forms do not collect private medical records."
    );
  }

  // 4. Personal Symptom / Medical Advice Guardrail
  if (
    /\b(diagnos\w*|prescri\w*|wrong with me|cure|medic\w*|should i take|do i have|i have|i feel|my symptoms)\b/.test(
      q,
    ) ||
    (/\b(symptom\w*|dizzy|seizure\w*|headache\w*|numbness|tingling|pain)\b/.test(q) &&
      detectTopicIds(q).length === 0 &&
      !/\b(hurt|prep\w*|what is|how does|explain)\b/.test(q))
  ) {
    return (
      "I can explain our diagnostic services in general terms, but I cannot evaluate personal symptoms or provide a diagnosis. Please consult a physician (or urgent care for immediate concerns).\n\n" +
      "If your doctor has ordered a study such as an EEG, NCS, or sleep study, CRANIOMED can schedule testing across the UAE within **48 hours**."
    );
  }

  // 5. Security, HIPAA & Confidentiality
  if (
    /\b(secur\w*|hipaa|privac\w*|confident\w*|encrypt\w*|telemetr\w*|protect\w*|data\s*safe\w*|patient\s*data|phi)\b/.test(
      q,
    )
  ) {
    return (
      "CRANIOMED safeguards patient information with hospital-grade security:\n\n" +
      "• **HIPAA Compliant**: All clinical workflows adhere to strict patient privacy protocols.\n" +
      "• **Encrypted Neuro Telemetry**: Recorded data is encrypted during transmission from the home, ICU, or operating room.\n" +
      "• **Restricted Access**: Only authorized board-certified neurologists review studies remotely, and our website forms intentionally exclude private medical files."
    );
  }

  // 6. Trust, Quality Standards & Accreditation
  if (
    /\b(trust\w*|reliab\w*|credib\w*|accredit\w*|standard\w*|accura\w*|verif\w*|qualit\w*|why\s+choose|why\s+craniomed)\b/.test(
      q,
    )
  ) {
    return (
      "Clinicians and families trust CRANIOMED for consistent hospital standards:\n\n" +
      "• **American Board Certified EEG / EMG / Polysomnography Technologist**: On-site specialists perform precise electrode placement, impedance verification, and artifact control.\n" +
      "• **Board-Certified Neurologists**: Every study receives formal clinical interpretation meeting hospital diagnostic criteria.\n" +
      "• **Proven Experience & SLAs**: Over **20+ years** of combined expertise, **48-hour** scheduling, **5-business-day** reporting, and HIPAA-compliant security."
    );
  }

  // 7. Team Experience & Credentials
  if (
    /\b(exper\w*|20\s*\+?|\byears?\b|team|staff|technolog\w*|neurolog\w*|physician\w*|doctor\w*|abret|american\s+board|credent\w*|qualif\w*)\b/.test(
      q,
    ) &&
    !/\b(hospital|clinic|partner)\b/.test(q)
  ) {
    return (
      "Our clinical team combines **20+ years** of neurodiagnostic and technical expertise:\n\n" +
      "• **On-Site Specialists**: **American Board Certified EEG / EMG / Polysomnography Technologists** conduct studies in the home, hospital ICU, and operating room.\n" +
      "• **Remote Physician Oversight**: **Board-certified neurologists** evaluate recordings and deliver formal reports within **5 business days**.\n" +
      "• **Clinical Educators**: Senior team members also lead workshops and technician training through Craniomed Academy."
    );
  }

  // 8. Website Structure, Forms & Disclaimer
  if (
    /\b(websit\w*|page\w*|\bsite\b|navigat\w*|menu|header|footer|portal|form\w*|google\s*sheet\w*|map|disclaim\w*|legal|sections?)\b/.test(
      q,
    )
  ) {
    return (
      "Here is a brief overview of what you will find on our website:\n\n" +
      "• **Main Sections**: **Services** (8 diagnostic modalities), **Equipment Rental** (additional services & training dossier), **About Us** (credentials, turnaround, security, and standards), and **Contact** (with our UAE coverage map).\n" +
      "• **Craniomed Academy**: A dedicated education page covering clinical workshops, demonstrations, and technician training.\n" +
      "• **Enquiry Forms**: A **General Enquiry Form** at the bottom of the homepage and an **Academy Training Enquiry Form** on the Academy page.\n" +
      "• **Disclaimer**: All site content is general information only and not a substitute for medical advice."
    );
  }

  // 9. About CRANIOMED / Approach (Record · Monitor · Evaluate)
  if (
    /\b(who\s+are\s+you|who\s+we\s+are|about\s*(craniomed|you|company)?|what\s+is\s+craniomed|mission|vision|approach|record\b.*monitor|philosoph\w*|wherever\s+care\s+happens)\b/.test(
      q,
    )
  ) {
    return (
      "**CRANIOMED** delivers hospital-grade neurodiagnostics across the **UAE & Middle East** (Dubai, Abu Dhabi, and the Northern Emirates)—in the home, the ICU, and the operating room.\n\n" +
      "Our clinical model follows three simple steps:\n" +
      "• **Record** — Capture accurate neural, muscle, or sleep activity over time.\n" +
      "• **Monitor** — Protect critical pathways continuously during ICU care or surgery.\n" +
      "• **Evaluate** — Deliver encrypted studies to board-certified neurologists for reporting within **5 business days**."
    );
  }

  // 10. Modality Comparisons
  if (/\b(differen\w*|compar\w*|\bvs\b|versus|between|which\s+(one|eeg|test|study|sleep))\b/.test(q)) {
    if (/\bsleep|polysomnography|level\s*[234]\b/.test(q) || priorTopic === "polysomnography") {
      return (
        "Here is how **Polysomnography (Sleep Study Level 2–4)** tiers compare:\n\n" +
        "• **Level 2**: Full multi-channel sleep study (brainwaves, eye/muscle activity, heart rate, airflow, breathing effort, and oxygen levels).\n" +
        "• **Level 3**: Focused home cardiopulmonary study primarily for sleep apnea screening.\n" +
        "• **Level 4**: Basic overnight screening monitoring 1–2 parameters such as oxygen levels.\n\n" +
        "Your physician selects the right level for your clinical needs."
      );
    }
    if (/\b(ncs|emg|nerve)\b/.test(q) || priorTopic === "ncs") {
      return (
        "**NCS** and **EMG** evaluate complementary parts of the peripheral nervous system:\n\n" +
        "• **Nerve Conduction Studies (NCS)**: Use mild surface pulses to measure how fast and clearly signals travel along nerves.\n" +
        "• **Electromyography (EMG)**: Assesses electrical activity within muscles to evaluate nerve-to-muscle communication."
      );
    }
    if (/\b(eeg|ambulatory|home|icu|qeeg)\b/.test(q)) {
      return (
        "CRANIOMED offers tailored EEG options depending on the setting:\n\n" +
        "• **Home EEG**: Comfortable scheduled monitoring at home with an on-site technologist.\n" +
        "• **Ambulatory EEG**: Extended monitoring worn during everyday daily routines.\n" +
        "• **ICU EEG**: Continuous critical-care monitoring in hospital intensive care units.\n" +
        "• **QSART / QEEG**: Quantitative EEG brain mapping and autonomic sweat-response testing."
      );
    }
  }

  // 11. Preparation, Comfort, Safety & Duration
  if (
    /\b(pain\w*|hurt\w*|uncomfort\w*|safe\w*|invasive|prep\w*|ready|wash|hair|eat|fast|how\s*long|duration|time\s*take|lasts?|what\s*happens)\b/.test(
      q,
    )
  ) {
    const activeIds = detectTopicIds(q);
    const topic = activeIds[0] ?? priorTopic;

    if (topic === "ncs") {
      return (
        "**Nerve Conduction Studies (NCS)** are non-surgical and generally well tolerated:\n\n" +
        "• **What it feels like**: Surface sensors deliver brief, mild electrical pulses similar to a quick static tap.\n" +
        "• **Preparation**: Wear loose, comfortable clothing and avoid lotions, creams, or oils on your arms or legs beforehand."
      );
    }
    if (topic === "polysomnography") {
      return (
        "**Sleep Studies (Level 2–4)** use lightweight, painless surface sensors:\n\n" +
        "• **What to expect**: Gentle sensors track breathing, oxygen, and sleep signals without needles.\n" +
        "• **Preparation**: Follow your doctor’s advice, avoid late-day caffeine, and arrive with clean hair free of heavy styling products."
      );
    }
    if (topic === "tcd") {
      return (
        "**Transcranial Doppler (TCD)** is a completely painless, radiation-free ultrasound using a gentle handheld probe to measure cerebral blood flow in real time."
      );
    }
    return (
      "Most CRANIOMED studies (EEG, Home/Ambulatory EEG, TCD, and Sleep Studies) are painless and non-invasive:\n\n" +
      "• **EEG Preparation**: Clean, dry hair without oils, gels, or spray ensures strong signal quality.\n" +
      "• **Medications**: Continue prescribed medications unless your physician advises otherwise."
    );
  }

  // 12. VEP & BERA
  if (/\b(vep|bera|evoked\s*potential)\b/.test(q)) {
    return (
      "**VEP** (Visual Evoked Potentials) and **BERA** (Brainstem Evoked Response Audiometry) are specialized evoked-potential techniques taught within **Craniomed Academy**:\n\n" +
      "• **VEP**: Assesses visual pathway conduction from the eye to the visual cortex.\n" +
      "• **BERA**: Measures auditory pathway signals through the brainstem.\n\n" +
      "We cover both alongside EEG, ICU EEG, NCS, and IONM in our hands-on technician training program."
    );
  }

  // 12b. Additional Services (Equipment Rental & Training)
  if (/\b(additional\s*service\w*|extra\s*service\w*|other\s*service\w*|dossier)\b/.test(q)) {
    const items = additionalServices
      .map((s) => `• **${s.name}** — ${s.description}`)
      .join("\n");
    return (
      "Alongside our diagnostic modalities, CRANIOMED offers three **Additional Services**:\n\n" +
      `${items}\n\n` +
      "You can explore training on our **Craniomed Academy** page, or contact **info@craniomed.me** and **+971 4 123 4567 / +971 54 385 0963** to discuss equipment rental or workshops."
    );
  }

  // 13. Equipment Rental vs Craniomed Academy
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
      return (
        "Our **Medical Equipment Rental** service provides hospitals and clinics across the UAE & Middle East with hospital-grade **EEG, IONM, and neurodiagnostic systems**.\n\n" +
        "To check system availability or discuss clinical arrangements, please contact **info@craniomed.me**, call **+971 4 123 4567 / +971 54 385 0963**, or use the Enquiry Form on this page."
      );
    }

    return (
      "**Craniomed Academy** delivers clinical neurophysiology education across the UAE & Middle East, led by practitioners with **20+ years** of combined experience:\n\n" +
      "• **Core Training Areas**: EEG Monitoring (Routine, Ambulatory, Home & ICU), EMG & Nerve Conduction Studies, and VEP, BERA & IONM.\n" +
      "• **Learning Format**: Theoretical seminars, live waveform demonstrations, and guided hands-on training.\n" +
      "• **Hospital Support**: We also provide **Medical Equipment Rental** for EEG and IONM systems.\n\n" +
      "Visit the **Craniomed Academy** page to submit a training enquiry, or email **info@craniomed.me**."
    );
  }

  // 14. Hospital, Clinic & Surgeon Partnerships
  if (/\b(hospital\w*|clinic\w*|partner\w*|refer\w*|outsource|b2b|contract|department|surgeons?)\b/.test(q)) {
    return (
      "CRANIOMED partners with hospitals, clinics, and surgical teams across the UAE & Middle East to deliver:\n\n" +
      "• **On-Site Clinical Staffing**: American Board Certified EEG / EMG / Polysomnography Technologists for ICU EEG, IONM surgical protection, TCD, and NCS.\n" +
      "• **Remote Neurology Oversight**: HIPAA-compliant telemetry with formal physician reports in **5 business days**.\n" +
      "• **Equipment & Education**: Neurodiagnostic system rental and practical staff workshops via Craniomed Academy.\n\n" +
      "To discuss institutional coverage, please reach **info@craniomed.me** or **+971 4 123 4567 / +971 54 385 0963**."
    );
  }

  // 15. Core Clinical Services
  const matchedIds = detectTopicIds(q);
  const matchedCore = services.filter((s) => matchedIds.includes(s.id));
  if (matchedCore.length > 0 && !/\b(all|list|what services|every service)\b/.test(q)) {
    const details = matchedCore
      .map((s) => `• **${s.name}** (${s.fullName}): ${s.description}`)
      .join("\n");
    const extraMonitoringNote =
      /\bneurophys\w*\s*monitor\w*\b/.test(q) && !/\bintra/i.test(q)
        ? "\n\n*(In addition to surgical IONM, CRANIOMED provides continuous **ICU EEG** and **Home / Ambulatory EEG** monitoring.)*"
        : "";
    return (
      `${details}${extraMonitoringNote}\n\n` +
      "Studies are performed across the UAE & Middle East by American Board Certified EEG / EMG / Polysomnography Technologists with remote board-certified neurologist oversight, **48-hour** scheduling, and **5-business-day** reporting."
    );
  }

  // 16. Broad EEG Overview
  if (/\beeg\b/.test(q) && !/\b(all|list|what services)\b/.test(q)) {
    return (
      "CRANIOMED offers four specialized EEG services tailored to patient needs:\n\n" +
      "• **Ambulatory EEG** — Extended monitoring during normal daily routines.\n" +
      "• **Home EEG** — Comfortable in-home setup by an on-site technologist.\n" +
      "• **ICU EEG** — Continuous critical-care brain monitoring.\n" +
      "• **QSART / QEEG** — Quantitative brain mapping and autonomic assessment.\n\n" +
      "All studies schedule within **48 hours**, with neurologist reports in **5 business days**."
    );
  }

  // 16b. Cardiac ECG / EKG vs Neurodiagnostic EEG
  if (/\b(ecg|ekg|electrocardiogra\w*)\b/.test(q)) {
    return (
      "**ECG / EKG** (*Electrocardiogram*) measures the electrical activity of the **heart** and is a cardiology test rather than a standalone service offered by CRANIOMED.\n\n" +
      "If you meant **EEG** (*Electroencephalogram*), CRANIOMED specializes in recording **brain** electrical activity across the UAE & Middle East:\n\n" +
      "• **Ambulatory EEG** — Extended everyday monitoring during normal routines.\n" +
      "• **Home EEG** — Scheduled in-home monitoring with an on-site technologist.\n" +
      "• **ICU EEG** — Continuous critical-care brain monitoring.\n" +
      "• **QSART / QEEG** — Quantitative brain mapping and autonomic evaluation.\n\n" +
      "*(Note: Level 2 **Polysomnography** sleep studies also record multi-channel physiological signals during sleep.)* Reach us at **info@craniomed.me** or **+971 4 123 4567 / +971 54 385 0963** if you’d like help scheduling a neurodiagnostic study."
    );
  }

  // 17. Pricing & Insurance
  if (/\b(pric\w*|cost\w*|fee\w*|rate\w*|how much|quot\w*|charg\w*|insur\w*|pay\w*)\b/.test(q)) {
    return (
      "Pricing and insurance arrangements depend on the exact test, duration, and care setting (home, ICU, or operating room).\n\n" +
      "For an accurate quotation or coverage guidance, please contact our coordination desk at **info@craniomed.me**, **+971 4 123 4567 / +971 54 385 0963**, or via the Enquiry Form on this page."
    );
  }

  // 18. Scheduling & Turnaround
  if (
    /\b(book\w*|sched\w*|appoint\w*|turnaround|how fast|when|days|hours|48|report\w*|process\w*|how does it work|how it works|step\w*)\b/.test(
      q,
    )
  ) {
    return (
      "Arranging a study with CRANIOMED is straightforward:\n\n" +
      "1. **Scheduling (Within 48 Hours)** — Reach out via the Enquiry Form, **+971 4 123 4567 / +971 54 385 0963**, or **info@craniomed.me**.\n" +
      "2. **On-Site Setup** — An American Board Certified EEG / EMG / Polysomnography Technologist completes setup in the home, ICU, or operating room.\n" +
      "3. **Physician Report (5 Business Days)** — A board-certified neurologist reviews the encrypted recording and issues a formal report."
    );
  }

  // 19. Contact & Location
  if (
    /\b(where|locat\w*|address|uae|dubai|abu dhabi|sharjah|emirat\w*|middle east|contact|email|phone|call|reach)\b/.test(
      q,
    )
  ) {
    return (
      "CRANIOMED is based in **Business Centre, Sharjah Publishing City Free Zone, Sharjah, United Arab Emirates** and serves patients, physicians, and hospitals across the **UAE & Middle East**:\n\n" +
      "• **Address**: Business Centre, Sharjah Publishing City Free Zone, Sharjah, United Arab Emirates\n" +
      "• **Email**: info@craniomed.me\n" +
      "• **Phone**: +971 4 123 4567 / +971 54 385 0963\n" +
      "• **Online**: Use the General Enquiry Form on the homepage or the Training Enquiry Form on Craniomed Academy."
    );
  }

  // 20. Full Service List
  if (/\b(service\w*|offer\w*|provid\w*|do you do|list|what all|everything)\b/.test(q)) {
    const allServices = services.map((s) => `• **${s.name}** — ${s.fullName}`).join("\n");
    return (
      "CRANIOMED provides eight core neurodiagnostic services across the UAE & Middle East:\n\n" +
      `${allServices}\n\n` +
      "We also offer **Medical Equipment Rental**, **Educational Training**, and **Technician Training** through **Craniomed Academy**. Ask me about any specific test or additional service!"
    );
  }

  // 21. Multi-turn continuation
  if (priorTopic && /^(yes|more|tell me more|details|explain|go on|elaborate)[!.,?\s]*$/i.test(q)) {
    const priorService = services.find((s) => s.id === priorTopic);
    if (priorService) {
      return (
        `**${priorService.name}** (*${priorService.fullName}*): ${priorService.description}\n\n` +
        "Studies are scheduled within **48 hours** and reported by board-certified neurologists in **5 business days**. Would you like preparation guidance or booking details?"
      );
    }
    if (priorTopic === "additional") {
      return (
        "Our Additional Services cover **Medical Equipment Rental** for hospitals and clinics, **Educational Training** workshops, and hands-on **Neurophysiology Technician Training** through Craniomed Academy. Which of those would you like to explore?"
      );
    }
    if (priorTopic === "academy") {
      return (
        "**Craniomed Academy** covers **EEG Monitoring**, **EMG/NCS**, and **VEP, BERA & IONM** through seminars, live demonstrations, and hands-on workshops. You can reach our coordinator directly via the Academy page or **info@craniomed.me**."
      );
    }
    if (priorTopic === "rental") {
      return (
        "Our **Medical Equipment Rental** supports hospital and clinic neurodiagnostic programs with EEG and IONM systems. Reach **info@craniomed.me** or **+971 4 123 4567 / +971 54 385 0963** to discuss availability."
      );
    }
  }

  return (
    `I can answer questions across all areas of CRANIOMED—including our neurodiagnostic tests, preparation guidance, equipment rental, Craniomed Academy, team credentials, data security, and UAE scheduling—though I don’t have specific information on "${lastUser.slice(0, 75).trim()}".\n\n` +
    "You can ask a question about any service or section, or contact our team directly at **info@craniomed.me** or **+971 4 123 4567 / +971 54 385 0963**."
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
