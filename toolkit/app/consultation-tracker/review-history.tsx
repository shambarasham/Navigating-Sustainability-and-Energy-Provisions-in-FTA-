import type { ClauseReview } from "./model";

const malaysiaDateTime = new Intl.DateTimeFormat("en-MY", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric",
  minute: "2-digit", second: "2-digit", timeZone: "Asia/Kuala_Lumpur",
});

export default function ReviewHistory({ review }: { review: ClauseReview }) {
  const history = review.history ?? [];
  return (
    <section className="tracker-history" aria-labelledby="tracker-history-heading">
      <h3 id="tracker-history-heading">Change history</h3>
      <p>Clause version {review.version}. Only saved changes are listed. The officer names and roles are simulated, and times are shown in Malaysia time.</p>
      {history.length > 0 ? <ol>
        {history.slice().reverse().map(({ id, actor, role, savedAt, changes }) => (
          <li key={id}>
            <details>
              <summary>
                <strong>{actor}</strong> · {role} · <time dateTime={savedAt}>{malaysiaDateTime.format(new Date(savedAt))}</time>
                {" · "}{changes.length} {changes.length === 1 ? "change" : "changes"}
              </summary>
              <ul>
                {changes.map(({ subject, field, before, after }, index) => (
                  <li key={index}>
                    <h4>{field}</h4>
                    <p>{subject}</p>
                    <dl>
                      <dt>Previous value</dt><dd>{before || "—"}</dd>
                      <dt>New value</dt><dd>{after || "—"}</dd>
                    </dl>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ol> : <p>No changes have been logged for this version.</p>}
    </section>
  );
}
