import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Index } from "@/routes/index";
import { AssistantChatProvider } from "@/components/craniomed/assistant-provider";

function renderWithProviders() {
  return render(
    <AssistantChatProvider>
      <Index />
    </AssistantChatProvider>,
  );
}

describe("Enquiry Form", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("renders the form with Name, Email, Message fields and 'Prepare enquiry' button", () => {
    renderWithProviders();

    expect(screen.getByPlaceholderText("Name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("name@example.com")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "Please keep messages general—do not include private health information.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Prepare enquiry/i })).toBeInTheDocument();
  });

  it("displays validation errors beside fields when submitting empty form", async () => {
    renderWithProviders();

    const submitButton = screen.getByRole("button", { name: /Prepare enquiry/i });
    fireEvent.click(submitButton);

    expect(await screen.findByText("Name is required.")).toBeInTheDocument();
    expect(screen.getByText("Email address is required.")).toBeInTheDocument();
    expect(screen.getByText("Message is required.")).toBeInTheDocument();
  });

  it("validates email format properly", async () => {
    renderWithProviders();

    const nameInput = screen.getByPlaceholderText("Name");
    const emailInput = screen.getByPlaceholderText("name@example.com");
    const messageInput = screen.getByPlaceholderText(
      "Please keep messages general—do not include private health information.",
    );

    fireEvent.change(nameInput, { target: { value: "Jane Doe" } });
    fireEvent.change(emailInput, { target: { value: "invalid-email" } });
    fireEvent.change(messageInput, { target: { value: "Hello world" } });

    const submitButton = screen.getByRole("button", { name: /Prepare enquiry/i });
    fireEvent.click(submitButton);

    expect(await screen.findByText("Please enter a valid email address.")).toBeInTheDocument();
    expect(screen.queryByText("Name is required.")).not.toBeInTheDocument();
    expect(screen.queryByText("Message is required.")).not.toBeInTheDocument();
  });

  it("clears field validation error when typing into that field", async () => {
    renderWithProviders();

    const submitButton = screen.getByRole("button", { name: /Prepare enquiry/i });
    fireEvent.click(submitButton);

    expect(await screen.findByText("Name is required.")).toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "A" } });

    expect(screen.queryByText("Name is required.")).not.toBeInTheDocument();
  });

  it("submits valid form data to Google Apps Script URL, shows loading state, and resets form on confirmed success", async () => {
    type CapturedEnquiryBody = {
      name?: string;
      email?: string;
      message?: string;
      Name?: string;
      Email?: string;
      Message?: string;
      date?: string;
      Date?: string;
    };
    const captured: {
      body?: CapturedEnquiryBody | undefined;
      method?: string | undefined;
      headers?: Record<string, string> | undefined;
    } = {};

    globalThis.fetch = vi.fn().mockImplementation(async (_url: string, options?: RequestInit) => {
      captured.method = options?.method;
      captured.headers = (options?.headers ?? {}) as Record<string, string>;
      captured.body = JSON.parse(String(options?.body)) as CapturedEnquiryBody;

      // Simulate network delay to verify loading state
      await new Promise((res) => setTimeout(res, 30));

      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ success: true }),
      } as Response;
    });

    renderWithProviders();

    const nameInput = screen.getByPlaceholderText("Name") as HTMLInputElement;
    const emailInput = screen.getByPlaceholderText("name@example.com") as HTMLInputElement;
    const messageInput = screen.getByPlaceholderText(
      "Please keep messages general—do not include private health information.",
    ) as HTMLTextAreaElement;
    const submitButton = screen.getByRole("button", { name: /Prepare enquiry/i });

    fireEvent.change(nameInput, { target: { value: "Jane Smith" } });
    fireEvent.change(emailInput, { target: { value: "jane@example.com" } });
    fireEvent.change(messageInput, { target: { value: "Enquiry details here." } });

    fireEvent.click(submitButton);

    // Verify loading state
    expect(screen.getByRole("button", { name: /Submitting enquiry/i })).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
    expect(nameInput).toBeDisabled();

    // Wait for success confirmation
    await waitFor(() => {
      expect(
        screen.getByText("Thank you. Your enquiry has been received and saved."),
      ).toBeInTheDocument();
    });

    // Form inputs should be cleared after success
    expect(nameInput.value).toBe("");
    expect(emailInput.value).toBe("");
    expect(messageInput.value).toBe("");

    // Verify submitted payload
    expect(captured.method).toBe("POST");
    expect(captured.headers?.["Content-Type"]).toBe("text/plain;charset=utf-8");
    expect(captured.body?.name).toBe("Jane Smith");
    expect(captured.body?.email).toBe("jane@example.com");
    expect(captured.body?.message).toBe("Enquiry details here.");
    expect(captured.body?.Name).toBe("Jane Smith");
    expect(captured.body?.Email).toBe("jane@example.com");
    expect(captured.body?.Message).toBe("Enquiry details here.");
    expect(captured.body?.date).toBeDefined();
    expect(captured.body?.Date).toBeDefined();
  });

  it("displays a helpful error message and retains form fields if submission fails", async () => {
    globalThis.fetch = vi.fn().mockImplementation(async () => {
      return {
        ok: false,
        status: 500,
        text: async () => "Internal Server Error",
      } as Response;
    });

    renderWithProviders();

    const nameInput = screen.getByPlaceholderText("Name") as HTMLInputElement;
    const emailInput = screen.getByPlaceholderText("name@example.com") as HTMLInputElement;
    const messageInput = screen.getByPlaceholderText(
      "Please keep messages general—do not include private health information.",
    ) as HTMLTextAreaElement;
    const submitButton = screen.getByRole("button", { name: /Prepare enquiry/i });

    fireEvent.change(nameInput, { target: { value: "Jane Smith" } });
    fireEvent.change(emailInput, { target: { value: "jane@example.com" } });
    fireEvent.change(messageInput, { target: { value: "Enquiry details here." } });

    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Unable to send your enquiry right now. Please try again or contact us directly.",
        ),
      ).toBeInTheDocument();
    });

    // Fields should NOT be cleared on failure
    expect(nameInput.value).toBe("Jane Smith");
    expect(emailInput.value).toBe("jane@example.com");
    expect(messageInput.value).toBe("Enquiry details here.");
    expect(submitButton).not.toBeDisabled();
  });

  it("handles network connection error gracefully", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("Failed to fetch"));

    renderWithProviders();

    const nameInput = screen.getByPlaceholderText("Name") as HTMLInputElement;
    const emailInput = screen.getByPlaceholderText("name@example.com") as HTMLInputElement;
    const messageInput = screen.getByPlaceholderText(
      "Please keep messages general—do not include private health information.",
    ) as HTMLTextAreaElement;
    const submitButton = screen.getByRole("button", { name: /Prepare enquiry/i });

    fireEvent.change(nameInput, { target: { value: "Jane Smith" } });
    fireEvent.change(emailInput, { target: { value: "jane@example.com" } });
    fireEvent.change(messageInput, { target: { value: "Enquiry details here." } });

    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText(
          "Unable to send your enquiry right now. Please check your network connection and try again.",
        ),
      ).toBeInTheDocument();
    });

    expect(nameInput.value).toBe("Jane Smith");
    expect(submitButton).not.toBeDisabled();
  });

  it("renders a single hanging Contact ID badge with clickable email and phone links while preserving the footer badge", () => {
    const { container } = renderWithProviders();

    const contactSection = container.querySelector("#contact");
    expect(contactSection).not.toBeNull();

    // Must not render separate boxes or card grids for the four contact details
    expect(contactSection!.querySelectorAll(".enquiry-contact-item")).toHaveLength(0);
    expect(contactSection!.querySelectorAll(".contact-badges-grid")).toHaveLength(0);

    // Single hanging ID badge inside #contact
    const idCards = contactSection!.querySelectorAll(".contact-id-lanyard-stage");
    expect(idCards).toHaveLength(1);
    const idCard = idCards[0]!;

    expect(idCard).toHaveTextContent("CRANIOMED");
    expect(idCard).toHaveTextContent("ADDRESS & REGION");
    expect(idCard).toHaveTextContent(
      "Business Centre, Sharjah Publishing City Free Zone, Sharjah, United Arab Emirates",
    );
    expect(idCard).toHaveTextContent("TURNAROUND STANDARD");
    expect(idCard).toHaveTextContent("Scheduling in 48 hours · Reports in 5 business days");

    const emailLink = idCard.querySelector('a[href="mailto:info@craniomed.me"]');
    expect(emailLink).not.toBeNull();
    expect(emailLink).toHaveTextContent("info@craniomed.me");

    const oldPhoneLink = idCard.querySelector('a[href="tel:+97141234567"]');
    expect(oldPhoneLink).not.toBeNull();
    expect(oldPhoneLink).toHaveTextContent("+971 4 123 4567");

    const phoneLink = idCard.querySelector('a[href="tel:+971543850963"]');
    expect(phoneLink).not.toBeNull();
    expect(phoneLink).toHaveTextContent("+971 54 385 0963");

    // Flip control, map under form, and footer lanyard badge remain intact
    expect(idCard.querySelector("button")).toHaveTextContent("Show back");
    expect(
      contactSection!.querySelector(".enquiry-right-column .enquiry-form + .contact-map-container"),
    ).not.toBeNull();
    expect(container.querySelector(".gp-footer-lanyard-wrap .craniomed-badge-front")).toBeTruthy();
  });
});
