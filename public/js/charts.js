// Handcrafted crisp responsive SVG charts (zero external charting dependencies)
import { escapeHtml, formatShortDate } from './api.js';

/**
 * Grouped bar chart comparing Student Score % vs Class Average % across subjects
 */
export function renderSubjectComparisonChart(items) {
  if (!items || items.length === 0) {
    return `<div class="empty-state">No subject marks yet to visualize.</div>`;
  }
  const width = 560;
  const height = 240;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 42;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const slotW = chartW / items.length;
  const barW = Math.min(26, Math.max(14, slotW * 0.28));

  const gridLines = [0, 25, 50, 75, 100].map(val => {
    const y = padT + chartH - (val / 100) * chartH;
    return `
      <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="${val === 75 ? '#FCD34D' : '#E4EAF3'}" stroke-width="1" ${val === 75 ? 'stroke-dasharray="4 4"' : ''}/>
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748B">${val}%</text>
    `;
  }).join('');

  const bars = items.map((item, idx) => {
    const cx = padL + slotW * idx + slotW / 2;
    const stuH = Math.max(2, (item.studentPct / 100) * chartH);
    const clsH = Math.max(2, (item.classAvgPct / 100) * chartH);
    const stuY = padT + chartH - stuH;
    const clsY = padT + chartH - clsH;
    const stuColor = item.studentPct < 75 ? '#D97706' : item.color || '#3B5BDB';

    return `
      <g>
        <title>${escapeHtml(item.name)}: Student ${item.studentPct}% vs Class Avg ${item.classAvgPct}%</title>
        <rect x="${cx - barW - 2}" y="${stuY}" width="${barW}" height="${stuH}" rx="5" fill="${stuColor}"/>
        <text x="${cx - barW / 2 - 2}" y="${stuY - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="${stuColor}">${item.studentPct}%</text>
        <rect x="${cx + 2}" y="${clsY}" width="${barW}" height="${clsH}" rx="5" fill="#CBD5E1"/>
        <text x="${cx}" y="${height - 18}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#334155">${escapeHtml(item.short)}</text>
      </g>
    `;
  }).join('');

  return `
    <div class="chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Subject performance compared to class average">
        ${gridLines}
        ${bars}
      </svg>
    </div>
    <div class="chart-legend">
      <span class="legend-chip"><span class="legend-swatch" style="background:#3B5BDB"></span>Student score (amber if &lt; 75%)</span>
      <span class="legend-chip"><span class="legend-swatch" style="background:#CBD5E1"></span>Class average</span>
      <span class="legend-chip"><span class="legend-swatch" style="background:#FCD34D;height:2px"></span>75% target benchmark</span>
    </div>
  `;
}

/**
 * Trend line chart for assessment percentages over time
 */
export function renderTrendLineChart(points, accent = '#3B5BDB') {
  if (!points || points.length === 0) {
    return `<div class="empty-state">Add assessments to see performance trends over time.</div>`;
  }
  const width = 560;
  const height = 215;
  const padL = 40;
  const padR = 24;
  const padT = 26;
  const padB = 42;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const minVal = Math.max(0, Math.min(...points.map(p => p.pct)) - 14);
  const maxVal = 100;
  const range = Math.max(10, maxVal - minVal);

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? padL + chartW / 2 : padL + (i / (points.length - 1)) * chartW;
    const y = padT + chartH - ((p.pct - minVal) / range) * chartH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = coords.length > 1
    ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
    : '';

  const ticks = 4;
  const grid = Array.from({ length: ticks + 1 }, (_, i) => {
    const val = Math.round(minVal + (range * i) / ticks);
    const y = padT + chartH - (i / ticks) * chartH;
    return `
      <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#E4EAF3" stroke-width="1"/>
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="#64748B">${val}%</text>
    `;
  }).join('');

  const xStep = coords.length > 9 ? 2 : 1;
  const dots = coords.map((c, i) => {
    const prev = coords[i - 1];
    const next = coords[i + 1];
    const isValley = prev && next && c.pct < prev.pct && c.pct < next.pct;
    const labelY = isValley && c.y + 18 < padT + chartH - 4 ? c.y + 18 : c.y - 11;
    const showDate = i === 0 || i === coords.length - 1 || i % xStep === 0;
    return `
      <g>
        <title>${escapeHtml(c.label)} (${formatShortDate(c.date)}): ${c.pct}%</title>
        <circle cx="${c.x}" cy="${c.y}" r="4.8" fill="#FFFFFF" stroke="${accent}" stroke-width="2.4"/>
        <text x="${c.x}" y="${labelY}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${accent}" paint-order="stroke" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round">${c.pct}%</text>
        ${showDate ? `<text x="${c.x}" y="${height - 14}" text-anchor="middle" font-size="9.8" fill="#64748B">${formatShortDate(c.date)}</text>` : ''}
      </g>
    `;
  }).join('');

  const gradId = 'trendGrad-' + accent.replace('#', '');
  return `
    <div class="chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Assessment score trend over time">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${accent}" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${grid}
        ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})"/>` : ''}
        ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        ${dots}
      </svg>
    </div>
  `;
}

/**
 * Compact circular ring progress indicator for attendance / overall rate
 */
export function renderDonutRing(pct, color = '#0D9488', label = 'Attendance') {
  const r = 42;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c - (clamped / 100) * c;
  return `
    <div style="display:flex;align-items:center;justify-content:center">
      <svg viewBox="0 0 110 110" width="110" height="110" role="img" aria-label="${escapeHtml(label)} ${clamped}%">
        <circle cx="55" cy="55" r="${r}" fill="none" stroke="#E4EAF3" stroke-width="10"/>
        <circle cx="55" cy="55" r="${r}" fill="none" stroke="${color}" stroke-width="10"
          stroke-linecap="round"
          stroke-dasharray="${c.toFixed(1)}"
          stroke-dashoffset="${offset.toFixed(1)}"
          transform="rotate(-90 55 55)"/>
        <text x="55" y="54" text-anchor="middle" font-size="22" font-weight="800" fill="#0F172A">${clamped}%</text>
        <text x="55" y="70" text-anchor="middle" font-size="10" font-weight="600" fill="#64748B">${escapeHtml(label)}</text>
      </svg>
    </div>
  `;
}
