import { useEffect, useMemo, useRef, useState } from "react";
import type { QueueItem } from "../types";

type TimelineProps = {
  queue: QueueItem[];
  onRunPullRequest: () => void;
};

const TICK_POINTS = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];

const formatTimeMs = (timestamp?: number) => {
  if (!timestamp) return "-";
  return new Date(timestamp).toLocaleTimeString("es-BO", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });
};

const formatDuration = (startedAt?: number, finishedAt?: number) => {
  if (!startedAt) return "-";
  const end = finishedAt ?? Date.now();
  return `${end - startedAt} ms`;
};

const getStatusLabel = (item: QueueItem) => {
  if (item.status === "error") return `ERR ${item.httpStatus ?? ""}`.trim();
  if (item.status === "success") return `OK ${item.httpStatus ?? ""}`.trim();
  if (item.status === "running") return "RUN";
  return "PEND";
};

const formatMetric = (value: number | null) => {
  if (value === null) return "-";
  return `${value} ms`;
};

const getPercentile = (sortedValues: number[], percentile: number) => {
  if (sortedValues.length === 0) return null;
  const n = sortedValues.length;
  const pos = (percentile / 100) * (n - 1);
  const lowerIndex = Math.floor(pos);
  const upperIndex = Math.ceil(pos);
  const lowerValue = sortedValues[lowerIndex];
  const upperValue = sortedValues[upperIndex];
  if (lowerIndex === upperIndex) return lowerValue;
  const weight = pos - lowerIndex;
  return Math.round(lowerValue + (upperValue - lowerValue) * weight);
};

