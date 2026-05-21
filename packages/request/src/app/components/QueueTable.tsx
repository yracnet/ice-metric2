import { useMemo } from "react";
import type { QueueItem } from "../types";

type QueueTableProps = {
  queue: QueueItem[];
  onClear: () => void;
};

export const QueueTable = ({ queue, onClear }: QueueTableProps) => {
  const ordered = useMemo(
    () => [...queue].sort((a, b) => b.queueId - a.queueId),
    [queue],
  );

  const getResponseTime = (startedAt?: number, finishedAt?: number) => {
    if (!startedAt) return "-";
    const end = finishedAt ?? Date.now();
    return `${end - startedAt} ms`;
  };

  return (
    <section className="panel">
      <div className="queue-header">
        <h2>Queue</h2>
        <button className="clear-queue" onClick={onClear} type="button">
          Limpiar Queue
        </button>
      </div>
      <p className="muted">Estado actual de la cola de solicitudes.</p>
      <table className="table">
        <thead>
          <tr>
            <th>ID Cola</th>
            <th>Request</th>
            <th>Estado</th>
            <th>Tiempo respuesta</th>
            <th>HTTP</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          {ordered.length === 0 ? (
            <tr>
              <td colSpan={6} className="empty-cell">
                Cola vacia.
              </td>
            </tr>
          ) : (
            ordered.map((item) => (
              <tr className={`status-${item.status}`} key={item.queueId}>
                <td>{item.queueId}</td>
                <td>{item.optionName}</td>
                <td>{item.status}</td>
                <td>{getResponseTime(item.startedAt, item.finishedAt)}</td>
                <td>{item.httpStatus ?? "-"}</td>
                <td>{item.errorMessage ?? "-"}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </section>
  );
};
