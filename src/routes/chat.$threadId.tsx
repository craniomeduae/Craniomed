import { ChatWorkspace } from "@/components/craniomed/assistant-chat";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/chat/$threadId")({
  head: () => ({
    meta: [
      { title: "CRANIOMED Visitor Assistant" },
      {
        name: "description",
        content:
          "Ask the CRANIOMED information assistant general questions about its confirmed neurophysiology services.",
      },
      { property: "og:title", content: "CRANIOMED Visitor Assistant" },
      {
        property: "og:description",
        content:
          "General information about EEG, intraoperative neuromonitoring, and polysomnography.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatRoute,
});

function ChatRoute() {
  const { threadId } = Route.useParams();
  return (
    <main className="chat-page">
      <header className="chat-page-header">
        <a aria-label="CRANIOMED home" className="chat-page-brand" href="/">
          <span>CRANIO</span>
          <span>MED</span>
        </a>
        <span className="chat-page-label">VISITOR INFORMATION</span>
      </header>
      <div className="chat-page-content">
        <ChatWorkspace conversationId={threadId} key={threadId} />
      </div>
      <footer className="chat-page-footer">
        <span>CRANIOMED · NEUROPHYSIOLOGY SOLUTIONS</span>
        <span>GENERAL INFORMATION ONLY</span>
      </footer>
    </main>
  );
}
