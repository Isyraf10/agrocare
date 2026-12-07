"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { createCycle, createPlot, fetchCycles, fetchPlots } from "@/lib/api";
import type { CropCycle, Plot } from "@/types";

const SAMPLE_POLYGON = JSON.stringify(
  [
    [101.251, 3.35],
    [101.2525, 3.35],
    [101.2525, 3.3512],
    [101.251, 3.3512],
    [101.251, 3.35]
  ],
  null,
  2
);

export default function PlotsPage() {
  const { t } = useI18n();
  const [plots, setPlots] = useState<Plot[]>([]);
  const [cycles, setCycles] = useState<CropCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [plotName, setPlotName] = useState("");
  const [district, setDistrict] = useState("Kuala Selangor");
  const [areaHectares, setAreaHectares] = useState("");
  const [polygonText, setPolygonText] = useState(SAMPLE_POLYGON);
  const [submittingPlot, setSubmittingPlot] = useState(false);

  const [selectedPlotId, setSelectedPlotId] = useState("");
  const [cropType, setCropType] = useState("Cili");
  const [plantedTonnes, setPlantedTonnes] = useState("5.0");
  const [plantDate, setPlantDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [estHarvestDate, setEstHarvestDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 90);
    return d.toISOString().slice(0, 10);
  });
  const [submittingCycle, setSubmittingCycle] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [plotRows, cycleRows] = await Promise.all([fetchPlots(), fetchCycles()]);
      setPlots(plotRows);
      setCycles(cycleRows);
      if (plotRows.length > 0) {
        setSelectedPlotId((prev) => prev || plotRows[0].plot_id);
      }
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreatePlot(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSubmittingPlot(true);
    try {
      const coords = JSON.parse(polygonText) as number[][];
      const created = await createPlot({
        plot_name: plotName,
        district,
        area_hectares: areaHectares ? Number(areaHectares) : undefined,
        boundary_coordinates: coords
      });
      setPlotName("");
      setAreaHectares("");
      setSelectedPlotId(created.plot_id);
      setFeedback({ type: "success", text: `${created.plot_name} (${created.area_hectares} ha)` });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setSubmittingPlot(false);
    }
  }

  async function handleCreateCycle(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlotId) return;
    setFeedback(null);
    setSubmittingCycle(true);
    try {
      const created = await createCycle({
        plot_id: selectedPlotId,
        crop_type: cropType,
        planted_tonnes: Number(plantedTonnes),
        plant_date: plantDate,
        est_harvest_date: estHarvestDate
      });
      setFeedback({
        type: "success",
        text: `${created.crop_type} — ${created.plot_name} (${created.planted_tonnes} t)`
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setSubmittingCycle(false);
    }
  }

  return (
    <section>
      <h1>{t("plotsTitle")}</h1>
      <p className="muted">{t("plotsSubtitle")}</p>

      {feedback && (
        <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
          {feedback.text}
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <h2>{t("plotFormTitle")}</h2>
          <form className="form-stack" onSubmit={handleCreatePlot}>
            <div className="field">
              <label htmlFor="plot-name">{t("plotNameLabel")}</label>
              <input
                id="plot-name"
                required
                value={plotName}
                onChange={(e) => setPlotName(e.target.value)}
                placeholder={t("plotNamePlaceholder")}
              />
            </div>

            <div className="field">
              <label htmlFor="plot-district">{t("districtLabel")}</label>
              <input
                id="plot-district"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="plot-area">{t("areaHectaresLabel")}</label>
              <input
                id="plot-area"
                type="number"
                step="0.01"
                min="0.01"
                value={areaHectares}
                onChange={(e) => setAreaHectares(e.target.value)}
                placeholder="Auto (PostGIS ST_Area)"
              />
            </div>

            <div className="field">
              <label htmlFor="plot-polygon">{t("polygonLabel")}</label>
              <textarea
                id="plot-polygon"
                rows={5}
                required
                value={polygonText}
                onChange={(e) => setPolygonText(e.target.value)}
              />
            </div>

            <div className="row-inline">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPolygonText(SAMPLE_POLYGON)}
              >
                {t("polygonPresetBtn")}
              </button>
              <button type="submit" className="btn" disabled={submittingPlot}>
                {t("registerPlotBtn")}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <h2>{t("cycleFormTitle")}</h2>
          <form className="form-stack" onSubmit={handleCreateCycle}>
            <div className="field">
              <label htmlFor="cycle-plot">{t("selectPlotLabel")}</label>
              <select
                id="cycle-plot"
                required
                value={selectedPlotId}
                onChange={(e) => setSelectedPlotId(e.target.value)}
              >
                {plots.map((plot) => (
                  <option key={plot.plot_id} value={plot.plot_id}>
                    {plot.plot_name} ({plot.district})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="cycle-crop">{t("cropTypeLabel")}</label>
              <input
                id="cycle-crop"
                required
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="cycle-tonnes">{t("plantedTonnesLabel")}</label>
              <input
                id="cycle-tonnes"
                type="number"
                step="0.1"
                min="0.1"
                required
                value={plantedTonnes}
                onChange={(e) => setPlantedTonnes(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="cycle-plant-date">{t("plantDateLabel")}</label>
              <input
                id="cycle-plant-date"
                type="date"
                required
                value={plantDate}
                onChange={(e) => setPlantDate(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="cycle-harvest-date">{t("estHarvestDateLabel")}</label>
              <input
                id="cycle-harvest-date"
                type="date"
                required
                value={estHarvestDate}
                onChange={(e) => setEstHarvestDate(e.target.value)}
              />
            </div>

            <button type="submit" className="btn" disabled={submittingCycle || plots.length === 0}>
              {t("createCycleBtn")}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <h2>{t("plotsListTitle")}</h2>
        {loading ? (
          <p className="muted">{t("loadingLabel")}</p>
        ) : plots.length === 0 ? (
          <p className="muted">{t("noPlotsYet")}</p>
        ) : (
          <div className="item-list">
            {plots.map((plot) => (
              <div key={plot.plot_id} className="item-row">
                <div>
                  <strong>{plot.plot_name}</strong>
                  <div className="muted">
                    {plot.district} · {plot.area_hectares} ha · ({plot.centroid_lat.toFixed(4)},{" "}
                    {plot.centroid_lng.toFixed(4)})
                  </div>
                </div>
                <span className="badge badge-info">
                  {t("reviewStatusLabel")}: {plot.review_status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2>{t("cyclesListTitle")}</h2>
        {loading ? (
          <p className="muted">{t("loadingLabel")}</p>
        ) : cycles.length === 0 ? (
          <p className="muted">{t("noCyclesYet")}</p>
        ) : (
          <div className="item-list">
            {cycles.map((cycle) => (
              <div key={cycle.cycle_id} className="item-row">
                <div>
                  <strong>
                    {cycle.crop_type} — {cycle.plot_name}
                  </strong>
                  <div className="muted">
                    {cycle.district} · {cycle.planted_tonnes} t · {cycle.plant_date} →{" "}
                    {cycle.est_harvest_date}
                  </div>
                </div>
                <span className="badge badge-ok">{cycle.cycle_status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
