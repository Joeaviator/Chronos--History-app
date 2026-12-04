import { PrimarySourceAnalysis, ScholarStudyPack, VisualizerScene, WhatIfScenario } from '../types';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line ? `${line} ${words[n]}` : words[n];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      lineCount++;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line.slice(0, Math.max(0, line.length - 3))}...`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[n];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function loadCorsSafeImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    const timer = setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export async function downloadStudyPoster(scene: VisualizerScene): Promise<boolean> {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Background
  const bgGrad = ctx.createLinearGradient(0, 0, 1600, 1120);
  bgGrad.addColorStop(0, '#09111f');
  bgGrad.addColorStop(1, '#020617');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1600, 1120);

  // Subtle border frame
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 1536, 1056);

  // Header metadata
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(
    `CHRONOS STUDY CARD  ·  ${scene.era.toUpperCase()}  ·  ${scene.location.toUpperCase()}`,
    64,
    84
  );

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(scene.title.slice(0, 58), 64, 138);

  // Visual Frame (16:9 area on left)
  const imgX = 64;
  const imgY = 172;
  const imgW = 920;
  const imgH = 518;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(imgX, imgY, imgW, imgH, 20);
  ctx.clip();

  const loadedImg = await loadCorsSafeImage(scene.imageUrl);
  if (loadedImg) {
    const imgAspect = loadedImg.width / loadedImg.height;
    const boxAspect = imgW / imgH;
    let drawW = imgW;
    let drawH = imgH;
    let drawX = imgX;
    let drawY = imgY;
    if (imgAspect > boxAspect) {
      drawW = imgH * imgAspect;
      drawX = imgX - (drawW - imgW) / 2;
    } else {
      drawH = imgW / imgAspect;
      drawY = imgY - (drawH - imgH) / 2;
    }
    ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
    fallbackGrad.addColorStop(0, '#0f172a');
    fallbackGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.7)';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(scene.era, imgX + 36, imgY + 240);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = '18px sans-serif';
    wrapCanvasText(ctx, scene.imagePrompt || scene.description, imgX + 36, imgY + 280, imgW - 72, 28, 4);
  }
  ctx.restore();

  // Draw numbered hotspot pins onto image frame
  scene.hotspots.slice(0, 6).forEach((spot, index) => {
    const px = imgX + (Math.max(5, Math.min(95, spot.x)) / 100) * imgW;
    const py = imgY + (Math.max(8, Math.min(92, spot.y)) / 100) * imgH;
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#06b6d4';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#020617';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), px, py + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  });

  // Right column: Synthesis & Context
  const rightX = 1020;
  const rightW = 516;

  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('HISTORICAL SYNTHESIS', rightX, 198);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px sans-serif';
  const afterDescY = wrapCanvasText(ctx, scene.description, rightX, 232, rightW, 30, 7);

  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('WHY IT MATTERS', rightX, Math.max(afterDescY + 26, 460));

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '19px sans-serif';
  wrapCanvasText(ctx, scene.context, rightX, Math.max(afterDescY + 60, 494), rightW, 28, 7);

  // Bottom section: Annotated Hotspot Key
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(64, 728, 1472, 300, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('ANNOTATED ARTIFACT & DETAIL KEY', 92, 766);

  const spots = scene.hotspots.slice(0, 4);
  const colW = 340;
  spots.forEach((spot, idx) => {
    const sx = 92 + idx * (colW + 20);
    const sy = 804;
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.arc(sx + 12, sy - 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1), sx + 12, sy - 1);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(spot.label.slice(0, 26), sx + 32, sy);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '16px sans-serif';
    wrapCanvasText(ctx, spot.info, sx, sy + 32, colW - 8, 24, 6);
  });

  // Footer
  ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
  ctx.font = '14px sans-serif';
  ctx.fillText('Generated with Chronos Time-Travel Study Studio  ·  chronos.starvortexai.com', 64, 1066);

  const slug = scene.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'scene';

  const link = document.createElement('a');
  link.download = `chronos-study-${slug}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}

export interface StudyTranscriptMessage {
  role: 'user' | 'bot';
  senderName: string;
  text: string;
  status?: 'sending' | 'sent' | 'failed';
}

export function buildStudyMarkdown(
  figureName: string,
  figurePeriod: string,
  figureDescription: string,
  messages: StudyTranscriptMessage[]
): string {
  const cleanMessages = messages.filter((m) => m.status !== 'failed' && m.text.trim().length > 0);
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const lines: string[] = [
    `# Chronos Historical Interview Study Sheet`,
    ``,
    `- **Historical Figure:** ${figureName}`,
    `- **Era:** ${figurePeriod}`,
    `- **Summary:** ${figureDescription}`,
    `- **Date Exported:** ${dateStr}`,
    `- **Source:** Chronos Comm-Link (chronos.starvortexai.com)`,
    ``,
    `---`,
    ``,
    `## Interview Transcript`,
    ``,
  ];

  cleanMessages.forEach((m) => {
    const speaker = m.role === 'user' ? 'Student' : figureName;
    lines.push(`### ${speaker}`);
    lines.push(m.text.trim());
    lines.push('');
  });

  lines.push(`---`);
  lines.push(`*Tip: Verify specific dates and primary sources alongside this character roleplay when citing in school reports.*`);

  return lines.join('\n');
}

