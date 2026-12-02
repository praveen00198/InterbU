import React from 'react';

/**
 * 100% offline SVG bar chart visualizing category scores, paired with an accessible caption.
 */
export function ScoreBarChart({ categoryScores }) {
  const items = [
    { label: 'Technical', value: categoryScores?.technical ?? 0, color: '#2563EB' },
    { label: 'Communication', value: categoryScores?.communication ?? 0, color: '#0EA5E9' },
    { label: 'Problem Solving', value: categoryScores?.problemSolving ?? 0, color: '#10B981' },
    { label: 'Behavioral', value: categoryScores?.behavioral ?? 0, color: '#F59E0B' },
  ];

  const width = 520;
  const height = 210;
  const maxBarHeight = 135;

  return (
    <figure className="space-y-3">
      <svg
        role="img"
        aria-label="Category performance bar chart showing Technical, Communication, Problem Solving, and Behavioral scores out of 100"
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-xl h-auto mx-auto"
      >
        <title>Interview Category Scores</title>
        {/* Horizontal reference gridlines */}
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = 160 - (tick / 100) * maxBarHeight;
          return (
            <g key={tick}>
              <line x1="40" y1={y} x2={width - 20} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x="10" y={y + 4} fontSize="11" fill="#64748B">
                {tick}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {items.map((item, idx) => {
          const clamped = Math.max(0, Math.min(100, Number(item.value) || 0));
          const barHeight = (clamped / 100) * maxBarHeight;
          const x = 68 + idx * 112;
          const y = 160 - barHeight;
          return (
            <g key={item.label}>
              <rect x={x} y={y} width="58" height={barHeight} rx="6" fill={item.color} />
              <text
                x={x + 29}
                y={y - 6}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#1E293B"
              >
                {clamped}%
              </text>
              <text
                x={x + 29}
                y={184}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#475569"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-xs text-center text-muted-foreground">
        Category breakdown out of 100 based on local LLaMA turn evaluations.
      </figcaption>
    </figure>
  );
}
