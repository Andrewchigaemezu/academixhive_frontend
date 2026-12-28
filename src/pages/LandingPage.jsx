import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import AudienceSection from "../components/Landing/AudienceSection";
import FeatureSection from "../components/Landing/FeatureSection";
import HeroSection from "../components/Landing/HeroSection";
import HowItWorks from "../components/Landing/HowItWorks";
import LandingCTA from "../components/Landing/LandingCTA";
import PlatformOverview from "../components/Landing/PlatformOverview";
import TrustValueSection from "../components/Landing/TrustValueSection";

export default function LandingPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      return;
    }
    const targetId = hash.replace(/^#/, "");
    if (!targetId) {
      return;
    }
    const el = document.getElementById(targetId);
    if (!el) {
      return;
    }
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [hash]);

  return (
    <>
      <HeroSection />
      <TrustValueSection />
      <PlatformOverview />
      <FeatureSection />
      <HowItWorks />
      <AudienceSection />
      <LandingCTA />
    </>
  );
}
