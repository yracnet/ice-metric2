import { useMemo, useRef, useState } from "react";
import { options as requestOptions, pullRequest } from "./components/request";
import { QueueTable } from "./components/QueueTable";
import { RequestPanel } from "./components/RequestPanel";
import { TimelineWithCopy } from "./components/Timeline";
import "./index.css";
import type { QueueItem, RequestOption } from "./types";

const options = requestOptions as RequestOption[];
const pullRequestPlan = pullRequest as Array<{ name: string; delay: number }>;

export const App = () => {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [enabledOptionIds, setEnabledOptionIds] = useState<Set<number>>(
    () => new Set(options.map((option) => option.id)),
  );
  const [requestOrderIds, setRequestOrderIds] = useState<number[]>(() =>
    options.map((option) => option.id),
  );
  const nextIdRef = useRef(1);

  const optionsById = useMemo(() => {
    return new Map(options.map((option) => [option.id, option]));
  }, []);

  const optionsByName = useMemo(() => {
    return new Map(options.map((option) => [option.name, option]));
  }, []);

  const orderedOptions = useMemo(() => {
    return requestOrderIds
      .map((id) => optionsById.get(id))
      .filter((option): option is RequestOption => Boolean(option));
  }, [optionsById, requestOrderIds]);

  const updateQueueItem = (queueId: number, updates: Partial<QueueItem>) => {
    setQueue((current) =>
      current.map((item) =>
        item.queueId === queueId ? { ...item, ...updates } : item,
      ),
    );
  };

  const runRequest = async (option: RequestOption) => {
    if (!enabledOptionIds.has(option.id)) return;

    const queueId = nextIdRef.current;
    nextIdRef.current += 1;

    const createdAt = Date.now();
    setQueue((current) => [
      ...current,
      {
        queueId,
        optionId: option.id,
        optionName: option.name,
        createdAt,
        status: "pending",
      },
    ]);

    const startedAt = Date.now();
    updateQueueItem(queueId, { startedAt, status: "running" });

    try {
      const response = await option.cb();
      updateQueueItem(queueId, {
        finishedAt: Date.now(),
        status: response.ok ? "success" : "error",
        httpStatus: response.status,
        errorMessage: response.ok
          ? undefined
          : `Request failed with HTTP ${response.status}`,
      });
    } catch (error) {
      updateQueueItem(queueId, {
        finishedAt: Date.now(),
        status: "error",
        errorMessage:
          error instanceof Error ? error.message : "Unexpected error",
      });
    }
  };

  const runAllRequests = async () => {
    const enabled = orderedOptions.filter((option) =>
      enabledOptionIds.has(option.id),
    );

    enabled.forEach((option) => {
      void runRequest(option);
    });
  };

  const runPullRequestPlan = () => {
    setQueue([]);
    nextIdRef.current = 1;

    pullRequestPlan.forEach((row) => {
      const delayMs = Math.max(0, row.delay);
      window.setTimeout(() => {
        const target = optionsByName.get(row.name);
        if (!target) return;
        if (!enabledOptionIds.has(target.id)) return;
        void runRequest(target);
      }, delayMs);
    });
  };

  const moveOption = (optionId: number, direction: -1 | 1) => {
    setRequestOrderIds((current) => {
      const fromIndex = current.indexOf(optionId);
      if (fromIndex < 0) return current;

      const toIndex = fromIndex + direction;
      if (toIndex < 0 || toIndex >= current.length) return current;

      const next = [...current];
      [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
      return next;
    });
  };

  const toggleOptionEnabled = (optionId: number, enabled: boolean) => {
    setEnabledOptionIds((current) => {
      const next = new Set(current);
      if (enabled) {
        next.add(optionId);
      } else {
        next.delete(optionId);
      }
      return next;
    });
  };

  const clearQueue = () => {
    setQueue([]);
    nextIdRef.current = 1;
  };

  return (
    <main className="main">
      <div className="layout">
        <section className="bottom-grid">
          <TimelineWithCopy
            queue={queue}
            onRunPullRequest={runPullRequestPlan}
          />
        </section>
      </div>
    </main>
  );
};
