// ComparisonStats.jsx

import React from "react";
import styled from "styled-components";

const Container = styled.section`
  padding: 10px 2px 5px 2px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 10px;
  .metric {
    padding-bottom: 6px;
    border-bottom: 1px solid #d9dee3;
    display: grid;
    grid-template-columns: 1fr 1fr;
    .metric-label {
      display: block;
      margin-bottom: 2px;
      letter-spacing: 0.04em;
      color: #5f6b76;
      font-size: 9.5pt;
    }

    .metric-value {
      font-weight: 600;
      color: #111;
      font-size: 10pt;
    }
  }
`;

export default function ComparisonStats({
  responses,
  cells,
  pearson,
  spearman,
  xAxisOptions = [],
  yAxisOptions = [],
}) {
  return (
    <Container>
      <div className="metric">
        <span className="metric-label">Respuestas</span>
        <span className="metric-value">{responses}</span>
      </div>
      <div className="metric">
        <span className="metric-label">Celdas (X,Y)</span>
        <span className="metric-value">{cells}</span>
      </div>
      <div className="metric correlation spearman">
        <span className="metric-label">ρ de Spearman</span>
        <span className="metric-value">{spearman.toFixed(3)}</span>
      </div>
    </Container>
  );
}