export const Timeline = ({ queue }: TimelineProps) => {
  const [now, setNow] = useState(Date.now());
  const BAR_W = 500;

  useEffect(() => {
    const hasRunning = queue.some((item) => item.status === "running");
    if (!hasRunning) return;

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 200);

    return () => window.clearInterval(timer);
  }, [queue]);

  const ordered = useMemo(() => {
    return [...queue].sort(
      (a, b) => (a.startedAt ?? a.createdAt) - (b.startedAt ?? b.createdAt),
    );
  }, [queue]);

  const range = useMemo(() => {
    if (ordered.length === 0) {
      return { min: now, max: now + 1, total: 1 };
    }

    const min = Math.min(
      ...ordered.map((item) => item.startedAt ?? item.createdAt),
    );
    const max = Math.max(
      ...ordered.map(
        (item) =>
          item.finishedAt ??
          (item.status === "running"
            ? now
            : (item.startedAt ?? item.createdAt)),
      ),
    );

    return { min, max, total: Math.max(1, max - min) };
  }, [ordered, now]);

  const getPosition = (item: QueueItem) => {
    const start = item.startedAt ?? item.createdAt;
    const end =
      item.finishedAt ?? (item.status === "running" ? now : start + 1);
    const left = ((start - range.min) / range.total) * 100;
    const width = Math.max(
      0.8,
      ((Math.max(end, start + 1) - start) / range.total) * 100,
    );
    return { left: `${left}%`, width: `${width}%` };
  };

  const getInterval = (item: QueueItem) => {
    const start = item.startedAt ?? item.createdAt;
    const end =
      item.finishedAt ?? (item.status === "running" ? now : start + 1);
    return { start, end: Math.max(end, start + 1) };
  };

  const lanes = useMemo(() => {
    const byName = new Map<string, QueueItem[]>();
    ordered.forEach((item) => {
      const list = byName.get(item.optionName) ?? [];
      list.push(item);
      byName.set(item.optionName, list);
    });
    return Array.from(byName.entries()).map(([name, items]) => ({
      name,
      items: items.sort(
        (a, b) => (a.startedAt ?? a.createdAt) - (b.startedAt ?? b.createdAt),
      ),
    }));
  }, [ordered]);

  const firstStartTime = ordered[0]?.startedAt ?? ordered[0]?.createdAt;

  const formatDelay = (startTime?: number) => {
    if (!startTime || !firstStartTime) return "-";
    return `${startTime - firstStartTime} ms`;
  };

  const getDurationValue = (item: QueueItem) => {
    const start = item.startedAt;
    if (!start) return null;
    const end = item.finishedAt ?? (item.status === "running" ? now : start);
    return Math.max(0, end - start);
  };

  const serviceSummary = useMemo(() => {
    return lanes.map((lane) => {
      const durations = lane.items
        .map((item) => getDurationValue(item))
        .filter((value): value is number => value !== null);

      const tracks: QueueItem[][] = [];
      lane.items.forEach((item) => {
        const currentInterval = getInterval(item);

        let assigned = false;
        for (const track of tracks) {
          const last = track[track.length - 1];
          const lastInterval = getInterval(last);
          if (lastInterval.end <= currentInterval.start) {
            track.push(item);
            assigned = true;
            break;
          }
        }

        if (!assigned) {
          tracks.push([item]);
        }
      });

      const min = durations.length ? Math.min(...durations) : null;
      const max = durations.length ? Math.max(...durations) : null;
      const avg = durations.length
        ? Math.round(
            durations.reduce((acc, value) => acc + value, 0) / durations.length,
          )
        : null;

      const sortedDurations = durations.slice().sort((a, b) => a - b);
      const p10 = sortedDurations.length
        ? getPercentile(sortedDurations, 10)
        : null;
      const p90 = sortedDurations.length
        ? getPercentile(sortedDurations, 90)
        : null;

      return {
        service: lane.name,
        items: lane.items,
        tracks,
        min,
        max,
        avg,
        p10,
        p90,
        count: lane.items.length,
      };
    });
  }, [lanes, now]);

  return (
    <section className="panel">
      <h2>Request Timeline</h2>
      {lanes.length === 0 ? (
        <p className="empty">Sin eventos registrados.</p>
      ) : (
        <div className="timeline-scroll">
          <div className="timeline-body" style={{ minWidth: BAR_W + 360 }}>
            <div className="timeline-events-title">Resumen por servicio</div>
            <table className="table timeline-summary-table">
              <thead>
                <tr>
                  <th>Servicio</th>
                  <th>Llamadas</th>
                  <th>Minimo</th>
                  <th>Maximo</th>
                  <th>Avg</th>
                  <th>P10</th>
                  <th>P90</th>
                  <th>Cant</th>
                </tr>
              </thead>
              <tbody>
                {serviceSummary.map((row) => (
                  <tr key={row.service}>
                    <td>{row.service}</td>
                    <td className="timeline-summary-track-cell">
                      <div
                        className="timeline-summary-tracks"
                        style={{ minWidth: BAR_W }}
                      >
                        {row.tracks.map((track, trackIndex) => (
                          <div
                            className="timeline-track lane"
                            key={`${row.service}-${trackIndex}`}
                          >
                            {[0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map(
                              (p) => (
                                <span
                                  className="timeline-guide"
                                  key={p}
                                  style={{ left: `${p * 100}%` }}
                                />
                              ),
                            )}
                            {track.map((item) => (
                              <div
                                className={`timeline-bar status-${item.status}`}
                                key={item.queueId}
                                style={getPosition(item)}
                                title={`${item.optionName} | #${item.queueId} | Inicio ${formatTimeMs(item.startedAt ?? item.createdAt)} | Duracion ${formatDuration(item.startedAt, item.finishedAt)} | Estado ${item.status}`}
                              >
                                <span className="timeline-duration">
                                  #{item.queueId}
                                </span>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td>{formatMetric(row.min)}</td>
                    <td>{formatMetric(row.max)}</td>
                    <td>{formatMetric(row.avg)}</td>
                    <td>{formatMetric(row.p10)}</td>
                    <td>{formatMetric(row.p90)}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td />
                  <td className="timeline-ruler-footer-cell">
                    <div
                      className="timeline-ruler timeline-ruler-inline"
                      style={{ minWidth: BAR_W }}
                    >
                      {TICK_POINTS.map((p) => (
                        <span
                          className="timeline-ruler-mark"
                          key={`summary-footer-${p}`}
                          style={{ left: `${p * 100}%` }}
                        >
                          {Math.round(p * range.total)} ms
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="timeline-events-title">Eventos</div>
            <table className="table timeline-events-table">
              <thead>
                <tr>
                  <th>Nro</th>
                  <th>Servicio</th>
                  <th>Timeline</th>
                  <th>Status</th>
                  <th>Start Time</th>
                  <th>Duration</th>
                  <th>Delay</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((item) => (
                  <tr className={`status-${item.status}`} key={item.queueId}>
                    <td>{item.queueId}</td>
                    <td>{item.optionName}</td>
                    <td className="timeline-events-track-cell">
                      <div
                        className="timeline-track"
                        style={{ minWidth: BAR_W }}
                      >
                        {[0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map(
                          (p) => (
                            <span
                              className="timeline-guide"
                              key={p}
                              style={{ left: `${p * 100}%` }}
                            />
                          ),
                        )}
                        <div
                          className={`timeline-bar status-${item.status}`}
                          style={getPosition(item)}
                          title={`${item.optionName} | Inicio +${(item.startedAt ?? item.createdAt) - range.min}ms | Duracion ${formatDuration(item.startedAt, item.finishedAt)} | Estado ${item.status}`}
                        />
                      </div>
                    </td>
                    <td className={`timeline-status status-${item.status}`}>
                      {getStatusLabel(item)}
                    </td>
                    <td className="timeline-start-time">
                      {formatTimeMs(item.startedAt ?? item.createdAt)}
                    </td>
                    <td className="timeline-response-time">
                      {formatDuration(item.startedAt, item.finishedAt)}
                    </td>
                    <td className="timeline-delay-time">
                      {formatDelay(item.startedAt ?? item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td />
                  <td />
                  <td className="timeline-ruler-footer-cell">
                    <div
                      className="timeline-ruler timeline-ruler-inline"
                      style={{ minWidth: BAR_W }}
                    >
                      {TICK_POINTS.map((p) => (
                        <span
                          className="timeline-ruler-mark"
                          key={`events-footer-${p}`}
                          style={{ left: `${p * 100}%` }}
                        >
                          {Math.round(p * range.total)} ms
                        </span>
                      ))}
                    </div>
                  </td>
                  <td />
                  <td />
                  <td />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export const TimelineWithCopy = ({
  queue,
  onRunPullRequest,
}: TimelineProps) => {
  const [isCopying, setIsCopying] = useState(false);
  const captureRef = useRef<HTMLDivElement | null>(null);

  const copyAsImage = async () => {
    const captureNode = captureRef.current;
    if (!captureNode || isCopying) return;

    setIsCopying(true);
    try {
      const { default: html2canvas } = await import("html2canvas");

      captureNode.classList.add("timeline-capture-mode");
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => resolve());
        });
      });

      const canvas = await html2canvas(captureNode, {
        backgroundColor: "#ffffff",
        scale: Math.max(2, window.devicePixelRatio || 1),
        useCORS: true,
        logging: false,
      });

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) {
        throw new Error("No se pudo generar el PNG del timeline.");
      }

      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `timeline-${Date.now()}.png`;
        link.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      captureNode.classList.remove("timeline-capture-mode");
      setIsCopying(false);
    }
  };

  return (
    <>
      <div className="timeline-toolbar">
        <button onClick={onRunPullRequest}>Run</button>
        <button
          type="button"
          className="copy-timeline-btn"
          onClick={() => {
            void copyAsImage();
          }}
          disabled={queue.length === 0 || isCopying}
        >
          {isCopying ? "Copiando..." : "Copiar como imagen"}
        </button>
      </div>
      <div className="timeline-capture-area" ref={captureRef}>
        <Timeline queue={queue} onRunPullRequest={onRunPullRequest} />
      </div>
    </>
  );
};
