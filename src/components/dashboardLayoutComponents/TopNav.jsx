import { useEffect, useRef, useState } from "react";
import P12 from "../../utilities/P12";
import P14, { P14B } from "../../utilities/P14";
import styles from "./TopNav.module.css";

function getInitials(name) {
  if (!name || typeof name !== "string") {
    return "AH";
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "AH";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function TopNav({
  isMobileDrawerOpen,
  onToggleMobileDrawer,
  user = null,
  activeSchool = null,
  canSelectSchool = false,
  schools = [],
  schoolsLoading = false,
  schoolsError = "",
  onLoadSchools = null,
  onSelectSchool = null,
  onClearSchool = null,
  onLogout = null,
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSchoolMenuOpen, setIsSchoolMenuOpen] = useState(false);
  const profileRef = useRef(null);
  const notificationsRef = useRef(null);
  const schoolMenuRef = useRef(null);

  const displayName = user?.fullName || user?.full_name || "Account User";
  const displayEmail = user?.email || "";
  const displayRole =
    user?.activeRole ||
    (Array.isArray(user?.roles) && user.roles[0]) ||
    "Portal Member";
  const initials = getInitials(user?.fullName || user?.full_name);

  const resolvedSchool = activeSchool || user?.school || null;
  const isSchoolInactive =
    resolvedSchool !== null && resolvedSchool.is_active === false;

  useEffect(() => {
    function handleOutsideClick(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setIsNotificationsOpen(false);
      }
      if (
        schoolMenuRef.current &&
        !schoolMenuRef.current.contains(event.target)
      ) {
        setIsSchoolMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsProfileOpen(false);
        setIsNotificationsOpen(false);
        setIsSchoolMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleToggleSchoolMenu() {
    const nextOpen = !isSchoolMenuOpen;
    setIsSchoolMenuOpen(nextOpen);
    setIsNotificationsOpen(false);
    setIsProfileOpen(false);

    if (nextOpen && typeof onLoadSchools === "function") {
      onLoadSchools();
    }
  }

  return (
    <header className={styles.topNav}>
      <div className={styles.leftGroup}>
        <div className={styles.schoolContextAnchor} ref={schoolMenuRef}>
          <div className={styles.workspaceContext}>
            <div className={styles.contextText}>
              <P14B className={styles.contextTitle}>
                {resolvedSchool ? resolvedSchool.name : "No School Selected"}
              </P14B>
              <P12 className={styles.contextSubtitle}>
                {resolvedSchool
                  ? isSchoolInactive
                    ? "School Deactivated"
                    : canSelectSchool
                      ? "Active School Context"
                      : "My School"
                  : "Platform Scope"}
              </P12>
            </div>
          </div>

          {(!resolvedSchool || canSelectSchool) && (
            <button
              type="button"
              className={
                resolvedSchool ? styles.switchSchoolButton : styles.selectSchoolButton
              }
              onClick={handleToggleSchoolMenu}
              aria-expanded={isSchoolMenuOpen}
              aria-haspopup="menu"
            >
              {resolvedSchool ? "Switch School" : "Select School"}
            </button>
          )}

          {isSchoolMenuOpen && (
            <div
              className={styles.schoolDropdown}
              role="menu"
              aria-label="Active school selector"
            >
              <div className={styles.popoverHeader}>
                <P14B className={styles.text14}>Select Active School</P14B>
                {canSelectSchool && (
                  <span className={styles.badge}>
                    {schools.length} {schools.length === 1 ? "School" : "Schools"}
                  </span>
                )}
              </div>

              <div className={styles.schoolMenuBody}>
                {!canSelectSchool ? (
                  <P12 className={styles.text13Muted}>
                    No school is assigned to this account yet.
                  </P12>
                ) : schoolsLoading ? (
                  <P12 className={styles.text13Muted}>Loading schools...</P12>
                ) : schoolsError ? (
                  <P12 className={styles.logoutText}>{schoolsError}</P12>
                ) : schools.length === 0 ? (
                  <P12 className={styles.text13Muted}>
                    No schools available for this account.
                  </P12>
                ) : (
                  schools.map((school) => {
                    const isSelected = resolvedSchool?.id === school.id;
                    return (
                      <button
                        key={school.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isSelected}
                        className={`${styles.schoolOption} ${
                          isSelected ? styles.schoolOptionActive : ""
                        }`}
                        onClick={() => {
                          if (typeof onSelectSchool === "function") {
                            onSelectSchool(school);
                          }
                          setIsSchoolMenuOpen(false);
                        }}
                      >
                        <div className={styles.schoolOptionText}>
                          <P14B className={styles.schoolOptionName}>
                            {school.name}
                          </P14B>
                          <P12 className={styles.text12Muted}>
                            {school.is_active ? "Active" : "Inactive"}
                          </P12>
                        </div>
                        {isSelected && (
                          <span className={styles.selectedTag}>Selected</span>
                        )}
                      </button>
                    );
                  })
                )}

                {resolvedSchool && canSelectSchool && (
                  <>
                    <div className={styles.dropdownDivider} />
                    <button
                      type="button"
                      role="menuitem"
                      className={styles.dropdownItem}
                      onClick={() => {
                        if (typeof onClearSchool === "function") {
                          onClearSchool();
                        }
                        setIsSchoolMenuOpen(false);
                      }}
                    >
                      <P14 className={styles.text14}>Clear Active School</P14>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={styles.rightGroup}>
        <div className={styles.dropdownAnchor} ref={notificationsRef}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => {
              setIsNotificationsOpen((prev) => !prev);
              setIsProfileOpen(false);
              setIsSchoolMenuOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={isNotificationsOpen}
            aria-haspopup="true"
          >
            <svg
              className={styles.bellIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span className={styles.notificationDot} aria-hidden="true" />
          </button>

          {isNotificationsOpen && (
            <div
              className={styles.popoverPanel}
              role="region"
              aria-label="Notifications panel"
            >
              <div className={styles.popoverHeader}>
                <P14B className={styles.text14}>Notifications</P14B>
                <span className={styles.badge}>Placeholder</span>
              </div>
              <div className={styles.popoverBody}>
                <P12 className={styles.text13Muted}>
                  Page-independent notification alerts will appear here once
                  connected.
                </P12>
              </div>
            </div>
          )}
        </div>

        <div className={styles.dropdownAnchor} ref={profileRef}>
          <button
            type="button"
            className={styles.profileTrigger}
            onClick={() => {
              setIsProfileOpen((prev) => !prev);
              setIsNotificationsOpen(false);
              setIsSchoolMenuOpen(false);
            }}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            aria-label="Account menu"
            title={displayEmail ? `${displayName} (${displayEmail})` : displayName}
          >
            <span className={styles.avatar} aria-hidden="true">
              {initials}
            </span>
            <span className={styles.userInfo}>
              <P14B className={styles.userName}>{displayName}</P14B>
              <P12 className={styles.userRole}>{displayRole}</P12>
            </span>
            <svg
              className={`${styles.chevronIcon} ${isProfileOpen ? styles.chevronOpen : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {isProfileOpen && (
            <div className={styles.dropdownMenu} role="menu" aria-label="User actions">
              <div className={styles.dropdownHeader}>
                <P14B className={styles.text14}>{displayName}</P14B>
                {displayEmail && (
                  <P12 className={styles.text12Muted}>{displayEmail}</P12>
                )}
                <P12 className={styles.text12Muted}>{displayRole}</P12>
              </div>
              <div className={styles.dropdownDivider} />
              <button
                type="button"
                role="menuitem"
                className={styles.dropdownItem}
                onClick={() => setIsProfileOpen(false)}
              >
                <P14 className={styles.text14}>My Profile</P14>
              </button>
              <button
                type="button"
                role="menuitem"
                className={styles.dropdownItem}
                onClick={() => setIsProfileOpen(false)}
              >
                <P14 className={styles.text14}>Account Settings</P14>
              </button>
              <div className={styles.dropdownDivider} />
              <button
                type="button"
                role="menuitem"
                className={`${styles.dropdownItem} ${styles.logoutItem}`}
                onClick={() => {
                  setIsProfileOpen(false);
                  if (typeof onLogout === "function") {
                    onLogout();
                  }
                }}
              >
                <P14 className={styles.logoutText}>Logout</P14>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className={styles.mobileMenuButton}
          onClick={onToggleMobileDrawer}
          aria-label={
            isMobileDrawerOpen
              ? "Close navigation drawer"
              : "Open navigation drawer"
          }
          aria-expanded={isMobileDrawerOpen}
        >
          <svg
            className={styles.toggleIcon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </div>
    </header>
  );
}

export default TopNav;
