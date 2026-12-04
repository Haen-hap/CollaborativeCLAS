import { useCallback, useEffect, useState } from "react";
import { getAdminBackupStatus } from "../../api/api";
import { useI18n } from "../../utils/i18n";

const STATUS_KEYS = {
  ok: "admin.ops.backup.status.ok",
  success: "admin.ops.backup.status.success",
  failed: "admin.ops.backup.status.failed",
  unavailable: "admin.ops.backup.status.unavailable",
};

function formatValue(value) {
  if (value == null || value === "") return "—";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export default function BackupStatus() {
  const { t } = useI18n();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStatus = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminBackupStatus({ signal });
      setStatus(data && typeof data === "object" ? data : { status: "unavailable" });
    } catch (loadError) {
      if (loadError?.name !== "AbortError") {
        setError(loadError?.message || String(loadError));
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadStatus(controller.signal);
    return () => controller.abort();
  }, [loadStatus]);

  if (loading) {
    return (
      <p className="admin-ops-status" role="status">
        {t("admin.ops.backup.loading")}
      </p>
    );
  }

  if (error) {
    return (
      <div className="admin-ops-status is-error" role="alert">
        <span>{t("admin.ops.backup.error", { error })}</span>
        <button type="button" className="admin-ops-button" onClick={() => loadStatus()}>
          {t("admin.ops.backup.retry")}
        </button>
      </div>
    );
  }

  const unavailable = !status || status.status === "unavailable";
  const statusKey = STATUS_KEYS[status?.status];
  const entries = Object.entries(status || {}).filter(([key]) => key !== "status");

  return (
    <div className="admin-ops-backup">
      <div className={`admin-ops-badge ${unavailable ? "is-warning" : "is-success"}`}>
        {unavailable
          ? t("admin.ops.backup.unavailable")
          : statusKey
            ? t(statusKey)
            : status.status}
      </div>

      {!unavailable && entries.length > 0 && (
        <dl className="admin-ops-definition-list">
          {entries.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{formatValue(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
