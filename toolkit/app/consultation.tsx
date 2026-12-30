import type { ObligationReview } from "./assessment-draft";

type ConsultationItem = {
  id: string;
  role: string;
  action: string;
  basis?: string;
  scope?: string;
  mandateUrl?: string;
  contactUrl?: string;
  contactLabel?: string;
  question: string;
};

const regulatedPricing: ConsultationItem[] = [
  {
    id: "tariff-facts",
    role: "Suruhanjaya Tenaga · electricity tariff team",
    action: "Consult the regulator for implementation facts",
    basis: "Electricity Supply Act 1990 (Act 447), sections 26 and 50C, as cited in the 2025 IBR tariff guidelines.",
    scope: "Regulated electricity services covered by the Peninsular Malaysia guidelines.",
    mandateUrl: "https://www.st.gov.my/pricing/electricity-pricing-framework/incentive-based-regulation-ibr",
    contactUrl: "https://www.st.gov.my/contact-us",
    contactLabel: "Energy Commission contact page",
    question: "Which regulated tariff decisions and methodologies are published, where are they published, and which customer categories do they cover? Please provide the current schedules and publication links.",
  },
  {
    id: "tariff-policy",
    role: "PETRA · Electricity Supply Division (Bahagian Bekalan Elektrik)",
    action: "Consult the policy division for PETRA’s position",
    basis: "PETRA lists review and recommendation of electricity tariff structures among the division’s objectives.",
    scope: "Electricity tariff policy relevant to the Peninsular Malaysia comparison.",
    mandateUrl: "https://www.petra.gov.my/v2/sector?id=bekalan-elektrik&lang=en",
    contactUrl: "https://www.petra.gov.my/v2/directory?search_dept=bbe",
    contactLabel: "PETRA Electricity Supply Division directory",
    question: "Which tariff policy choices or customer categories should PETRA preserve, and what wording should Malaysia seek to clarify?",
  },
  {
    id: "tariff-legal",
    role: "Attorney General’s Chambers (AGC) · through PETRA’s legal review process",
    action: "Refer treaty interpretation for legal verification",
    basis: "Review the identified Malaysian measure against the draft pricing obligation, cross-references and any applicable exceptions.",
    scope: "The specific measure and customer categories confirmed by the regulator and policy division.",
    question: "Does the proposed wording cover this measure, and should Malaysia seek a clarification or reservation?",
  },
  {
    id: "other-pricing-scope",
    role: "Responsible authority to confirm",
    action: "Check the instrument and jurisdiction first",
    scope: "Natural gas pricing and electricity jurisdictions outside the Peninsular comparison.",
    question: "Which instrument governs the relevant final-customer prices, which customer categories and territories does it cover, and which authority administers that instrument?",
  },
];

export function getConsultationItems(sourceId: string, review?: ObligationReview, gap?: string): ConsultationItem[] {
  if (sourceId === "australia-eu-12-4") return regulatedPricing;

  const unresolved = review?.requirements.filter(({ status }) => status !== "Supported") ?? [];
  if (unresolved.length) {
    return unresolved.map(({ title, reviewer, toResolve }) => ({
      id: title,
      role: reviewer,
      scope: title,
      action: "Verify the responsible office before consultation",
      question: toResolve,
    }));
  }

  return [{
    id: "identify-authority",
    role: "Responsible authority to confirm",
    action: "Check the evidence first",
    question: gap ?? "Which Malaysian instrument applies to the proposal, which section governs it, and who administers that section in the relevant jurisdiction?",
  }];
}

export type ConsultationItems = ReturnType<typeof getConsultationItems>;

export default function ConsultationGuidance({ items }: { items: ConsultationItems }) {
  return (
    <section className="consultation-guidance" aria-label="Who to consult">
      <h3>Who to consult</h3>
      <p>Use the applicable instrument, section and jurisdiction to confirm the responsible office. If the official directory lists only the office, ask it to nominate a focal point.</p>
      {items.map(({ id, role, action, basis, scope, mandateUrl, contactUrl, contactLabel, question }) => (
        <details key={id} open={id === items[0].id || undefined}>
          <summary>{role}</summary>
          <dl className="review-findings">
            <dt>Next action</dt><dd>{action}</dd>
            {scope && <><dt>Scope</dt><dd>{scope}</dd></>}
            {basis && <><dt>Basis for routing</dt><dd>{basis}</dd></>}
            <dt>Question to resolve</dt><dd>{question}</dd>
          </dl>
          {mandateUrl && <p><a href={mandateUrl} target="_blank" rel="noopener noreferrer">Official mandate or guidance</a></p>}
          {contactUrl && <p><a href={contactUrl} target="_blank" rel="noopener noreferrer">{contactLabel}</a></p>}
        </details>
      ))}
      <p>Check an official document first when it can answer the question. Consult the implementing body for practice, the policy division for policy choices, and use the legal review process for treaty interpretation.</p>
    </section>
  );
}
