"use client";

import { useI18n } from "@/components/I18nProvider";

export default function MarketplacePage() {
  const { t } = useI18n();
  return (
    <section>
      <h1>{t("marketplaceTitle")}</h1>
      <p className="muted">{t("marketplaceDesc")}</p>
    </section>
  );
}
