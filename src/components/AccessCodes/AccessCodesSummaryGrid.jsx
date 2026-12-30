import { H3B } from "../../utilities/H3";
import P12, { P12B } from "../../utilities/P12";
import styles from "./AccessCodesSummaryGrid.module.css";

function AccessCodesSummaryGrid({ summary = null, isLoading = false }) {
  if (!summary) {
    return null;
  }

  const cards = [
    {
      key: "total",
      label: "Total Issued",
      value: summary.total,
      caption: "All access codes issued under your account",
      toneClass: styles.tonePrimary,
    },
    {
      key: "active",
      label: "Active",
      value: summary.active,
      caption: "Ready for one school application",
      toneClass: styles.toneSupporting,
    },
    {
      key: "reserved",
      label: "Reserved",
      value: summary.reserved,
      caption: "Held by a pending application",
      toneClass: styles.toneSecondary,
    },
    {
      key: "redeemed",
      label: "Redeemed",
      value: summary.redeemed,
      caption: "Permanently assigned to an approved school",
      toneClass: styles.tonePrimary,
    },
    {
      key: "revoked",
      label: "Revoked",
      value: summary.revoked,
      caption: "Disabled before approval",
      toneClass: styles.toneDanger,
    },
    {
      key: "expired",
      label: "Expired",
      value: summary.expired,
      caption: "Past validity period without approval",
      toneClass: styles.toneNeutral,
    },
  ].filter((card) => typeof card.value === "number");

  if (cards.length === 0) {
    return null;
  }

  return (
    <section
      className={styles.grid}
      aria-label="Issued access code statistics"
    >
      {cards.map((card) => (
        <article key={card.key} className={styles.card}>
          <div className={styles.cardTop}>
            <P12B className={styles.cardLabel}>{card.label}</P12B>
            <span className={`${styles.toneDot} ${card.toneClass}`} aria-hidden="true" />
          </div>
          {isLoading ? (
            <div className={styles.skeletonValue} aria-hidden="true" />
          ) : (
            <H3B className={styles.cardValue}>{card.value}</H3B>
          )}
          <P12 className={styles.cardCaption}>{card.caption}</P12>
        </article>
      ))}
    </section>
  );
}

export default AccessCodesSummaryGrid;
