"use client";

import { useI18n } from "@/components/I18nProvider";

export default function DiagnosisPage() {
  const { t } = useI18n();
  return (
    <section>
      <h1>{t("diagnosisTitle")}</h1>
      <p className="muted">{t("diagnosisDesc")}</p>
    </section>
  );
}
