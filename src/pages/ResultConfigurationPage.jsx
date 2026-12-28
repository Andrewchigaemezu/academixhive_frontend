import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  useLoaderData,
  useNavigation,
  useRevalidator,
  useSearchParams,
} from "react-router-dom";
import { normalizeApiError } from "../api/apiClient";
import {
  createGradingBand,
  createPsychomotorSkill,
  deleteGradingBand,
  deletePsychomotorSkill,
  getResultConfiguration,
  listPsychomotorSkills,
  resolveResultConfigAuthContext,
  updateAssessmentWeights,
  updateGradingBand,
  updatePsychomotorSkill,
} from "../api/resultConfigurationApi";
import store from "../app/store";
import AssessmentWeightsTab from "../components/ResultConfiguration/AssessmentWeightsTab";
import GradingBandsTab from "../components/ResultConfiguration/GradingBandsTab";
import PsychomotorSkillsTab from "../components/ResultConfiguration/PsychomotorSkillsTab";
import ResultConfigurationShell from "../components/ResultConfiguration/ResultConfigurationShell";
import FormError from "../components/shared/FormError";
import {
  selectActiveSchool,
  selectCurrentUser,
  selectUserPermissions,
  selectUserRoles,
} from "../features/auth/authSlice";
import { ensureAuthInitialized } from "../features/auth/authThunks";

