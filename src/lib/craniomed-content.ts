export const services = [
  {
    id: "ambulatory-eeg",
    number: "01",
    name: "Ambulatory EEG",
    fullName: "Extended Ambulatory EEG Studies",
    description:
      "Extended EEG studies performed while patients continue daily activities, capturing diagnostic cerebral data in natural environments.",
    visual: "signal",
    image: "/services/ambulatory-eeg.jpg",
    badge: "Continuous EEG",
  },
  {
    id: "home-eeg",
    number: "02",
    name: "Home EEG",
    fullName: "Convenient Home-Based Monitoring",
    description:
      "Comfortable and convenient home-based EEG monitoring with on-site technologist setup and remote physician oversight.",
    visual: "home",
    image: "/services/home-eeg.jpg",
    badge: "Home-Based Care",
  },
  {
    id: "icu-eeg",
    number: "03",
    name: "ICU EEG",
    fullName: "Continuous Critical Care EEG",
    description:
      "Continuous monitoring for critical care, non-convulsive seizure detection, and acute cerebral evaluation in hospital ICUs.",
    visual: "icu",
    image: "/services/icu-eeg.jpg",
    badge: "Critical Care ICU",
  },
  {
    id: "ionm",
    number: "04",
    name: "IONM",
    fullName: "Intraoperative Neuromonitoring",
    description:
      "Real-time neurophysiological monitoring during complex surgeries to protect motor, sensory, and cranial neural pathways.",
    visual: "network",
    image: "/services/ionm.jpg",
    badge: "Surgical Monitoring",
  },
  {
    id: "qsart",
    number: "05",
    name: "QSART / QEEG",
    fullName: "Quantitative Sudomotor & QEEG",
    description:
      "The quantitative sudomotor axon reflex test (QSART) and quantitative EEG brain mapping to assess autonomic and neurological function.",
    visual: "qsart",
    image: "/services/qsart.jpg",
    badge: "Brain Mapping & Autonomic",
  },
  {
    id: "tcp",
    number: "06",
    name: "TCP",
    fullName: "Transcranial Doppler Monitoring",
    description:
      "Non-invasive transcranial Doppler ultrasound assessing cerebral blood flow velocities and intracranial hemodynamics.",
    visual: "doppler",
    image: "/services/tcp.jpg",
    badge: "Doppler Ultrasound",
  },
  {
    id: "ncs",
    number: "07",
    name: "Nerve Conduction Studies (NCS)",
    fullName: "Electrodiagnostic Testing",
    description:
      "Comprehensive electrodiagnostic testing to evaluate peripheral nerve function, neuropathies, and neuromuscular disorders.",
    visual: "nerve",
    image: "/services/ncs.jpg",
    badge: "Electrodiagnostic",
  },
  {
    id: "polysomnography",
    number: "08",
    name: "Polysomnography (Sleep Study Level 2–4)",
    fullName: "Comprehensive Sleep Diagnostics",
    description:
      "Multi-parameter sleep studies (Level 2–4) recording brain activity, respiration, and oxygenation in clinical or home settings.",
    visual: "sleep",
    image: "/services/polysomnography.jpg",
    badge: "Sleep Diagnostics",
  },
] as const;

export const additionalServices = [
  {
    id: "medical-equipment-rental",
    number: "09",
    name: "Medical Equipment Rental",
    fullName: "Hospital & Clinic Systems",
    description: "EEG, IONM, and neurodiagnostic equipment rental for hospitals and clinics.",
    image: "/services/equipment-rental.jpg",
    badge: "Equipment Solutions",
  },
  {
    id: "educational-training",
    number: "10",
    name: "Educational Training",
    fullName: "Workshops & Demonstrations",
    description: "Workshops, seminars, practical demonstrations, and professional education.",
    image: "/services/educational-training.jpg",
    badge: "Clinical Education",
  },
  {
    id: "technician-training",
    number: "11",
    name: "Neurophysiology Technician Training",
    fullName: "Hands-On Modality Training",
    description: "Practical training in EEG, ICU EEG, NCS, VEP, BERA, and IONM.",
    image: "/services/technician-training.jpg",
    badge: "Technician Training",
  },
] as const;

export const assistantInstructions = `You are CRANIOMED's visitor information assistant. Use only these confirmed facts: CRANIOMED provides hospital-grade neurodiagnostic services across the United Arab Emirates and Middle East — in the home, the ICU, and the operating room. We combine an experienced team bringing 20+ years of clinical and technical neurodiagnostic expertise—on-site credentialed technologists (ABRET-certified)—with remote board-certified physician oversight (neurologists), so every study meets hospital standards without the hospital stay. Key features: Credentialed team with 20+ years of technical experience (ABRET-certified technologists, board-certified neurologists), Rapid turnaround (scheduling in 48 hours, reports in 5 business days), and HIPAA compliance. Confirmed clinical services are: Ambulatory EEG, Home EEG, ICU EEG, Intraoperative Neuromonitoring (IONM), QSART / Quantitative EEG, Transcranial Doppler (TCP), Nerve Conduction Studies (NCS), and Polysomnography (Sleep Study Level 2–4). Confirmed additional services are: Medical Equipment Rental (EEG, IONM, and neurodiagnostic equipment rental for hospitals and clinics), Educational Training (workshops, seminars, practical demonstrations, and professional education), and Neurophysiology Technician Training (practical training in EEG, ICU EEG, NCS, VEP, BERA, and IONM). Contact email: jishnubsv@gmail.com. Location: United Arab Emirates / Middle East. Explain service terminology in general, accessible language. Do not invent unverified medical treatments, do not diagnose, and do not ask for private health details. Be concise, warm, and professional.`;
