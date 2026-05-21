import type { RequestOption } from "../types";

type RequestPanelProps = {
  options: RequestOption[];
  enabledOptionIds: Set<number>;
  onEnqueue: (option: RequestOption) => void;
  onRunAll: () => void;
  onRunPullRequest: () => void;
  onToggleEnabled: (optionId: number, enabled: boolean) => void;
  onMoveUp: (optionId: number) => void;
  onMoveDown: (optionId: number) => void;
};

export const RequestPanel = ({
  options,
  enabledOptionIds,
  onEnqueue,
  onRunAll,
  onRunPullRequest,
  onToggleEnabled,
  onMoveUp,
  onMoveDown,
}: RequestPanelProps) => {
  return (
    <section className="panel">
      <h2>Request</h2>
      <p className="muted">
        Mueva la posicion de cada request y luego ejecute.
      </p>
      <div className="request-actions">
        <button className="run-pull" onClick={onRunPullRequest} type="button">
          Ejecutar pullRequest (delay)
        </button>
        <button className="run-all" onClick={onRunAll} type="button">
          Ejecutar Todos Segun Posicion
        </button>
      </div>
      <table className="table request-table">
        <thead>
          <tr>
            <th>Pos</th>
            <th></th>
            <th>ID</th>
            <th>Request</th>
            <th>Mover</th>
            <th>Accion</th>
          </tr>
        </thead>
        <tbody>
          {options.map((option, index) => (
            <tr key={option.id}>
              <td>{index + 1}</td>
              <td>
                <label className="request-enable">
                  <input
                    type="checkbox"
                    checked={enabledOptionIds.has(option.id)}
                    onChange={(event) =>
                      onToggleEnabled(option.id, event.target.checked)
                    }
                  />
                </label>
              </td>
              <td>{option.id}</td>
              <td>{option.name}</td>
              <td className="request-cell-move">
                <button
                  type="button"
                  className="move-btn"
                  onClick={() => onMoveUp(option.id)}
                  disabled={index === 0}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="move-btn"
                  onClick={() => onMoveDown(option.id)}
                  disabled={index === options.length - 1}
                >
                  ↓
                </button>
              </td>
              <td className="request-cell-action">
                <button
                  onClick={() => onEnqueue(option)}
                  type="button"
                  disabled={!enabledOptionIds.has(option.id)}
                >
                  Ejecutar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};
