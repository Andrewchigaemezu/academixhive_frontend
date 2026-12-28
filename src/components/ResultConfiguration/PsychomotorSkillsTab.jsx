import { useMemo, useState } from "react";
import {
  PSYCHOMOTOR_RATING_SCALE,
  REFERENCE_PSYCHOMOTOR_SKILLS,
} from "../../api/resultConfigurationApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import ConfirmDialog from "../shared/ConfirmDialog";
import FormError from "../shared/FormError";
import PsychomotorSkillModal from "./PsychomotorSkillModal";
import styles from "./PsychomotorSkillsTab.module.css";

function PsychomotorSkillsTab({
  skills = [],
  isLoading = false,
  loadError = "",
  isMutating = false,
  actionError = "",
  feedback = null,
  onRetry,
  onCreateSkill,
  onUpdateSkill,
  onDeleteSkill,
}) {
  const safeSkills = useMemo(
    () => (Array.isArray(skills) ? skills : []),
    [skills]
  );

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalState, setModalState] = useState(null);
  const [modalError, setModalError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredSkills = useMemo(() => {
    if (statusFilter === "ACTIVE") {
      return safeSkills.filter((s) => s.is_active !== false);
    }
    if (statusFilter === "INACTIVE") {
      return safeSkills.filter((s) => s.is_active === false);
    }
    return safeSkills;
  }, [safeSkills, statusFilter]);

  const activeCount = useMemo(
    () => safeSkills.filter((s) => s.is_active !== false).length,
    [safeSkills]
  );

  async function handleModalSubmit(values) {
    setModalError("");
    if (modalState?.mode === "edit" && modalState.skill?.id) {
      const result = await onUpdateSkill?.(modalState.skill.id, values);
      if (result?.ok) {
        setModalState(null);
      } else if (result?.error) {
        setModalError(result.error);
      }
      return;
    }

    const result = await onCreateSkill?.(values);
    if (result?.ok) {
      setModalState(null);
    } else if (result?.error) {
      setModalError(result.error);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget?.id || isMutating) {
      return;
    }
    const result = await onDeleteSkill?.(deleteTarget.id);
    if (result?.ok) {
      setDeleteTarget(null);
    } else {
      setDeleteTarget(null);
    }
  }

  return (
    <section
      id="result-config-panel-skills"
      role="tabpanel"
      aria-labelledby="result-config-tab-skills"
      className={styles.card}
    >
      <div className={styles.headerRow}>
        <div className={styles.headerCopy}>
          <H4B className={styles.title}>Psychomotor Skill Catalog</H4B>
          <P14 className={styles.subtitle}>
            Define active and inactive skills assessed by form teachers in the
            student psychomotor evaluation workflow.
          </P14>
        </div>

        <div className={styles.headerActions}>
          <Button
            type="button"
            variant="primary"
            disabled={isLoading || isMutating || Boolean(loadError)}
            onClick={() => {
              setModalError("");
              setModalState({ mode: "create", skill: null });
            }}
            className={styles.primaryBtn}
          >
            + Add Skill
          </Button>
        </div>
      </div>

      <div className={styles.contextGrid}>
        <div className={styles.scaleCard}>
          <P12B className={styles.scaleTitle}>
            Standard Psychomotor Rating Scale (Read-Only Reference)
          </P12B>
          <div className={styles.scaleItems}>
            {PSYCHOMOTOR_RATING_SCALE.map((item) => (
              <span key={item.rating} className={styles.scalePill}>
                <P12B className={styles.scaleNum}>{item.rating}</P12B>
                <P12 className={styles.scaleLabel}>{item.label}</P12>
              </span>
            ))}
          </div>
        </div>

        <div className={styles.exampleCard}>
          <P12B className={styles.exampleTitle}>
            Common Examples (Visual Guide Only)
          </P12B>
          <P12 className={styles.exampleBody}>
            {REFERENCE_PSYCHOMOTOR_SKILLS.join(" • ")}
          </P12>
        </div>
      </div>

      {feedback?.message && (
        <FormError
          variant={feedback.variant || "success"}
          title={feedback.title}
          message={feedback.message}
        />
      )}

      {actionError && (
        <FormError
          variant="error"
          title="Psychomotor skill update failed"
          message={actionError}
        />
      )}

      {!isLoading && !loadError && safeSkills.length > 0 && (
        <div className={styles.filterBar}>
          <P12 className={styles.countText}>
            {`${safeSkills.length} total skill(s) • ${activeCount} active`}
          </P12>

          <div className={styles.filterGroup} role="group" aria-label="Filter skills by status">
            {[
              { id: "ALL", label: "All" },
              { id: "ACTIVE", label: "Active" },
              { id: "INACTIVE", label: "Inactive" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`${styles.filterBtn} ${
                  statusFilter === opt.id ? styles.filterBtnActive : ""
                }`}
              >
                <P12B className={styles.filterBtnText}>{opt.label}</P12B>
              </button>
            ))}
          </div>
        </div>
      )}

      {loadError ? (
        <div className={styles.errorStack}>
          <FormError
            variant="error"
            title="Unable to load psychomotor skills"
            message={loadError}
          />
          {typeof onRetry === "function" && (
            <div>
              <Button
                type="button"
                variant="secondary"
                onClick={onRetry}
                className={styles.smallBtn}
              >
                Retry
              </Button>
            </div>
          )}
        </div>
      ) : isLoading ? (
        <div className={styles.skeletonList} aria-label="Loading psychomotor skills">
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
          <div className={styles.skeletonRow} />
        </div>
      ) : safeSkills.length === 0 ? (
        <div className={styles.emptyBox}>
          <H4B className={styles.emptyTitle}>No Psychomotor Skills Configured</H4B>
          <P14 className={styles.emptyBody}>
            No skills have been added for this school yet. Add skills that form
            teachers should evaluate.
          </P14>
          <div className={styles.emptyAction}>
            <Button
              type="button"
              variant="primary"
              disabled={isMutating}
              onClick={() => {
                setModalError("");
                setModalState({ mode: "create", skill: null });
              }}
              className={styles.primaryBtn}
            >
              Add First Skill
            </Button>
          </div>
        </div>
      ) : filteredSkills.length === 0 ? (
        <div className={styles.emptyBox}>
          <P14B className={styles.emptyTitle}>No skills match this filter</P14B>
          <P14 className={styles.emptyBody}>
            Try switching the status filter above to view all configured skills.
          </P14>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  <P12B className={styles.thLabel}>Skill Name</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Status</P12B>
                </th>
                <th scope="col">
                  <P12B className={styles.thLabel}>Actions</P12B>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredSkills.map((skill) => {
                const isActive = skill.is_active !== false;
                return (
                  <tr key={skill.id} className={styles.row}>
                    <td>
                      <P14B className={styles.skillName}>{skill.name}</P14B>
                    </td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          isActive ? styles.statusActive : styles.statusInactive
                        }`}
                      >
                        <P12B className={styles.statusBadgeText}>
                          {isActive ? "Active" : "Inactive"}
                        </P12B>
                      </span>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isMutating}
                          onClick={() => {
                            setModalError("");
                            setModalState({ mode: "edit", skill });
                          }}
                          className={styles.smallBtn}
                        >
                          Rename / Edit
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isMutating}
                          onClick={() =>
                            onUpdateSkill?.(skill.id, { is_active: !isActive })
                          }
                          className={styles.smallBtn}
                        >
                          {isActive ? "Deactivate" : "Activate"}
                        </Button>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => setDeleteTarget(skill)}
                          className={styles.deleteBtn}
                        >
                          <P12B className={styles.deleteBtnText}>Delete</P12B>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PsychomotorSkillModal
        key={
          modalState
            ? `${modalState.mode}:${modalState.skill?.id ?? "new"}`
            : "closed"
        }
        isOpen={Boolean(modalState)}
        skill={modalState?.skill || null}
        existingSkills={safeSkills}
        isSubmitting={isMutating}
        submitError={modalError}
        onSubmit={handleModalSubmit}
        onClose={() => {
          if (!isMutating) {
            setModalError("");
            setModalState(null);
          }
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Delete Skill "${deleteTarget?.name || ""}"`}
        message={`Are you sure you want to delete "${deleteTarget?.name || ""}"? If student psychomotor evaluations already reference this skill, deletion will be blocked by the server and you can deactivate it instead.`}
        confirmLabel="Delete Skill"
        confirmVariant="danger"
        isSubmitting={isMutating}
        loadingText="Deleting..."
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isMutating) {
            setDeleteTarget(null);
          }
        }}
      />
    </section>
  );
}

export default PsychomotorSkillsTab;
