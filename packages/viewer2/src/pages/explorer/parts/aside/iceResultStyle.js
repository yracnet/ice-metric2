import styled from "styled-components";

export const IceStatsBlock = styled.div`
  border-bottom: 1px solid var(--mantine-color-default-border);
  padding: 6px 8px;

  .ice-stats-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, auto));
    gap: 5px 20px;
    align-items: start;
  }

  .ice-card-title {
    margin: 0 0 6px;
    color: var(--mantine-color-dimmed);
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .ice-summary-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 10px;
  }

  .ice-summary-table td {
    padding: 2px 4px;
    border: 1px solid var(--mantine-color-default-border);
  }

  .ice-summary-label {
    color: var(--mantine-color-dimmed);
    width: 70%;
  }

  .ice-summary-value {
    font-family: monospace;
    font-weight: 600;
    text-align: right;
    width: 30%;
  }

  .ice-metrics-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 10px;
  }

  .ice-metrics-table th,
  .ice-metrics-table td {
    padding: 2px 4px;
    text-align: center;
  }

  .ice-metrics-table thead th {
    color: var(--mantine-color-dimmed);
    font-size: 9px;
    font-weight: 700;
  }

  .ice-metric-name {
    text-align: left !important;
    color: var(--mantine-color-dimmed);
    font-family: monospace;
    font-weight: 600;
  }

  .ice-metric-value {
    font-family: monospace;
  }

  .right {
    text-align: right !important;
  }

  .ice-footer {
    margin-top: 8px;
    border-top: 1px solid var(--mantine-color-default-border);
    padding-top: 6px;
  }

  .ice-distribution-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 10px;
  }

  .ice-distribution-table th,
  .ice-distribution-table td {
    padding: 2px 4px;
    text-align: center;
    border: 1px solid var(--mantine-color-default-border);
  }

  .ice-distribution-table thead th {
    color: var(--mantine-color-dimmed);
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .ice-distribution-table tbody td:first-child {
    text-align: left;
    font-family: monospace;
    font-weight: 600;
  }

  .ice-distribution-table .dist-low {
    background: var(--mantine-color-green-light);
    color: var(--mantine-color-green-light-color);
  }

  .ice-distribution-table .dist-mid {
    background: var(--mantine-color-yellow-light);
    color: var(--mantine-color-yellow-light-color);
  }

  .ice-distribution-table .dist-high {
    background: var(--mantine-color-red-light);
    color: var(--mantine-color-red-light-color);
  }

  @media (max-width: 720px) {
    .ice-stats-grid {
      grid-template-columns: 1fr;
    }
  }
`;
