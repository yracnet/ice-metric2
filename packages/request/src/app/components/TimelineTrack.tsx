import styled from "styled-components";
import type { QueueItem } from "../types";

export type TimelineTrackItem = {
  id: number;
  status: QueueItem["status"];
  left: string;
  width: string;
  title: string;
  label?: string;
};

const GUIDE_POINTS = [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];

type TimelineTrackProps = {
  minWidth: number;
  items: TimelineTrackItem[];
  isLane?: boolean;
};

const TrackScope = styled.div<{ $minWidth: number; $isLane: boolean }>`
  .timeline-track-root {
    position: relative;
    border: none;
    margin: 0;
    width: 100%;
    min-width: ${({ $minWidth }) => `${$minWidth}px`};
    min-height: ${({ $isLane }) => ($isLane ? "10px" : "15px")};
    height: ${({ $isLane }) => ($isLane ? "10px" : "100%")};
    padding: 5px;
    background: #ececec;
  }

  .timeline-track-guide {
    position: absolute;
    top: 0;
    bottom: 0;
    border-left: 1px solid #7d7d7d;
    opacity: 0.55;
  }

  .timeline-track-bar {
    position: absolute;
    top: 2px;
    bottom: 2px;
    border-radius: 5px;
    border: none;
    display: flex;
    align-items: center;
    overflow: hidden;

    &.status-success {
      background: #23994196;
    }

    &.status-error {
      background: #bd6d6d;
    }

    &.status-running {
      background: #cac9f8;
    }

    &.status-pending {
      background: #ebe9e9;
    }
  }

  .timeline-track-duration {
    color: #111;
    font-size: 9px;
    white-space: nowrap;
    padding-left: 5px;
  }
`;

export const TimelineTrack = ({
  minWidth,
  items,
  isLane = false,
}: TimelineTrackProps) => {
  return (
    <TrackScope $minWidth={minWidth} $isLane={isLane}>
      <div className="timeline-track-root">
        {GUIDE_POINTS.map((p) => (
          <span
            className="timeline-track-guide"
            key={p}
            style={{ left: `${p * 100}%` }}
          />
        ))}
        {items.map((item) => (
          <div
            className={`timeline-track-bar status-${item.status}`}
            key={item.id}
            style={{ left: item.left, width: item.width }}
            title={item.title}
          >
            {item.label ? (
              <span className="timeline-track-duration">{item.label}</span>
            ) : null}
          </div>
        ))}
      </div>
    </TrackScope>
  );
};
