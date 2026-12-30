import { notFound } from "next/navigation";
import clauses from "../../data/clauses.json";
import TrackerDemo from "./tracker-demo";

export default function ConsultationTrackerDemo() {
  if (process.env.FTA_TRACKER_DEMO !== "1") notFound();

  const entries = clauses.flatMap(({ id, agreement, article, title, provisions }) => [
    { id, agreement, article, title },
    ...(provisions ?? []).map((provision) => ({
      id: `${id}:${provision.article}`,
      agreement,
      article: provision.article,
      title,
    })),
  ]);

  return (
    <main className="shell tracker-main">
      <a href="/#workspace">Back to the clause bank</a>
      <h1>Consultation tracker</h1>
      <p role="note">Test preview. Use sample data only. Roles are simulated and entries stay in this browser.</p>
      <TrackerDemo entries={entries} />
    </main>
  );
}