function emptyResultConfigPayload(loadedSchoolId = null) {
  return {
    loadedAt: Date.now(),
    loadedSchoolId,
    resultConfig: null,
    resultConfigError: "",
    skills: [],
    skillsError: "",
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export async function loader({ request }) {
  const user = await store.dispatch(
    ensureAuthInitialized({ signal: request.signal })
  );

  if (!user) {
    return emptyResultConfigPayload();
  }

  const state = store.getState();
  const authCtx = resolveResultConfigAuthContext(
    user,
    selectUserRoles(state),
    selectUserPermissions(state),
    selectActiveSchool(state)
  );

  if (!authCtx.canAccessResultConfig || !authCtx.targetSchoolId) {
    return emptyResultConfigPayload(authCtx.targetSchoolId);
  }

  const schoolParam = authCtx.isSuperAdmin
    ? authCtx.targetSchoolId
    : undefined;

  const [configResult, skillsResult] = await Promise.all([
    authCtx.canManageResultSettings
      ? getResultConfiguration({
          schoolId: schoolParam,
          signal: request.signal,
        })
          .then((data) => ({ ok: true, data }))
          .catch((error) => ({ ok: false, error: normalizeApiError(error) }))
      : Promise.resolve(null),
    authCtx.canManagePsychomotorSkills
      ? listPsychomotorSkills({
          schoolId: schoolParam,
          signal: request.signal,
        })
          .then((data) => ({ ok: true, data }))
          .catch((error) => ({ ok: false, error: normalizeApiError(error) }))
      : Promise.resolve(null),
  ]);

  if (configResult?.error?.isCanceled || skillsResult?.error?.isCanceled) {
    return emptyResultConfigPayload(authCtx.targetSchoolId);
  }

  return {
    loadedAt: Date.now(),
    loadedSchoolId: authCtx.targetSchoolId,
    resultConfig: configResult?.ok ? configResult.data : null,
    resultConfigError:
      configResult && !configResult.ok
        ? configResult.error.message || "Unable to load result configuration."
        : "",
    skills: skillsResult?.ok ? skillsResult.data : [],
    skillsError:
      skillsResult && !skillsResult.ok
        ? skillsResult.error.message || "Unable to load psychomotor skills."
        : "",
  };
}

function resolvePermittedTab(requestedTab, authCtx) {
  const permitted = [];
  if (authCtx.canManageResultSettings) {
    permitted.push("weights", "bands");
  }
  if (authCtx.canManagePsychomotorSkills) {
    permitted.push("skills");
  }
  if (permitted.length === 0) {
    return "";
  }
  if (requestedTab && permitted.includes(requestedTab)) {
    return requestedTab;
  }
  return permitted[0];
}

export default function ResultConfigurationPage() {
  const loaderData = useLoaderData() || emptyResultConfigPayload();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const [searchParams, setSearchParams] = useSearchParams();

  const user = useSelector(selectCurrentUser);
  const roles = useSelector(selectUserRoles);
  const permissions = useSelector(selectUserPermissions);
  const activeSchool = useSelector(selectActiveSchool);

  const authContext = resolveResultConfigAuthContext(
    user,
    roles,
    permissions,
    activeSchool
  );

  const lastLoadedSchoolRef = useRef(loaderData.loadedSchoolId ?? null);
  useEffect(() => {
    if (
      authContext.isSuperAdmin &&
      authContext.targetSchoolId !== lastLoadedSchoolRef.current
    ) {
      lastLoadedSchoolRef.current = authContext.targetSchoolId;
      revalidator.revalidate();
    }
  }, [authContext.isSuperAdmin, authContext.targetSchoolId, revalidator]);

  const requestedTab = (searchParams.get("tab") || "").trim();
  const activeTab = resolvePermittedTab(requestedTab, authContext);
  const unauthorizedRequestedTab =
    Boolean(requestedTab) &&
    ["weights", "bands", "skills"].includes(requestedTab) &&
    requestedTab !== activeTab;

  const [isSavingWeights, setIsSavingWeights] = useState(false);
  const [weightsError, setWeightsError] = useState("");
  const [weightsFeedback, setWeightsFeedback] = useState(null);

  const [isMutatingBands, setIsMutatingBands] = useState(false);
  const [bandsError, setBandsError] = useState("");
  const [bandsFeedback, setBandsFeedback] = useState(null);

  const [isMutatingSkills, setIsMutatingSkills] = useState(false);
  const [skillsActionError, setSkillsActionError] = useState("");
  const [skillsFeedback, setSkillsFeedback] = useState(null);

  const schoolParam = authContext.isSuperAdmin
    ? authContext.targetSchoolId
    : undefined;

  function handleSelectTab(tabId) {
    setWeightsError("");
    setWeightsFeedback(null);
    setBandsError("");
    setBandsFeedback(null);
    setSkillsActionError("");
    setSkillsFeedback(null);

    const next = new URLSearchParams(searchParams);
    next.set("tab", tabId);
    setSearchParams(next);
  }

  async function handleSaveWeights({ ca_weight, exam_weight }) {
    if (isSavingWeights) {
      return;
    }
    setIsSavingWeights(true);
    setWeightsError("");
    setWeightsFeedback(null);

    try {
      await updateAssessmentWeights({
        schoolId: schoolParam,
        ca_weight,
        exam_weight,
      });
      setWeightsFeedback({
        variant: "success",
        title: "Assessment weights updated",
        message: `Saved CA ${ca_weight}% and Exam ${exam_weight}% (Total 100%).`,
      });
      revalidator.revalidate();
    } catch (error) {
      const norm = normalizeApiError(error);
      setWeightsError(
        norm.message || "Unable to save assessment weights."
      );
    } finally {
      setIsSavingWeights(false);
    }
  }

  async function handleCreateBand(values) {
    if (isMutatingBands) {
      return { ok: false };
    }
    setIsMutatingBands(true);
    setBandsError("");
    setBandsFeedback(null);

    try {
      await createGradingBand({
        schoolId: schoolParam,
        ...values,
      });
      setBandsFeedback({
        variant: "success",
        title: "Grading band created",
        message: `Added grade '${values.grade}' (${values.min_score}–${values.max_score}).`,
      });
      revalidator.revalidate();
      return { ok: true };
    } catch (error) {
      const norm = normalizeApiError(error);
      const msg = norm.message || "Unable to create grading band.";
      setBandsError(msg);
      return { ok: false, error: msg };
    } finally {
      setIsMutatingBands(false);
    }
  }

  async function handleUpdateBand(bandId, payload) {
    if (isMutatingBands) {
      return { ok: false };
    }
    setIsMutatingBands(true);
    setBandsError("");
    setBandsFeedback(null);

    try {
      await updateGradingBand(bandId, payload);
      setBandsFeedback({
        variant: "success",
        title: "Grading band updated",
        message: "Grading band changes saved cleanly.",
      });
      revalidator.revalidate();
      return { ok: true };
    } catch (error) {
      const norm = normalizeApiError(error);
      const msg = norm.message || "Unable to update grading band.";
      setBandsError(msg);
      return { ok: false, error: msg };
    } finally {
      setIsMutatingBands(false);
    }
  }

  async function handleDeleteBand(bandId) {
    if (isMutatingBands) {
      return { ok: false };
    }
    setIsMutatingBands(true);
    setBandsError("");
    setBandsFeedback(null);

    try {
      await deleteGradingBand(bandId);
      setBandsFeedback({
        variant: "success",
        title: "Grading band deleted",
        message: "Grading band removed and display orders normalized.",
      });
      revalidator.revalidate();
      return { ok: true };
    } catch (error) {
      const norm = normalizeApiError(error);
      const msg = norm.message || "Unable to delete grading band.";
      setBandsError(msg);
      return { ok: false, error: msg };
    } finally {
      setIsMutatingBands(false);
    }
  }

  async function handleCreateSkill(values) {
    if (isMutatingSkills) {
      return { ok: false };
    }
    setIsMutatingSkills(true);
    setSkillsActionError("");
    setSkillsFeedback(null);

    try {
      await createPsychomotorSkill({
        schoolId: schoolParam,
        ...values,
      });
      setSkillsFeedback({
        variant: "success",
        title: "Psychomotor skill added",
        message: `Added skill '${values.name}'.`,
      });
      revalidator.revalidate();
      return { ok: true };
    } catch (error) {
      const norm = normalizeApiError(error);
      const msg = norm.message || "Unable to create psychomotor skill.";
      setSkillsActionError(msg);
      return { ok: false, error: msg };
    } finally {
      setIsMutatingSkills(false);
    }
  }

  async function handleUpdateSkill(skillId, payload) {
    if (isMutatingSkills) {
      return { ok: false };
    }
    setIsMutatingSkills(true);
    setSkillsActionError("");
    setSkillsFeedback(null);

    try {
      await updatePsychomotorSkill(skillId, payload);
      setSkillsFeedback({
        variant: "success",
        title: "Psychomotor skill updated",
        message: "Psychomotor skill updated successfully.",
      });
      revalidator.revalidate();
      return { ok: true };
    } catch (error) {
      const norm = normalizeApiError(error);
      const msg = norm.message || "Unable to update psychomotor skill.";
      setSkillsActionError(msg);
      return { ok: false, error: msg };
    } finally {
      setIsMutatingSkills(false);
    }
  }

  async function handleDeleteSkill(skillId) {
    if (isMutatingSkills) {
      return { ok: false };
    }
    setIsMutatingSkills(true);
    setSkillsActionError("");
    setSkillsFeedback(null);

    try {
      await deletePsychomotorSkill(skillId);
      setSkillsFeedback({
        variant: "success",
        title: "Psychomotor skill deleted",
        message: "Psychomotor skill removed successfully.",
      });
      revalidator.revalidate();
      return { ok: true };
    } catch (error) {
      const norm = normalizeApiError(error);
      const msg = norm.message || "Unable to delete psychomotor skill.";
      setSkillsActionError(msg);
      return { ok: false, error: msg };
    } finally {
      setIsMutatingSkills(false);
    }
  }

  const isRouteLoading =
    navigation.state === "loading" &&
    navigation.location?.pathname === "/dashboard/result-configuration";
  const isRefreshing = revalidator.state === "loading";

  return (
    <ResultConfigurationShell
      authContext={authContext}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
    >
      {unauthorizedRequestedTab && (
        <FormError
          variant="warning"
          title="Section restricted"
          message="You do not have permission for the requested configuration tab. Showing an authorized section instead."
        />
      )}

      {activeTab === "weights" && authContext.canManageResultSettings && (
        <AssessmentWeightsTab
          key={`weights:${loaderData.loadedSchoolId ?? "none"}:${loaderData.loadedAt}`}
          config={loaderData.resultConfig}
          isLoading={isRouteLoading}
          loadError={loaderData.resultConfigError}
          isSaving={isSavingWeights}
          saveError={weightsError}
          saveFeedback={weightsFeedback}
          onRetry={() => revalidator.revalidate()}
          onSaveWeights={handleSaveWeights}
        />
      )}

      {activeTab === "bands" && authContext.canManageResultSettings && (
        <GradingBandsTab
          bands={loaderData.resultConfig?.grading_bands || []}
          isLoading={isRouteLoading}
          isRefreshing={isRefreshing}
          loadError={loaderData.resultConfigError}
          isMutating={isMutatingBands}
          actionError={bandsError}
          feedback={bandsFeedback}
          onRetry={() => revalidator.revalidate()}
          onCreateBand={handleCreateBand}
          onUpdateBand={handleUpdateBand}
          onDeleteBand={handleDeleteBand}
        />
      )}

      {activeTab === "skills" && authContext.canManagePsychomotorSkills && (
        <PsychomotorSkillsTab
          skills={loaderData.skills || []}
          isLoading={isRouteLoading}
          loadError={loaderData.skillsError}
          isMutating={isMutatingSkills}
          actionError={skillsActionError}
          feedback={skillsFeedback}
          onRetry={() => revalidator.revalidate()}
          onCreateSkill={handleCreateSkill}
          onUpdateSkill={handleUpdateSkill}
          onDeleteSkill={handleDeleteSkill}
        />
      )}
    </ResultConfigurationShell>
  );
}
