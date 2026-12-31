import { useEffect, useId } from "react";
import {
  formatPositionLabel,
  formatReportValue,
} from "../../api/reportsApi";
import { H4B } from "../../utilities/H4";
import P12, { P12B } from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import Button from "../shared/Button";
import styles from "./MasterSheetStudentModal.module.css";

function MasterSheetStudentModal({
  student = null,
  caWeight = "—",
  examWeight = "—",
  onClose,
}) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!student) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && typeof onClose === "function") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [student, onClose]);

  if (!student) {
    return null;
  }

  const subjectResults = Array.isArray(student.subject_results)
    ? student.subject_results
    : [];

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <P12B className={styles.eyebrow}>Master Sheet Student Ledger</P12B>
            <H4B id={titleId} className={styles.title}>
              {formatReportValue(
                student.full_name,
                `Student #${student.student_id}`
              )}
            </H4B>
            <P14 id={descriptionId} className={styles.subtitle}>
              Reg No: <strong>{formatReportValue(student.registration_number)}</strong> •{" "}
              Total: <strong>{formatReportValue(student.total_score)}</strong> •{" "}
              Average: <strong>{formatReportValue(student.final_average)}</strong> •{" "}
              Position:{" "}
              <strong>
                {formatPositionLabel(student.position, student.class_size)}
              </strong>
            </P14>
          </div>
        </div>

        <div className={styles.body}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">
                    <P12B className={styles.thText}>Subject</P12B>
                  </th>
                  <th scope="col" className={styles.numCol}>
                    <P12B className={styles.thText}>CA ({caWeight})</P12B>
                  </th>
                  <th scope="col" className={styles.numCol}>
                    <P12B className={styles.thText}>Exam ({examWeight})</P12B>
                  </th>
                  <th scope="col" className={styles.numCol}>
                    <P12B className={styles.thText}>Total</P12B>
                  </th>
                  <th scope="col" className={styles.centerCol}>
                    <P12B className={styles.thText}>Grade</P12B>
                  </th>
                  <th scope="col">
                    <P12B className={styles.thText}>Remark</P12B>
                  </th>
                </tr>
              </thead>
              <tbody>
                {subjectResults.map((sr, idx) => (
                  <tr key={`${sr.class_subject_offering_id || sr.subject_id || idx}`}>
                    <td>
                      <P14B className={styles.subjectName}>
                        {formatReportValue(sr.subject_name)}
                      </P14B>
                      {sr.subject_code && (
                        <P12 className={styles.subjectCode}>{sr.subject_code}</P12>
                      )}
                    </td>
                    {sr.is_score_missing ? (
                      <td colSpan={5} className={styles.missingCell}>
                        <P12 className={styles.missingText}>Score Missing</P12>
                      </td>
                    ) : (
                      <>
                        <td className={styles.numCol}>
                          <P12 className={styles.valText}>
                            {formatReportValue(sr.ca_score)}
                          </P12>
                        </td>
                        <td className={styles.numCol}>
                          <P12 className={styles.valText}>
                            {formatReportValue(sr.exam_score)}
                          </P12>
                        </td>
                        <td className={styles.numCol}>
                          <P14B className={styles.valBold}>
                            {formatReportValue(sr.total_score)}
                          </P14B>
                        </td>
                        <td className={styles.centerCol}>
                          <P12B className={styles.gradeText}>
                            {formatReportValue(sr.grade)}
                          </P12B>
                        </td>
                        <td>
                          <P12 className={styles.valText}>
                            {formatReportValue(sr.remark)}
                          </P12>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className={styles.footer}>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className={styles.closeBtn}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default MasterSheetStudentModal;
