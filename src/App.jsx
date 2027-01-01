import { Provider } from "react-redux";
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";
import store from "./app/store";
import AcademicClassesPage, {
  loader as academicClassesLoader,
} from "./pages/AcademicClassesPage";
import AcademicSessionsPage, {
  loader as academicSessionsLoader,
} from "./pages/AcademicSessionsPage";
import AcademicSetupIndexPage, {
  loader as academicSetupIndexLoader,
} from "./pages/AcademicSetupIndexPage";
import AcademicSubjectsPage, {
  loader as academicSubjectsLoader,
} from "./pages/AcademicSubjectsPage";
import AcademicTermsPage, {
  loader as academicTermsLoader,
} from "./pages/AcademicTermsPage";
import AccessCodesPage, {
  loader as accessCodesLoader,
} from "./pages/AccessCodesPage";
import ChangePasswordPage, {
  loader as changePasswordLoader,
} from "./pages/ChangePasswordPage";
import DashboardLayoutPage, {
  loader as dashboardLoader,
} from "./pages/DashboardLayoutPage";
import FormTeacherAssignmentsPage, {
  loader as formTeacherAssignmentsLoader,
} from "./pages/FormTeacherAssignmentsPage";
import FormTeacherClassDetailsPage, {
  loader as formTeacherClassDetailsLoader,
} from "./pages/FormTeacherClassDetailsPage";
import FormTeacherRegisterStudentPage, {
  loader as formTeacherRegisterStudentLoader,
} from "./pages/FormTeacherRegisterStudentPage";
import MyClassesPage, {
  loader as myClassesLoader,
} from "./pages/MyClassesPage";
import ForgotPasswordPage, {
  loader as forgotPasswordLoader,
} from "./pages/ForgotPasswordPage";
import LandingPage from "./pages/LandingPage";
import LoginPage, { loader as loginLoader } from "./pages/LoginPage";
import MyTeachingAssignmentsPage, {
  loader as myTeachingAssignmentsLoader,
} from "./pages/MyTeachingAssignmentsPage";
import PublicLayout from "./pages/PublicLayout";
import PublicSchoolApplicationPage from "./pages/PublicSchoolApplicationPage";
import RegisterStudentPage, {
  loader as registerStudentLoader,
} from "./pages/RegisterStudentPage";
import ResetPasswordPage, {
  loader as resetPasswordLoader,
} from "./pages/ResetPasswordPage";
import ResultConfigurationPage, {
  loader as resultConfigurationLoader,
} from "./pages/ResultConfigurationPage";
import ResultsPage, {
  loader as resultsLoader,
} from "./pages/ResultsPage";
import BroadsheetPage, {
  loader as broadsheetLoader,
} from "./pages/BroadsheetPage";
import MasterSheetPage, {
  loader as masterSheetLoader,
} from "./pages/MasterSheetPage";
import SchoolApplicationDetailsPage, {
  loader as schoolApplicationDetailsLoader,
} from "./pages/SchoolApplicationDetailsPage";
import SchoolApplicationsPage, {
  loader as schoolApplicationsLoader,
} from "./pages/SchoolApplicationsPage";
import SchoolDetailsPage, {
  loader as schoolDetailsLoader,
} from "./pages/SchoolDetailsPage";
import ScratchCardsPage, {
  loader as scratchCardsLoader,
} from "./pages/ScratchCardsPage";
import ScoreEntryControlPage, {
  loader as scoreEntryControlLoader,
} from "./pages/ScoreEntryControlPage";
import ScoreHistoryPage, {
  loader as scoreHistoryLoader,
} from "./pages/ScoreHistoryPage";
import ScoreSheetPage, {
  loader as scoreSheetLoader,
} from "./pages/ScoreSheetPage";
import SubjectOfferingPage, {
  loader as subjectOfferingLoader,
} from "./pages/SubjectOfferingPage";
import AddStaffPage, { loader as addStaffLoader } from "./pages/AddStaffPage";
import SchoolDirectoryPage, {
  loader as schoolDirectoryLoader,
} from "./pages/SchoolDirectoryPage";
import StaffDirectoryPage, {
  loader as staffDirectoryLoader,
} from "./pages/StaffDirectoryPage";
import StaffProfilePage, {
  loader as staffProfileLoader,
} from "./pages/StaffProfilePage";
import StudentDirectoryPage, {
  loader as studentDirectoryLoader,
} from "./pages/StudentDirectoryPage";
import StudentProfilePage, {
  loader as studentProfileLoader,
} from "./pages/StudentProfilePage";
import StudentTransfersPage, {
  loader as studentTransfersLoader,
} from "./pages/StudentTransfersPage";
import SubjectTeacherAssignmentsPage, {
  loader as subjectTeacherAssignmentsLoader,
} from "./pages/SubjectTeacherAssignmentsPage";
import DashboardOverviewPage, {
  loader as dashboardOverviewLoader,
} from "./pages/DashboardOverviewPage";
import TeacherAssignmentOverviewPage, {
  loader as teacherAssignmentOverviewLoader,
} from "./pages/TeacherAssignmentOverviewPage";
import "./App.css";

