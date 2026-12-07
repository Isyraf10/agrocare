"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import {
  addPendingMilestone,
  deletePendingMilestone,
  getCachedReferenceData,
  getPendingMilestones,
  saveCachedReferenceData,
  updatePendingMilestone
} from "@/db/indexed-db";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import {
  ApiHttpError,
  createMilestone,
  fetchCycles,
  fetchMilestones,
  fetchPlots
} from "@/lib/api";
import type { CropCycle, MilestoneRecord, PendingMilestone, Plot } from "@/types";

async function compressPhotoToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export default function MilestonesPage() {
  const { t } = useI18n();
  const online = useOnlineStatus();

  const [plots, setPlots] = useState<Plot[]>([]);
  const [cycles, setCycles] = useState<CropCycle[]>([]);
  const [milestones, setMilestones] = useState<MilestoneRecord[]>([]);
  const [pending, setPending] = useState<PendingMilestone[]>([]);
  const [syncing, setSyncing] = useState(false);

  const [selectedCycleId, setSelectedCycleId] = useState("");
  const [stageName, setStageName] = useState("Pembajaan");
  const [latitude, setLatitude] = useState("3.3485");
  const [longitude, setLongitude] = useState("101.2487");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "warning" | "error"; text: string } | null>(
    null
  );

  const syncInFlightRef = useRef(false);

  const refreshPending = useCallback(async () => {
    try {
      const items = await getPendingMilestones();
      setPending(items);
    } catch {
      setPending([]);
    }
  }, []);

  const loadData = useCallback(async () => {
    await refreshPending();
    try {
      const [plotRows, cycleRows, milestoneRows] = await Promise.all([
        fetchPlots(),
        fetchCycles(),
        fetchMilestones()
      ]);
      setPlots(plotRows);
      setCycles(cycleRows);
      setMilestones(milestoneRows);
      await saveCachedReferenceData(plotRows, cycleRows);
      if (cycleRows.length > 0) {
        setSelectedCycleId((prev) => prev || cycleRows[0].cycle_id);
      }
    } catch {
      const cached = await getCachedReferenceData().catch(() => ({ plots: [], cycles: [] }));
      if (cached.plots.length > 0) setPlots(cached.plots);
      if (cached.cycles.length > 0) {
        setCycles(cached.cycles);
        setSelectedCycleId((prev) => prev || cached.cycles[0].cycle_id);
      }
    }
  }, [refreshPending]);

  const syncPendingMilestones = useCallback(async () => {
    if (syncInFlightRef.current || !navigator.onLine) return;
    syncInFlightRef.current = true;
    setSyncing(true);

    try {
      const items = await getPendingMilestones();
      if (items.length === 0) return;

      let syncedCount = 0;
      let failedCount = 0;

      for (const item of items) {
        if (item.localId === undefined) continue;
        try {
          await createMilestone({
            cycle_id: item.cycleId,
            stage_name: item.stageName,
            photo_url: item.photoDataUrl,
            latitude: item.latitude,
            longitude: item.longitude,
            captured_at: item.capturedAt,
            is_offline_synced: true
          });
          await deletePendingMilestone(item.localId);
          syncedCount += 1;
        } catch (err) {
          failedCount += 1;
          await updatePendingMilestone({
            ...item,
            syncError: err instanceof Error ? err.message : String(err)
          });
        }
      }

      await refreshPending();
      if (syncedCount > 0) {
        await loadData();
      }

      if (failedCount === 0 && syncedCount > 0) {
        setBanner({ type: "success", text: t("syncSuccessMsg") });
      } else if (failedCount > 0) {
        setBanner({ type: "error", text: t("syncPartialErrorMsg") });
      }
    } finally {
      syncInFlightRef.current = false;
      setSyncing(false);
    }
  }, [loadData, refreshPending, t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onOnline = () => {
      void syncPendingMilestones();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [syncPendingMilestones]);

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoDataUrl(null);
      return;
    }
    const compressed = await compressPhotoToDataUrl(file);
    setPhotoDataUrl(compressed);
  }

  function handleUseDeviceGps() {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
      },
      (err) => {
        setBanner({ type: "error", text: err.message });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function handleUsePlotCentroid() {
    const cycle = cycles.find((c) => c.cycle_id === selectedCycleId);
    const plot = plots.find((p) => p.plot_id === cycle?.plot_id);
    if (!plot) return;
    setLatitude(plot.centroid_lat.toFixed(6));
    setLongitude(plot.centroid_lng.toFixed(6));
  }

  async function handleSubmitMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCycleId) return;

    setBanner(null);
    setSaving(true);
    const capturedAt = new Date().toISOString();
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const cycle = cycles.find((c) => c.cycle_id === selectedCycleId);

    const queueOffline = async () => {
      await addPendingMilestone({
        cycleId: selectedCycleId,
        plotName: cycle?.plot_name ?? "-",
        cropType: cycle?.crop_type ?? "-",
        stageName,
        photoDataUrl,
        latitude: latNum,
        longitude: lngNum,
        capturedAt,
        isOfflineSynced: false,
        syncError: null
      });
      setPhotoDataUrl(null);
      await refreshPending();
      setBanner({ type: "warning", text: t("savedOfflineMsg") });
    };

    try {
      if (!navigator.onLine) {
        await queueOffline();
        return;
      }

      try {
        await createMilestone({
          cycle_id: selectedCycleId,
          stage_name: stageName,
          photo_url: photoDataUrl,
          latitude: latNum,
          longitude: lngNum,
          captured_at: capturedAt,
          is_offline_synced: false
        });
        setPhotoDataUrl(null);
        setBanner({ type: "success", text: t("savedOnlineMsg") });
        await loadData();
      } catch (err) {
        if (err instanceof ApiHttpError) {
          setBanner({ type: "error", text: err.message });
        } else {
          await queueOffline();
        }
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <h1>{t("milestonesTitle")}</h1>
      <p className="muted">{t("milestonesSubtitle")}</p>

      {banner && (
        <div
          className={`alert ${
            banner.type === "success"
              ? "alert-success"
              : banner.type === "warning"
                ? "alert-warning"
                : "alert-error"
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <h2>{t("milestoneFormTitle")}</h2>
          <form className="form-stack" onSubmit={handleSubmitMilestone}>
            <div className="field">
              <label htmlFor="ms-cycle">{t("selectCycleLabel")}</label>
              <select
                id="ms-cycle"
                required
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
              >
                {cycles.map((c) => (
                  <option key={c.cycle_id} value={c.cycle_id}>
                    {c.crop_type} — {c.plot_name} ({c.district})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ms-stage">{t("stageNameLabel")}</label>
              <input
                id="ms-stage"
                required
                value={stageName}
                onChange={(e) => setStageName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="ms-photo">{t("photoLabel")}</label>
              <input
                id="ms-photo"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
              />
              {photoDataUrl && <img className="thumb" src={photoDataUrl} alt="Milestone preview" />}
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="ms-lat">{t("latitudeLabel")}</label>
                <input
                  id="ms-lat"
                  type="number"
                  step="any"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="ms-lng">{t("longitudeLabel")}</label>
                <input
                  id="ms-lng"
                  type="number"
                  step="any"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                />
              </div>
            </div>

            <div className="row-inline">
              <button type="button" className="btn btn-secondary" onClick={handleUsePlotCentroid}>
                {t("usePlotCenterBtn")}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleUseDeviceGps}>
                {t("useDeviceGpsBtn")}
              </button>
            </div>

            <button type="submit" className="btn" disabled={saving || !selectedCycleId}>
              {t("saveMilestoneBtn")}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="row-inline" style={{ justifyContent: "space-between", marginBottom: "0.75rem" }}>
            <h2 style={{ margin: 0 }}>
              {t("pendingQueueTitle")} ({pending.length})
            </h2>
            <button
              type="button"
              className="btn"
              disabled={syncing || !online || pending.length === 0}
              onClick={() => void syncPendingMilestones()}
            >
              {syncing ? t("syncingLabel") : t("syncNowBtn")}
            </button>
          </div>

          {pending.length === 0 ? (
            <p className="muted">{t("noPendingMsg")}</p>
          ) : (
            <div className="item-list">
              {pending.map((item) => (
                <div key={item.localId} className="item-row">
                  <div className="row-inline">
                    {item.photoDataUrl && (
                      <img className="thumb" src={item.photoDataUrl} alt={item.stageName} />
                    )}
                    <div>
                      <strong>
                        {item.stageName} ({item.cropType} — {item.plotName})
                      </strong>
                      <div className="muted">
                        GPS: {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
                      </div>
                      <div className="muted">{new Date(item.capturedAt).toLocaleString()}</div>
                      {item.syncError && <div className="badge badge-danger">{item.syncError}</div>}
                    </div>
                  </div>
                  <span className="badge badge-warn">isOfflineSynced: false</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2>{t("syncedHistoryTitle")}</h2>
        {milestones.length === 0 ? (
          <p className="muted">{t("noMilestonesYet")}</p>
        ) : (
          <div className="item-list">
            {milestones.map((m) => (
              <div key={m.milestone_id} className="item-row">
                <div className="row-inline">
                  {m.photo_url && <img className="thumb" src={m.photo_url} alt={m.stage_name} />}
                  <div>
                    <strong>
                      {m.stage_name} — {m.crop_type} ({m.plot_name})
                    </strong>
                    <div className="muted">
                      GPS: {m.latitude.toFixed(5)}, {m.longitude.toFixed(5)} · {t("distanceLabel")}:{" "}
                      {m.distance_meters} m
                    </div>
                    <div className="muted">{new Date(m.captured_at).toLocaleString()}</div>
                  </div>
                </div>
                <div className="row-inline">
                  {m.is_offline_synced && (
                    <span className="badge badge-info">{t("offlineSyncedTag")}</span>
                  )}
                  <span
                    className={`badge ${
                      m.verification_status === "VERIFIED" ? "badge-ok" : "badge-danger"
                    }`}
                  >
                    {m.verification_status === "VERIFIED" ? t("statusVerified") : t("statusRejected")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
