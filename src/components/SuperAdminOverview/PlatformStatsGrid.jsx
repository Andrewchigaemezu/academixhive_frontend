import { H3B } from "../../utilities/H3";
import { P12B } from "../../utilities/P12";
import P14 from "../../utilities/P14";
import styles from "./PlatformStatsGrid.module.css";

function StatIcon({ kind }) {
  switch (kind) {
    case "total":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 21v-6h6v6" />
        </svg>
      );
    case "active":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "inactive":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9 9h.01M15 9h.01" />
          <path d="M8 15h8" />
        </svg>
      );
    case "pending":
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="12" x2="12" y2="16" />
          <line x1="12" y1="18" x2="12.01" y2="18" />
        </svg>
      );
  }
}

function PlatformStatsGrid({
  totalSchools = 0,
  activeSchools = 0,
  inactiveSchools = 0,
  pendingApplicationsTotal = null,
  schoolsAvailable = true,
  isPendingAvailable = true,
  isLoading = false,
}) {
  const cards = [
    {
      id: "total",
      label: "Total Schools",
      value: schoolsAvailable ? totalSchools : "—",
      caption: schoolsAvailable ? "Registered tenants owned on platform" : "Unable to load schools",
      toneClass: styles.tonePrimary,
    },
    {
      id: "active",
      label: "Active Schools",
      value: schoolsAvailable ? activeSchools : "—",
      caption: schoolsAvailable ? "Currently enabled for portal access" : "Unable to load status",
      toneClass: styles.toneSupporting,
    },
    {
      id: "inactive",
      label: "Inactive Schools",
      value: schoolsAvailable ? inactiveSchools : "—",
      caption: schoolsAvailable ? "Currently deactivated tenants" : "Unable to load status",
      toneClass: styles.toneDanger,
    },
    {
      id: "pending",
      label: "Pending Applications",
      value:
        isPendingAvailable && typeof pendingApplicationsTotal === "number"
          ? pendingApplicationsTotal
          : "—",
      caption: isPendingAvailable
        ? "Awaiting Super Admin review"
        : "Application count unavailable",
      toneClass: styles.toneSecondary,
    },
  ];

  return (
    <section aria-label="Platform statistics">
      <div className={styles.grid}>
        {cards.map((card) => (
          <article key={card.id} className={styles.card}>
            <div className={styles.cardTop}>
              <P12B className={styles.cardLabel}>{card.label}</P12B>
              <span className={`${styles.iconBox} ${card.toneClass}`}>
                <StatIcon kind={card.id} />
              </span>
            </div>

            {isLoading ? (
              <div className={styles.skeletonValue} aria-hidden="true" />
            ) : (
              <H3B className={styles.cardValue}>{card.value}</H3B>
            )}

            <P14 className={styles.cardCaption}>{card.caption}</P14>
          </article>
        ))}
      </div>
    </section>
  );
}

export default PlatformStatsGrid;
