import { useCallback, useEffect, useState } from "react";
import {
  getAdminNetworkConfig,
  updateAdminNetworkConfig,
} from "../../api/api";
import { useI18n } from "../../utils/i18n";

const EVENT_MODES = ["lan_offline", "corporate_lan", "public_domain"];
const LAN_INFO_POLL_MS = 5000;
const HOTSPOT_CIDR = "10.42.0.0/24";
const VIRTUAL_INTERFACE = /^(lo|docker|br-|veth|virbr|tun|tap|wg|tailscale|cni|flannel|podman|vmnet|vboxnet|zt|ifb)/i;
const DEFAULT_SYSTEM_NAMES = {
  "127.0.0.1/32": {
    name: "Servidor local",
    key: "admin.ops.network.systemName.localServer",
  },
  "::1/128": {
    name: "Localhost IPv6",
    key: "admin.ops.network.systemName.localhostIpv6",
  },
  "172.16.0.0/12": {
    name: "Red interna Docker",
    key: "admin.ops.network.systemName.docker",
  },
  "10.42.0.0/24": {
    name: "Hotspot de campo",
    key: "admin.ops.network.systemName.hotspot",
  },
  "10.42.0.1/32": {
    name: "Hotspot de campo",
    key: "admin.ops.network.systemName.hotspot",
  },
};

function fallbackNetworks(cidrs) {
  return cidrs.map((cidr) => ({ name: cidr, cidr, is_system: false }));
}

function deriveLanCidr(lanInfo) {
  const address = lanInfo?.ipv4;
  if (
    lanInfo?.status !== "online" ||
    typeof address !== "string" ||
    VIRTUAL_INTERFACE.test(lanInfo.interface || "")
  ) {
    return null;
  }
  const octets = address.split(".");
  if (
    octets.length !== 4 ||
    octets.some(
      (octet) => !/^\d{1,3}$/.test(octet) || Number(octet) > 255,
    )
  ) {
    return null;
  }
  const [first, second] = octets.map(Number);
  if (
    first === 0 ||
    first === 127 ||
    (first === 169 && second === 254) ||
    first >= 224
  ) {
    return null;
  }
  return `${octets.slice(0, 3).join(".")}.0/24`;
}

function normalizeManualCidr(value) {
  const cidr = value.trim();
  const octets = cidr.split(".");
  if (
    octets.length === 4 &&
    octets.every(
      (octet) => /^\d{1,3}$/.test(octet) && Number(octet) <= 255,
    )
  ) {
    return `${octets.slice(0, 3).join(".")}.0/24`;
  }
  return cidr;
}

function parseIpAddress(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  let address = value.trim().split("%")[0].toLowerCase();
  if (!address.includes(":")) {
    const octets = address.split(".");
    if (
      octets.length !== 4 ||
      octets.some(
        (octet) =>
          !/^\d{1,3}$/.test(octet) ||
          Number(octet) < 0 ||
          Number(octet) > 255,
      )
    ) {
      return null;
    }
    return {
      version: 4,
      bits: 32,
      value: octets.reduce(
        (result, octet) => (result << 8n) + BigInt(Number(octet)),
        0n,
      ),
    };
  }

  if (address.includes(".")) {
    const lastColon = address.lastIndexOf(":");
    const embeddedIpv4 = parseIpAddress(address.slice(lastColon + 1));
    if (!embeddedIpv4) return null;
    const hex = embeddedIpv4.value.toString(16).padStart(8, "0");
    address = `${address.slice(0, lastColon)}:${hex.slice(0, 4)}:${hex.slice(4)}`;
  }

  const halves = address.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (
    (halves.length === 1 && missing !== 0) ||
    (halves.length === 2 && missing < 1)
  ) {
    return null;
  }
  const groups = [
    ...left,
    ...Array(missing).fill("0"),
    ...right,
  ];
  if (groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) return null;

  return {
    version: 6,
    bits: 128,
    value: groups.reduce(
      (result, group) => (result << 16n) + BigInt(`0x${group}`),
      0n,
    ),
  };
}

function parseNetwork(cidr) {
  if (typeof cidr !== "string") return null;
  const parts = cidr.trim().split("/");
  if (parts.length > 2) return null;
  const address = parseIpAddress(parts[0]);
  if (!address) return null;
  const prefix = parts.length === 2 ? Number(parts[1]) : address.bits;
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > address.bits) {
    return null;
  }
  return {
    ...address,
    prefix,
    value: address.value >> BigInt(address.bits - prefix),
  };
}

function networkContainsIp(cidr, ip) {
  const network = parseNetwork(cidr);
  const address = parseIpAddress(ip);
  if (!network || !address || network.version !== address.version) return null;
  return (
    address.value >> BigInt(address.bits - network.prefix) === network.value
  );
}

function wouldLockOutClient(network, remainingNetworks, clientIp) {
  const includesClient = networkContainsIp(network.cidr, clientIp);
  if (includesClient === false) return false;
  return !remainingNetworks.some(
    (entry) => networkContainsIp(entry.cidr, clientIp) === true,
  );
}

