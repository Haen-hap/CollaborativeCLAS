import { useCallback, useEffect, useState } from "react";
import { getAdminAuditLogs } from "../../api/api";
import { useI18n } from "../../utils/i18n";

function formatTimestamp(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function formatDetails(details) {
  if (details == null || details === "") return "—";
  if (typeof details === "string") return details;
  try {
    return JSON.stringify(details);
  } catch {
    return String(details);
  }
}

export default function AuditLogTable() {
  const { t } = useI18n();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLogs = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminAuditLogs({ limit: 50, signal });
      setLogs(Array.isArray(data) ? data : []);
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
    loadLogs(controller.signal);
    return () => controller.abort();
  }, [loadLogs]);

  if (loading) {
    return (
      <p className="admin-ops-status" role="status">
        {t("admin.ops.audit.loading")}
      </p>
    );
  }

  if (error) {
    return (
      <div className="admin-ops-status is-error" role="alert">
        <span>{t("admin.ops.audit.error", { error })}</span>
        <button type="button" className="admin-ops-button" onClick={() => loadLogs()}>
          {t("admin.ops.audit.retry")}
        </button>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <p className="admin-ops-status">
        {t("admin.ops.audit.empty")}
      </p>
    );
  }

  return (
    <div className="admin-ops-table-wrap">
      <table className="admin-ops-table">
        <thead>
          <tr>
            <th>{t("admin.ops.audit.colTimestamp")}</th>
            <th>{t("admin.ops.audit.colEvent")}</th>
            <th>{t("admin.ops.audit.colActor")}</th>
            <th>{t("admin.ops.audit.colIp")}</th>
            <th>{t("admin.ops.audit.colPath")}</th>
            <th>{t("admin.ops.audit.colStatus")}</th>
            <th>{t("admin.ops.audit.colDetails")}</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td>{formatTimestamp(log.created_at)}</td>
              <td><strong>{log.event_type || "—"}</strong></td>
              <td>{log.actor_email || t("admin.ops.audit.unknownActor")}</td>
              <td>{log.client_ip || "—"}</td>
              <td>{log.path || "—"}</td>
              <td>{log.status_code ?? "—"}</td>
              <td>
                <code className="admin-ops-details">{formatDetails(log.details)}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