const router = createBrowserRouter([
  // Public website (never inherits DashboardLayoutPage)
  {
    path: "/",
    element: <PublicLayout />,
    children: [
      // Pending public pages:
      // { index: true, element: <LandingPage /> },
      // { path: "about", element: <AboutPage /> },
      {
        index: true,
        element: <LandingPage />,
      },
      {
        path: "apply",
        element: <PublicSchoolApplicationPage />,
      },
    ],
  },

  // Authentication routes (outside DashboardLayoutPage)
  {
    path: "/login",
    element: <LoginPage />,
    loader: loginLoader,
  },
  {
    path: "/forgot-password",
    element: <ForgotPasswordPage />,
    loader: forgotPasswordLoader,
  },
  {
    path: "/reset-password",
    element: <ResetPasswordPage />,
    loader: resetPasswordLoader,
  },
  {
    path: "/change-password",
    element: <ChangePasswordPage />,
    loader: changePasswordLoader,
  },

  // Pending standalone result-checking route (outside DashboardLayoutPage):
  // { path: "/check-results", element: <ResultCheckingPage /> },

  // Shared authenticated dashboard shell
  {
    path: "/dashboard",
    element: <DashboardLayoutPage />,
    loader: dashboardLoader,
    children: [
      // Pending dashboard child pages:
      // { index: true, element: <DashboardHomePage /> },
      // { path: "students", element: <StudentsPage /> },
      // { path: "teachers", element: <TeachersPage /> },
      // { path: "classes", element: <ClassesPage /> },
      // { path: "attendance", element: <AttendancePage /> },
      // { path: "results", element: <ResultsPage /> },
      // { path: "finance", element: <FinancePage /> },
      // { path: "settings", element: <SettingsPage /> },
      {
        index: true,
        element: <DashboardOverviewPage />,
        loader: dashboardOverviewLoader,
      },
      {
        path: "schools",
        element: <SchoolDirectoryPage />,
        loader: schoolDirectoryLoader,
      },
      {
        path: "schools/:schoolId",
        element: <SchoolDetailsPage />,
        loader: schoolDetailsLoader,
      },
      {
        path: "applications",
        element: <SchoolApplicationsPage />,
        loader: schoolApplicationsLoader,
      },
      {
        path: "applications/:applicationId",
        element: <SchoolApplicationDetailsPage />,
        loader: schoolApplicationDetailsLoader,
      },
      {
        path: "access-codes",
        element: <AccessCodesPage />,
        loader: accessCodesLoader,
      },
      {
        path: "scratch-cards",
        element: <ScratchCardsPage />,
        loader: scratchCardsLoader,
      },
      {
        path: "students",
        children: [
          {
            index: true,
            element: <StudentDirectoryPage />,
            loader: studentDirectoryLoader,
          },
          {
            path: "new",
            element: <RegisterStudentPage />,
            loader: registerStudentLoader,
          },
          {
            path: "transfers",
            element: <StudentTransfersPage />,
            loader: studentTransfersLoader,
          },
          {
            path: ":id",
            element: <StudentProfilePage />,
            loader: studentProfileLoader,
          },
        ],
      },
      {
        path: "staff",
        children: [
          {
            index: true,
            element: <StaffDirectoryPage />,
            loader: staffDirectoryLoader,
          },
          {
            path: "new",
            element: <AddStaffPage />,
            loader: addStaffLoader,
          },
          {
            path: ":id",
            element: <StaffProfilePage />,
            loader: staffProfileLoader,
          },
        ],
      },
      {
        path: "teacher-assignments",
        children: [
          {
            index: true,
            element: <TeacherAssignmentOverviewPage />,
            loader: teacherAssignmentOverviewLoader,
          },
          {
            path: "form-teachers",
            element: <FormTeacherAssignmentsPage />,
            loader: formTeacherAssignmentsLoader,
          },
          {
            path: "subject-teachers",
            element: <SubjectTeacherAssignmentsPage />,
            loader: subjectTeacherAssignmentsLoader,
          },
        ],
      },
      {
        path: "my-assignments",
        element: <MyTeachingAssignmentsPage />,
        loader: myTeachingAssignmentsLoader,
      },
      {
        path: "my-classes",
        children: [
          {
            index: true,
            element: <MyClassesPage />,
            loader: myClassesLoader,
          },
          {
            path: ":assignmentId",
            element: <FormTeacherClassDetailsPage />,
            loader: formTeacherClassDetailsLoader,
          },
          {
            path: ":assignmentId/register",
            element: <FormTeacherRegisterStudentPage />,
            loader: formTeacherRegisterStudentLoader,
          },
        ],
      },
      {
        path: "academic",
        children: [
          {
            index: true,
            element: <AcademicSetupIndexPage />,
            loader: academicSetupIndexLoader,
          },
          {
            path: "sessions",
            element: <AcademicSessionsPage />,
            loader: academicSessionsLoader,
          },
          {
            path: "terms",
            element: <AcademicTermsPage />,
            loader: academicTermsLoader,
          },
          {
            path: "classes",
            element: <AcademicClassesPage />,
            loader: academicClassesLoader,
          },
          {
            path: "subjects",
            element: <AcademicSubjectsPage />,
            loader: academicSubjectsLoader,
          },
          {
            path: "subject-offerings",
            element: <SubjectOfferingPage />,
            loader: subjectOfferingLoader,
          },
        ],
      },
      {
        path: "scores",
        children: [
          {
            index: true,
            element: <ScoreSheetPage />,
            loader: scoreSheetLoader,
          },
          {
            path: "control",
            element: <ScoreEntryControlPage />,
            loader: scoreEntryControlLoader,
          },
          {
            path: ":scoreId/history",
            element: <ScoreHistoryPage />,
            loader: scoreHistoryLoader,
          },
        ],
      },
      {
        path: "result-configuration",
        element: <ResultConfigurationPage />,
        loader: resultConfigurationLoader,
      },
      {
        path: "results",
        element: <ResultsPage />,
        loader: resultsLoader,
      },
      {
        path: "broadsheet",
        element: <BroadsheetPage />,
        loader: broadsheetLoader,
      },
      {
        path: "mastersheet",
        element: <MasterSheetPage />,
        loader: masterSheetLoader,
      },
      {
        path: "*",
        element: null,
      },
    ],
  },
]);

function App() {
  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}

export default App;
