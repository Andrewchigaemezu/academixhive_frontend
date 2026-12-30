import { H3B } from "../../utilities/H3";
import P12, { P12B } from "../../utilities/P12";
import { P14B } from "../../utilities/P14";
import { deriveLoadedScratchCardStats } from "../../api/scratchCardsApi";
import styles from "./ScratchCardsSummaryGrid.module.css";

function ScratchCardsSummaryGrid({
  items = [],
  page = 1,
  perPage = 50,
  isLoading = false,
}) {
  const stats = deriveLoadedScratchCardStats(items);

  const cards = [
    {
      key: "loaded",
      label: "Loaded Cards (Page)",
      value: stats.totalLoaded,
      caption: `Page ${page} (up to ${perPage} records per request)`,
      toneClass: styles.tonePrimary,
    },
    {
      key: "active",
      label: "Active Cards",
      value: stats.activeCount,
      caption: "Eligible for printing and public result checking",
      toneClass: styles.toneSupporting,
    },
    {
      key: "used",
      label: "Used / Redeemed Cards",
      value: stats.usedCount,
      caption: `${stats.unusedCount} unused in loaded set`,
      toneClass: styles.toneSecondary,
    },
    {
      key: "revoked",
      label: "Revoked Cards",
      value: stats.revokedCount,
      caption: "Disabled and blocked from result checking",
      toneClass: styles.toneDanger,
    },
    {
      key: "redemptions",
      label: "Redemptions Recorded",
      value: stats.totalRedemptions,
      caption: "Cumulative usage count across loaded cards",
      toneClass: styles.toneInfo,
    },
  ];

  return (
    <div className={styles.wrapper}>
      <section
        className={styles.grid}
        aria-label="Scratch card statistics for loaded dataset"
      >
        {cards.map((card) => (
          <article key={card.key} className={styles.card}>
            <div className={styles.cardTop}>
              <P12B className={styles.cardLabel}>{card.label}</P12B>
              <span
                className={`${styles.toneDot} ${card.toneClass}`}
                aria-hidden="true"
              />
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

      {!isLoading && stats.sessionTermGroups.length > 0 && (
        <section
          className={styles.groupSection}
          aria-label="Loaded scratch cards grouped by academic session and term"
        >
          <div className={styles.groupHeader}>
            <P14B className={styles.groupHeading}>
              Session &amp; Term Breakdown (Current Result Page)
            </P14B>
            <P12 className={styles.groupHint}>
              Derived from the {stats.totalLoaded} record
              {stats.totalLoaded === 1 ? "" : "s"} currently returned by the
              backend list endpoint.
            </P12>
          </div>

          <div className={styles.groupGrid}>
            {stats.sessionTermGroups.map((group) => (
              <article key={group.key} className={styles.groupCard}>
                <div className={styles.groupCardTop}>
                  <P14B className={styles.groupTitle}>
                    {group.session_name} • {group.term_name}
                  </P14B>
                  <span className={styles.groupTotalBadge}>
                    <P12B className={styles.groupTotalText}>
                      {group.total} card{group.total === 1 ? "" : "s"}
                    </P12B>
                  </span>
                </div>
                <div className={styles.groupStatsRow}>
                  <P12 className={styles.groupStatItem}>
                    Active: <strong>{group.active}</strong>
                  </P12>
                  <P12 className={styles.groupStatItem}>
                    Used: <strong>{group.used}</strong>
                  </P12>
                  <P12 className={styles.groupStatItem}>
                    Revoked: <strong>{group.revoked}</strong>
                  </P12>
                  <P12 className={styles.groupStatItem}>
                    Redemptions: <strong>{group.redemptions}</strong>
                  </P12>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default ScratchCardsSummaryGrid;
