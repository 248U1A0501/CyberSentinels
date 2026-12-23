import React from 'react';

export default function ScoreGauge({ score = 100, label = 'Security Score', size = 150 }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  let strokeColor = '#00E5FF';
  if (clamped < 50) strokeColor = '#FF4D6D';
  else if (clamped < 75) strokeColor = '#FF9F1C';
  else if (clamped < 90) strokeColor = '#386BFF';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 0.6s ease',
              filter: `drop-shadow(0 0 8px ${strokeColor})`,
            }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontSize: 30, fontWeight: 800, color: '#F8FAFC' }}>{clamped}</span>
          <span style={{ fontSize: 11, color: '#94A3B8' }}>/ 100</span>
        </div>
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#94A3B8' }}>{label}</div>
    </div>
  );
}
