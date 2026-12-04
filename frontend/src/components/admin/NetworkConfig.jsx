import { useCallback, useEffect, useState } from "react";
import {
  getAdminNetworkConfig,
  updateAdminNetworkConfig,
} from "../../api/api";
import { useI18n } from "../../utils/i18n";

const EVENT_MODES = ["lan_offline", "corporate_lan", "public_domain"];

function parseCidrs(value) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function NetworkConfig({ user }) {
  const { t } = useI18n();
  const isSuperadmin = user?.role === "superadmin";
  const [config, setConfig] = useState(null);
  const [cidrsText, setCidrsText] = useState("");
  const [eventMode, setEventMode] = useState("lan_offline");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const applyConfig = useCallback((data) => {
    const safeData = data && typeof data === "object" ? data : {};
    const cidrs = Array.isArray(safeData.allowed_admin_cidrs)
      ? safeData.allowed_admin_cidrs
      : [];
    setConfig(safeData);
    setCidrsText(cidrs.join("\n"));
    setEventMode(
      EVENT_MODES.includes(safeData.event_mode)
        ? safeData.event_mode
        : "lan_offline",
    );
  }, []);

  const loadConfig = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await getAdminNetworkConfig({ signal });
        applyConfig(data);
      } catch (loadError) {
        if (loadError?.name !== "AbortError") {
          setError(loadError?.message || String(loadError));
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [applyConfig],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadConfig(controller.signal);
    return () => controller.abort();
  }, [loadConfig]);

  const handleAddCurrentNetwork = () => {
    const suggested = config?.suggested_cidr;
    if (!suggested) return;
    const current = parseCidrs(cidrsText);
    if (current.includes(suggested)) {
      setFeedback({ type: "info", key: "admin.ops.network.alreadyPresent" });
      return;
    }
    setCidrsText([...current, suggested].join("\n"));
    setFeedback(null);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!isSuperadmin || saving) return;

    const cidrs = parseCidrs(cidrsText);
    if (cidrs.length === 0) {
      setFeedback({ type: "error", key: "admin.ops.network.invalidEmpty" });
      return;
    }

    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      const data = await updateAdminNetworkConfig({
        allowed_admin_cidrs: cidrs,
        event_mode: eventMode,
      });
      applyConfig(data);
      setFeedback({ type: "success", key: "admin.ops.network.saved" });
    } catch (saveError) {
      setFeedback({
        type: "error",
        key: "admin.ops.network.errorSave",
        values: { error: saveError?.message || String(saveError) },
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <p className="admin-ops-status" role="status">
        {t("admin.ops.network.loading")}
      </p>
    );
  }

  if (error && !config) {
    return (
      <div className="admin-ops-status is-error" role="alert">
        <span>{t("admin.ops.network.error", { error })}</span>
        <button type="button" className="admin-ops-button" onClick={() => loadConfig()}>
          {t("admin.ops.network.retry")}
        </button>
      </div>
    );
  }

  const sourceLabel = config?.source
    ? t(`admin.ops.network.source.${config.source}`, { source: config.source })
    : "—";

  return (
    <form className="admin-ops-network" onSubmit={handleSave}>
      {!isSuperadmin && (
        <p className="admin-ops-notice" role="status">
          {t("admin.ops.network.readOnly")}
        </p>
      )}

      <dl className="admin-ops-definition-list is-horizontal">
        <div>
          <dt>{t("admin.ops.network.source")}</dt>
          <dd>{sourceLabel}</dd>
        </div>
        <div>
          <dt>{t("admin.ops.network.clientIp")}</dt>
          <dd>{config?.client_ip || "—"}</dd>
        </div>
        <div>
          <dt>{t("admin.ops.network.suggestedCidr")}</dt>
          <dd>{config?.suggested_cidr || t("admin.ops.network.noSuggestion")}</dd>
        </div>
      </dl>

      <label className="admin-ops-field" htmlFor="admin-network-cidrs">
        <span>{t("admin.ops.network.allowedCidrs")}</span>
        <textarea
          id="admin-network-cidrs"
          rows={4}
          value={cidrsText}
          onChange={(event) => setCidrsText(event.target.value)}
          disabled={!isSuperadmin || saving}
          spellCheck={false}
        />
        <small>{t("admin.ops.network.allowedCidrsHelp")}</small>
      </label>

      <div className="admin-ops-network-actions">
        <button
          type="button"
          className="admin-ops-button"
          onClick={handleAddCurrentNetwork}
          disabled={!isSuperadmin || saving || !config?.suggested_cidr}
        >
          {t("admin.ops.network.addCurrentNetwork")}
        </button>
      </div>

      <label className="admin-ops-field" htmlFor="admin-network-event-mode">
        <span>{t("admin.ops.network.eventMode")}</span>
        <select
          id="admin-network-event-mode"
          value={eventMode}
          onChange={(event) => setEventMode(event.target.value)}
          disabled={!isSuperadmin || saving}
        >
          {EVENT_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {t(`admin.ops.network.eventMode.${mode}`)}
            </option>
          ))}
        </select>
      </label>

      {feedback && (
        <p
          className={`admin-ops-feedback is-${feedback.type}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {t(feedback.key, feedback.values)}
        </p>
      )}

      {isSuperadmin && (
        <div className="admin-ops-network-actions">
          <button
            type="submit"
            className="admin-ops-button is-primary"
            disabled={saving}
          >
            {saving ? t("admin.ops.network.saving") : t("admin.ops.network.save")}
          </button>
        </div>
      )}
    </form>
  );
}
