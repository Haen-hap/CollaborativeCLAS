import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "../utils/i18n";
import "./ScoringGuide.css";

const TOTAL_POINTS = 9;

const COMPETENCIES = [
  { key: "c1", nameKey: "analytics.competency.c1", hintKey: "scoringGuide.c1.hint", max: 2 },
  { key: "c2", nameKey: "analytics.competency.c2", hintKey: "scoringGuide.c2.hint", max: 2 },
  { key: "c3", nameKey: "analytics.competency.c3", hintKey: "scoringGuide.c3.hint", max: 2 },
  { key: "c4", nameKey: "analytics.competency.c4", hintKey: "scoringGuide.c4.hint", max: 3 },
];

const LEVELS = [
  { key: "red", rangeKey: "scoringGuide.level.red.range", descKey: "scoringGuide.level.red.desc" },
  { key: "yellow", rangeKey: "scoringGuide.level.yellow.range", descKey: "scoringGuide.level.yellow.desc" },
  { key: "green", rangeKey: "scoringGuide.level.green.range", descKey: "scoringGuide.level.green.desc" },
];

export default function ScoringGuide({ variant = "dark", className = "" }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`scoring-guide-trigger is-${variant} ${className}`.trim()}
        aria-label={t("scoringGuide.aria")}
        aria-haspopup="dialog"
        title={t("scoringGuide.button")}
        onClick={() => setOpen(true)}
      >
        <span className="scoring-guide-trigger-mark" aria-hidden="true">?</span>
        <span className="scoring-guide-trigger-text">{t("scoringGuide.button")}</span>
      </button>

      {open &&
        createPortal(
          <div
            className="scoring-guide-overlay"
            role="presentation"
            onClick={() => setOpen(false)}
          >
            <div
              className="scoring-guide-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              onClick={(event) => event.stopPropagation()}
            >
              <header className="scoring-guide-header">
                <div className="scoring-guide-header-text">
                  <p className="scoring-guide-eyebrow">{t("scoringGuide.eyebrow")}</p>
                  <h2 id={titleId} className="scoring-guide-title">
                    {t("scoringGuide.title")}
                  </h2>
                  <p className="scoring-guide-subtitle">{t("scoringGuide.subtitle")}</p>
                </div>
                <button
                  type="button"
                  className="scoring-guide-close"
                  aria-label={t("scoringGuide.close")}
                  onClick={() => setOpen(false)}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </header>

              <div className="scoring-guide-body">
                <section
                  className="scoring-guide-total"
                  aria-label={t("scoringGuide.totalAria")}
                >
                  <div className="scoring-guide-total-head">
                    <span>{t("scoringGuide.totalLabel")}</span>
                    <strong>{t("scoringGuide.points", { points: TOTAL_POINTS })}</strong>
                  </div>
                  <div className="scoring-guide-stack" aria-hidden="true">
                    {COMPETENCIES.map((competency) => (
                      <div
                        key={competency.key}
                        className={`scoring-guide-stack-seg is-${competency.key}`}
                        style={{ flexGrow: competency.max }}
                      >
                        <span>{competency.key.toUpperCase()}</span>
                        <b>{competency.max}</b>
                      </div>
                    ))}
                  </div>
                </section>

                <section aria-labelledby="scoring-guide-competencies-title">
                  <h3
                    id="scoring-guide-competencies-title"
                    className="scoring-guide-section-title"
                  >
                    {t("scoringGuide.competenciesTitle")}
                  </h3>
                  <p className="scoring-guide-section-note">
                    {t("scoringGuide.competenciesNote")}
                  </p>
                  <div className="scoring-guide-cards">
                    {COMPETENCIES.map((competency) => (
                      <article key={competency.key} className="scoring-guide-card">
                        <div className="scoring-guide-card-top">
                          <span className={`scoring-guide-badge is-${competency.key}`}>
                            {competency.key.toUpperCase()}
                          </span>
                          <span className="scoring-guide-card-max">
                            {t("scoringGuide.max", { max: competency.max })}
                          </span>
                        </div>
                        <h4 className="scoring-guide-card-name">{t(competency.nameKey)}</h4>
                        <p className="scoring-guide-card-hint">{t(competency.hintKey)}</p>
                        <div className="scoring-guide-card-bar" aria-hidden="true">
                          <span
                            style={{ width: `${(competency.max / TOTAL_POINTS) * 100}%` }}
                          />
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                <section aria-labelledby="scoring-guide-levels-title">
                  <h3 id="scoring-guide-levels-title" className="scoring-guide-section-title">
                    {t("scoringGuide.semaphoreTitle")}
                  </h3>
                  <div className="scoring-guide-levels">
                    {LEVELS.map((level) => (
                      <div
                        key={level.key}
                        className={`scoring-guide-level is-${level.key}`}
                      >
                        <span className="scoring-guide-level-dot" aria-hidden="true" />
                        <div>
                          <div className="scoring-guide-level-head">
                            <strong>{t(`scoringGuide.level.${level.key}`)}</strong>
                            <span>{t(level.rangeKey)}</span>
                          </div>
                          <p>{t(level.descKey)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="scoring-guide-note">
                  <h3>{t("scoringGuide.questionsTitle")}</h3>
                  <p>{t("scoringGuide.questionsNote")}</p>
                  <div className="scoring-guide-flow" aria-hidden="true">
                    <span>{t("scoringGuide.flow.questions")}</span>
                    <i>→</i>
                    <span>{t("scoringGuide.flow.scale")}</span>
                    <i>→</i>
                    <span>{t("scoringGuide.flow.server")}</span>
                  </div>
                </section>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