export function downloadStudyNotesMarkdown(
  figureName: string,
  figurePeriod: string,
  figureDescription: string,
  messages: StudyTranscriptMessage[]
): void {
  const md = buildStudyMarkdown(figureName, figurePeriod, figureDescription, messages);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = figureName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const link = document.createElement('a');
  link.href = url;
  link.download = `chronos-interview-${slug}.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildRoundtableMarkdown(
  figureAName: string,
  figureBName: string,
  messages: StudyTranscriptMessage[]
): string {
  const cleanMessages = messages.filter((m) => m.status !== 'failed' && m.text.trim().length > 0);
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const lines: string[] = [
    `# Chronos Historical Roundtable Study Notes`,
    ``,
    `- **Panelists:** ${figureAName} & ${figureBName}`,
    `- **Date Exported:** ${dateStr}`,
    `- **Source:** Chronos Pro Roundtable (chronos.starvortexai.com)`,
    ``,
    `---`,
    ``,
  ];

  cleanMessages.forEach((m) => {
    lines.push(`### ${m.role === 'user' ? 'Student Moderator' : m.senderName}`);
    lines.push(m.text.trim());
    lines.push('');
  });

  lines.push(`---`);
  lines.push(`*Tip: Compare how each leader or thinker's era shaped their perspective in this debate.*`);
  return lines.join('\n');
}

export function downloadRoundtableMarkdown(
  figureAName: string,
  figureBName: string,
  messages: StudyTranscriptMessage[]
): void {
  const md = buildRoundtableMarkdown(figureAName, figureBName, messages);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = `${figureAName}-vs-${figureBName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const link = document.createElement('a');
  link.href = url;
  link.download = `chronos-roundtable-${slug}.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildWhatIfMarkdown(scenario: WhatIfScenario): string {
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const lines: string[] = [
    `# Chronos What-If Simulation: ${scenario.title}`,
    ``,
    `- **Era:** ${scenario.era}`,
    `- **Premise:** ${scenario.premise}`,
    `- **Exported:** ${dateStr}`,
    ``,
    `## Point of Divergence`,
    scenario.pointOfDivergence,
    ``,
    `## Real History vs. Alternate Branch`,
    `- **What Actually Happened:** ${scenario.realHistorySummary}`,
    `- **Alternate Outcome:** ${scenario.alternateOutcomeSummary}`,
    ``,
    `## Ripple Timeline`,
    ...scenario.timelineStages.flatMap((s) => [`### ${s.timeframe} — ${s.headline}`, s.detail, '']),
    `## Verified Historical Fact`,
    scenario.keyHistoricalFact,
    ``,
  ];

  return lines.join('\n');
}

export function downloadWhatIfMarkdown(scenario: WhatIfScenario): void {
  const md = buildWhatIfMarkdown(scenario);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = scenario.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'branch';
  const link = document.createElement('a');
  link.href = url;
  link.download = `chronos-what-if-${slug}.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildScholarPackMarkdown(pack: ScholarStudyPack): string {
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const lines: string[] = [
    `# Chronos Scholar Study Pack: ${pack.topic}`,
    ``,
    `- **Era:** ${pack.era}`,
    `- **Level:** ${pack.difficulty}`,
    `- **Exported:** ${dateStr}`,
    ``,
    `## Executive Summary`,
    pack.summary,
    ``,
    `## Flashcards`,
    ...pack.flashcards.flatMap((c, i) => [
      `### ${i + 1}. ${c.term} (${c.eraOrDate})`,
      `- **Prompt:** ${c.frontPrompt}`,
      `- **Answer:** ${c.backAnswer}`,
      `- **Memory Hook:** ${c.memoryHook}`,
      ``,
    ]),
    `## Practice Quiz`,
    ...pack.quiz.flatMap((q, i) => [
      `### Q${i + 1}. ${q.question}`,
      ...q.options.map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}${idx === q.correctIndex ? ' *(Correct)*' : ''}`),
      `> **Explanation:** ${q.explanation}`,
      ``,
    ]),
    `## Essay Thesis Prompts`,
    ...pack.essayPrompts.map((p, i) => `${i + 1}. ${p}`),
    ``,
    `## Key Historical Evidence`,
    ...pack.keyEvidence.map((e) => `- ${e}`),
    ``,
  ];

  return lines.join('\n');
}

export function downloadScholarPackMarkdown(pack: ScholarStudyPack): void {
  const md = buildScholarPackMarkdown(pack);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = pack.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'study-pack';
  const link = document.createElement('a');
  link.href = url;
  link.download = `chronos-study-pack-${slug}.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildSourceAnalysisMarkdown(analysis: PrimarySourceAnalysis): string {
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return [
    `# Chronos Primary Source & Fact-Check Report: ${analysis.title}`,
    ``,
    `- **Origin / Era:** ${analysis.eraOrOrigin}`,
    `- **Exported:** ${dateStr}`,
    ``,
    `## Historical Context`,
    analysis.historicalContext,
    ``,
    `## Key Arguments & Takeaways`,
    ...analysis.keyArguments.map((arg) => `- ${arg}`),
    ``,
    `## Perspective & Bias Lens`,
    analysis.biasAndPerspective,
    ``,
    `## Fact-Check & Misconception Notes`,
    ...analysis.factCheckNotes.map((note) => `- ${note}`),
    ``,
    `## Citation-Ready Summary`,
    analysis.citationSummary,
    ``,
  ].join('\n');
}

export function downloadSourceAnalysisMarkdown(analysis: PrimarySourceAnalysis): void {
  const md = buildSourceAnalysisMarkdown(analysis);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = analysis.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'source-analysis';
  const link = document.createElement('a');
  link.href = url;
  link.download = `chronos-source-analysis-${slug}.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

