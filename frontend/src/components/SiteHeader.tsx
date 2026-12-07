"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function SiteHeader() {
  const { lang, setLang, t } = useI18n();
  const online = useOnlineStatus();

  return (
    <header className="site-header">
      <div className="header-left">
        <Link className="brand" href="/">
          {t("appName")}
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/plots">{t("navPlots")}</Link>
          <Link href="/milestones">{t("navMilestones")}</Link>
          <Link href="/diagnosis">{t("navDiagnosis")}</Link>
          <Link href="/marketplace">{t("navMarketplace")}</Link>
          <Link href="/dashboard">{t("navDashboard")}</Link>
        </nav>
      </div>
      <div className="header-actions">
        <span className={`status-pill ${online ? "pill-online" : "pill-offline"}`}>
          {online ? t("statusOnline") : t("statusOffline")}
        </span>
        <div className="lang-toggle" role="group" aria-label={t("languageLabel")}>
          <button
            type="button"
            className={`lang-btn ${lang === "ms" ? "active" : ""}`}
            onClick={() => setLang("ms")}
          >
            BM
          </button>
          <button
            type="button"
            className={`lang-btn ${lang === "en" ? "active" : ""}`}
            onClick={() => setLang("en")}
          >
            EN
          </button>
        </div>
      </div>
    </header>
  );
}
