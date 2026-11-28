import React from 'react';

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  color: string;
  percentage?: number;
  formattedValue?: string;
}

interface MultiDonutChartProps {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  activeId?: string | null;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  centerLabel: string;
  centerValue: string;
  centerPercent?: string;
  emptyLabel?: string;
}

export const MultiDonutChart: React.FC<MultiDonutChartProps> = ({
  segments,
  size = 248,
  strokeWidth = 30,
  activeId,
  onHover,
  onSelect,
  centerLabel,
  centerValue,
  centerPercent,
  emptyLabel = 'No data',
}) => {
  const nonZero = segments.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  const center = size / 2;
  const radius = (size - strokeWidth) / 2 - 4;
  const circumference = 2 * Math.PI * radius;
  const gapPx = nonZero.length > 1 ? 4 : 0;

  let cumulativeLength = 0;

  const activeSegment = activeId ? nonZero.find((s) => s.id === activeId) : undefined;
  const displayLabel = activeSegment ? activeSegment.label : centerLabel;
  const displayValue = activeSegment?.formattedValue ?? centerValue;
  const displayPercent = activeSegment
    ? `${((activeSegment.value / total) * 100).toFixed(1)}%`
    : centerPercent;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible -rotate-90"
        role="img"
        aria-label={displayLabel}
      >
        {/* Base track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth={strokeWidth}
        />

        {total > 0 &&
          nonZero.map((segment) => {
            const rawLen = (segment.value / total) * circumference;
            const visibleLen = Math.max(0, rawLen - gapPx);
            const offset = -cumulativeLength - gapPx / 2;
            cumulativeLength += rawLen;

            const isActive = activeId === segment.id;
            const isDimmed = Boolean(activeId && activeId !== segment.id);

            return (
              <circle
                key={segment.id}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${visibleLen} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
                onMouseEnter={() => onHover?.(segment.id)}
                onMouseLeave={() => onHover?.(null)}
                onClick={() => onSelect?.(segment.id)}
                style={{
                  opacity: isDimmed ? 0.35 : 1,
                  transition:
                    'opacity 180ms cubic-bezier(0.16, 1, 0.3, 1), stroke-width 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                  cursor: onSelect || onHover ? 'pointer' : 'default',
                }}
              />
            );
          })}
      </svg>

      {/* Center readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        {total === 0 ? (
          <span className="text-xs font-medium text-slate-400">{emptyLabel}</span>
        ) : (
          <>
            <span className="max-w-[130px] truncate text-[11px] font-medium text-slate-500">
              {displayLabel}
            </span>
            <span className="mt-0.5 font-mono text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {displayValue}
            </span>
            {displayPercent && (
              <span className="mt-0.5 font-mono text-xs font-medium text-teal-700 tabular-nums">
                {displayPercent}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};

interface RingDonutProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
  centerLabel?: string;
  centerSublabel?: string;
  textSizeClass?: string;
}

export const RingDonut: React.FC<RingDonutProps> = ({
  percentage,
  size = 64,
  strokeWidth = 6,
  color,
  trackColor = '#E2E8F0',
  centerLabel,
  centerSublabel,
  textSizeClass = 'text-xs',
}) => {
  const safePct = Number.isFinite(percentage) ? Math.max(0, percentage) : 0;
  const visualPct = Math.min(100, safePct);
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (visualPct / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-mono font-semibold text-slate-900 tabular-nums leading-none ${textSizeClass}`}>
          {centerLabel ?? `${Math.round(safePct)}%`}
        </span>
        {centerSublabel && (
          <span className="mt-1 text-[10px] font-medium text-slate-500 leading-none">
            {centerSublabel}
          </span>
        )}
      </div>
    </div>
  );
};
