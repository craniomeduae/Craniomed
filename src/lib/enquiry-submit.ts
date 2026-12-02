export function getGoogleScriptUrl() {
  return (
    (import.meta.env["NEXT_PUBLIC_GOOGLE_SCRIPT_URL"] as string | undefined) ||
    (typeof process !== "undefined" ? process.env?.["NEXT_PUBLIC_GOOGLE_SCRIPT_URL"] : undefined) ||
    ""
  ).trim();
}

export const ENQUIRY_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface EnquirySubmissionResult {
  confirmed: boolean;
  errorDetail: string;
  networkError?: boolean;
}

/** Submit an enquiry row to the configured Google Apps Script Web App endpoint. */
export async function submitGoogleSheetEnquiry(
  scriptUrl: string,
  fields: {
    name: string;
    email: string;
    message: string;
  },
): Promise<EnquirySubmissionResult> {
  const now = new Date();
  const payload = {
    name: fields.name.trim(),
    email: fields.email.trim(),
    message: fields.message.trim(),
    date: now.toISOString(),
    // Column title variations to ensure compatibility with sheet headers
    Name: fields.name.trim(),
    Email: fields.email.trim(),
    Message: fields.message.trim(),
    Date: now.toISOString(),
  };

  try {
    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    let confirmed = false;
    let errorDetail = "";

    if (response.ok) {
      try {
        const text = await response.text();
        const data = JSON.parse(text);
        if (
          data &&
          (data.success === true || data.result === "success" || data.status === "success")
        ) {
          confirmed = true;
        } else if (data && data.error) {
          errorDetail = String(data.error);
        } else if (data && data.success === false) {
          errorDetail = "The service could not save the enquiry.";
        } else {
          confirmed = true;
        }
      } catch {
        confirmed = response.status === 200;
      }
    }

    return { confirmed, errorDetail };
  } catch {
    return { confirmed: false, errorDetail: "", networkError: true };
  }
}
