export const services = [
  {
    id: "eeg",
    number: "01",
    name: "EEG",
    fullName: "Electroencephalography",
    description:
      "An EEG records electrical activity in the brain using sensors placed on the scalp, supporting clinical evaluation.",
    visual: "signal",
  },
  {
    id: "ionm",
    number: "02",
    name: "Intraoperative Neuromonitoring",
    fullName: "Monitoring during surgery",
    description:
      "Neurophysiological signals are monitored during surgery to help the clinical team observe nervous-system activity throughout a procedure.",
    visual: "network",
  },
  {
    id: "psg",
    number: "03",
    name: "Polysomnography",
    fullName: "Sleep study",
    description:
      "A sleep study records physiological signals over time to support clinical evaluation of sleep.",
    visual: "sleep",
  },
] as const;

export const assistantInstructions = `You are CRANIOMED's visitor information assistant. Use only these confirmed facts: CRANIOMED is a neurophysiology solutions brand; its confirmed services are EEG (electroencephalography), intraoperative neuromonitoring, and polysomnography. Explain service terminology in general, accessible language. Do not invent company history, contact details, prices, appointment availability, certifications, partnerships, outcomes, or unverified capabilities. Do not diagnose, recommend treatment, or replace a clinician. Do not ask for sensitive patient information. When company-specific information is unavailable, say that CRANIOMED should confirm it. Be concise, warm, and clear.`;
