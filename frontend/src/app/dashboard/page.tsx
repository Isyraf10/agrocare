"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { fetchQuotas } from "@/lib/api";
import type { DistrictQuota } from "@/types";

export default function DashboardPage() {
  const { t } = useI18n();
  const [quotas, setQuotas] = useState<DistrictQuota[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQuotas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchQuotas();
      setQuotas(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuotas();
  }, [loadQuotas]);

  return (
    <section>
      <div className="row-inline" style={{ justifyContent: "space-between", marginBottom: "0.75rem" }}>
        <div>
          <h1 style={{ marginBottom: "0.25rem" }}>{t("dashboardTitle")}</h1>
          <p className="muted" style={{ marginTop: 0 }}>
            {t("dashboardSubtitle")}
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => void loadQuotas()}>
          {t("refreshBtn")}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <p className="muted">{t("loadingLabel")}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("quotaDistrictCol")}</th>
                  <th>{t("quotaCropCol")}</th>
                  <th>{t("quotaSeasonCol")}</th>
                  <th>{t("quotaPlantedCol")}</th>
                  <th>{t("quotaMaxCol")}</th>
                  <th>{t("quotaUsageCol")}</th>
                </tr>
              </thead>
              <tbody>
                {quotas.map((q) => {
                  const badgeClass =
                    q.utilization_percent >= 85
                      ? "badge-danger"
                      : q.utilization_percent >= 60
                        ? "badge-warn"
                        : "badge-ok";
                  return (
                    <tr key={q.quota_id}>
                      <td>{q.district}</td>
                      <td>{q.crop_type}</td>
                      <td>{q.season}</td>
                      <td>{q.current_planted_tonnes}</td>
                      <td>{q.max_quota_tonnes}</td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{q.utilization_percent}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
