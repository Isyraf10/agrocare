"use client";

import Link from "next/link";
import { useI18n, type TranslationKey } from "@/components/I18nProvider";

const MODULES: Array<{ titleKey: TranslationKey; descKey: TranslationKey; href: string }> = [
  { titleKey: "navPlots", descKey: "homeModulePlotsDesc", href: "/plots" },
  { titleKey: "navMilestones", descKey: "homeModuleMilestonesDesc", href: "/milestones" },
  { titleKey: "navDashboard", descKey: "homeModuleDashboardDesc", href: "/dashboard" },
  { titleKey: "navDiagnosis", descKey: "homeModuleDiagnosisDesc", href: "/diagnosis" },
  { titleKey: "navMarketplace", descKey: "homeModuleMarketplaceDesc", href: "/marketplace" }
];

export default function HomePage() {
  const { t } = useI18n();

  return (
    <section>
      <h1>{t("welcome")}</h1>
      <p className="muted">{t("homeLead")}</p>
      <div className="card">
        <h2>{t("homeModulesTitle")}</h2>
        <ul className="module-list">
          {MODULES.map((mod) => (
            <li key={mod.href}>
              <Link className="module-link" href={mod.href}>
                <strong>{t(mod.titleKey)}</strong>
                <span className="muted">{t(mod.descKey)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