export default function NetworkConfig({ user }) {
  const { t } = useI18n();
  const isSuperadmin = user?.role === "superadmin";
  const [config, setConfig] = useState(null);
  const [networks, setNetworks] = useState([]);
  const [eventMode, setEventMode] = useState("lan_offline");
  const [currentLan, setCurrentLan] = useState(null);
  const [lanError, setLanError] = useState(null);
  const [quickNetworkName, setQuickNetworkName] = useState("");
  const [manualNetworkName, setManualNetworkName] = useState("");
  const [manualCidr, setManualCidr] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const applyConfig = useCallback((data) => {
    const safeData = data && typeof data === "object" ? data : {};
    const cidrs = Array.isArray(safeData.allowed_admin_cidrs)
      ? safeData.allowed_admin_cidrs
      : [];
    const configuredNetworks = Array.isArray(safeData.networks)
      ? safeData.networks.filter(
          (entry) =>
            entry &&
            typeof entry.name === "string" &&
            typeof entry.cidr === "string",
        )
      : fallbackNetworks(cidrs);
    setConfig(safeData);
    setNetworks(configuredNetworks);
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

  useEffect(() => {
    let active = true;
    let controller = null;
    const refreshLanInfo = async () => {
      controller?.abort();
      const requestController = new AbortController();
      controller = requestController;
      try {
        const response = await fetch("/lan-info.json", {
          cache: "no-store",
          signal: requestController.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const lanInfo = await response.json();
        if (!active || requestController.signal.aborted) return;
        const cidr = deriveLanCidr(lanInfo);
        setCurrentLan(cidr ? { ...lanInfo, cidr } : null);
        setLanError(cidr ? null : "not-detected");
      } catch (requestError) {
        if (!active || requestError?.name === "AbortError") return;
        setCurrentLan(null);
        setLanError(requestError?.message || String(requestError));
      }
    };
    refreshLanInfo();
    const timer = window.setInterval(refreshLanInfo, LAN_INFO_POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
      controller?.abort();
    };
  }, []);

  const persistNetworks = useCallback(
    async (nextNetworks, successKey = "admin.ops.network.saved") => {
      if (!isSuperadmin || saving) return false;
      if (nextNetworks.length === 0) {
        setFeedback({ type: "error", key: "admin.ops.network.invalidEmpty" });
        return false;
      }
      setSaving(true);
      setFeedback(null);
      setError(null);
      try {
        const data = await updateAdminNetworkConfig({
          networks: nextNetworks.map(({ name, cidr }) => ({ name, cidr })),
          event_mode: eventMode,
        });
        applyConfig(data);
        setFeedback({ type: "success", key: successKey });
        return true;
      } catch (saveError) {
        setFeedback({
          type: "error",
          key: "admin.ops.network.errorSave",
          values: { error: saveError?.message || String(saveError) },
        });
        return false;
      } finally {
        setSaving(false);
      }
    },
    [applyConfig, eventMode, isSuperadmin, saving],
  );

  const handleQuickAuthorize = async () => {
    if (!currentLan?.cidr) return;
    if (networks.some((entry) => entry.cidr === currentLan.cidr)) {
      setFeedback({ type: "info", key: "admin.ops.network.alreadyPresent" });
      return;
    }
    const name =
      quickNetworkName.trim() || t("admin.ops.network.quickNameDefault");
    const saved = await persistNetworks([
      ...networks,
      { name, cidr: currentLan.cidr },
    ]);
    if (saved) setQuickNetworkName("");
  };

  const handleAddManualNetwork = async (event) => {
    event.preventDefault();
    if (!manualCidr.trim()) return;
    const saved = await persistNetworks([
      ...networks,
      {
        name: manualNetworkName.trim(),
        cidr: normalizeManualCidr(manualCidr),
      },
    ]);
    if (saved) {
      setManualNetworkName("");
      setManualCidr("");
    }
  };

  const handleAddHotspot = async () => {
    if (networks.some((entry) => entry.cidr === HOTSPOT_CIDR)) {
      setFeedback({ type: "info", key: "admin.ops.network.hotspotPresent" });
      return;
    }
    await persistNetworks([
      ...networks,
      { name: t("admin.ops.network.hotspotName"), cidr: HOTSPOT_CIDR },
    ]);
  };

  const handleRemoveNetwork = async (network) => {
    await persistNetworks(
      networks.filter((entry) => entry.cidr !== network.cidr),
    );
  };

  const handleSave = async () => {
    if (!isSuperadmin || saving) return;
    await persistNetworks(networks);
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
  const currentLanAuthorized = currentLan
    ? networks.some(
        (entry) => networkContainsIp(entry.cidr, currentLan.ipv4) === true,
      )
    : false;

  return (
    <div className="admin-ops-network">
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

      <section className="admin-ops-network-detection" aria-labelledby="admin-network-detection-title">
        <div>
          <p className="admin-ops-network-eyebrow">{t("admin.ops.network.quickEyebrow")}</p>
          <h4 id="admin-network-detection-title">{t("admin.ops.network.quickTitle")}</h4>
          {currentLan ? (
            <p className="admin-ops-network-detail">
              {currentLan.interface || "—"} · {currentLan.ipv4} · {currentLan.cidr}
            </p>
          ) : (
            <p className="admin-ops-network-detail" role={lanError && lanError !== "not-detected" ? "alert" : "status"}>
              {lanError === null
                ? t("admin.ops.network.lanChecking")
                : lanError === "not-detected"
                ? t("admin.ops.network.lanUnavailable")
                : t("admin.ops.network.lanError", { error: lanError || "—" })}
            </p>
          )}
        </div>
        {currentLanAuthorized ? (
          <span className="admin-ops-network-status is-authorized">
            {t("admin.ops.network.lanAuthorized")}
          </span>
        ) : currentLan ? (
          <div className="admin-ops-network-quick-action">
            <label className="admin-ops-field">
              <span>{t("admin.ops.network.networkName")}</span>
              <input
                value={quickNetworkName || t("admin.ops.network.quickNameDefault")}
                onChange={(event) => setQuickNetworkName(event.target.value)}
                disabled={!isSuperadmin || saving}
              />
            </label>
            <button
              type="button"
              className="admin-ops-button is-primary"
              onClick={handleQuickAuthorize}
              disabled={!isSuperadmin || saving}
            >
              {t("admin.ops.network.authorizeCurrent")}
            </button>
          </div>
        ) : null}
      </section>

      <section className="admin-ops-network-list" aria-labelledby="admin-network-list-title">
        <div className="admin-ops-network-section-heading">
          <h4 id="admin-network-list-title">{t("admin.ops.network.allowedCidrs")}</h4>
          <button
            type="button"
            className="admin-ops-button"
            onClick={handleAddHotspot}
            disabled={!isSuperadmin || saving || networks.some((entry) => entry.cidr === HOTSPOT_CIDR)}
          >
            {t("admin.ops.network.addHotspot")}
          </button>
        </div>
        <div className="admin-ops-network-cards">
          {networks.length === 0 && (
            <p className="admin-ops-network-empty">
              {t("admin.ops.network.empty")}
            </p>
          )}
          {networks.map((network) => {
            const remainingNetworks = networks.filter(
              (entry) => entry.cidr !== network.cidr,
            );
            const systemDefault = DEFAULT_SYSTEM_NAMES[network.cidr];
            const networkName =
              network.is_system && network.name === systemDefault?.name
                ? t(systemDefault.key)
                : network.name || network.cidr;
            const lockout = wouldLockOutClient(
              network,
              remainingNetworks,
              config?.client_ip,
            );
            const labelKey = network.is_system
              ? "admin.ops.network.system"
              : currentLan &&
                  networkContainsIp(network.cidr, currentLan.ipv4) === true
                ? "admin.ops.network.currentWifi"
                : networkContainsIp(network.cidr, config?.client_ip) === true
                  ? "admin.ops.network.currentConnection"
                  : null;
            return (
              <article className="admin-ops-network-card" key={network.cidr}>
                <div className="admin-ops-network-card-main">
                  <strong>{networkName}</strong>
                  <code>{network.cidr}</code>
                  {labelKey && (
                    <span
                      className={`admin-ops-network-tag${network.is_system ? " is-system" : ""}`}
                    >
                      {t(labelKey)}
                    </span>
                  )}
                </div>
                <span
                  className="admin-ops-network-remove-wrap"
                  title={lockout ? t("admin.ops.network.lockoutTooltip") : undefined}
                >
                  <button
                    type="button"
                    className="admin-ops-network-remove"
                    aria-label={t("admin.ops.network.removeNamed", {
                      name: networkName,
                    })}
                    aria-disabled={!isSuperadmin || saving || lockout}
                    onClick={() => handleRemoveNetwork(network)}
                    disabled={!isSuperadmin || saving || lockout}
                  >
                    {t("admin.ops.network.remove")}
                  </button>
                </span>
              </article>
            );
          })}
        </div>
      </section>

      {isSuperadmin && (
        <form className="admin-ops-network-manual" onSubmit={handleAddManualNetwork}>
          <h4>{t("admin.ops.network.manualTitle")}</h4>
          <div className="admin-ops-network-manual-fields">
            <label className="admin-ops-field">
              <span>{t("admin.ops.network.networkName")}</span>
              <input
                value={manualNetworkName}
                onChange={(event) => setManualNetworkName(event.target.value)}
                placeholder={t("admin.ops.network.manualNamePlaceholder")}
                disabled={saving}
              />
            </label>
            <label className="admin-ops-field">
              <span>{t("admin.ops.network.ipOrCidr")}</span>
              <input
                value={manualCidr}
                onChange={(event) => setManualCidr(event.target.value)}
                placeholder="10.20.30.45"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                disabled={saving}
              />
            </label>
            <button
              type="submit"
              className="admin-ops-button is-primary"
              disabled={saving || !manualCidr.trim()}
            >
              {t("admin.ops.network.addManual")}
            </button>
          </div>
          <small>{t("admin.ops.network.manualHelp")}</small>
        </form>
      )}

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
            type="button"
            className="admin-ops-button is-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? t("admin.ops.network.saving") : t("admin.ops.network.save")}
          </button>
        </div>
      )}
    </div>
  );
}
