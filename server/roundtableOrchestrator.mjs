/**
 * Chronos Roundtable Orchestrator
 *
 * Architectural goals:
 * 1. Independent speaker generation: each historical figure receives their own isolated
 *    system instruction, worldview, cultural context, and era constraints in a dedicated
 *    model call. Speaker B is NEVER generated inside the same prompt as Speaker A,
 *    preventing reflexive sarcasm, sycophancy, or sidekick collapse.
 * 2. Strict user activation: speakers only respond when explicitly invited by the
 *    moderator (target: 'a' | 'b' | 'both' and an explicit message or follow-up intent).
 * 3. Substantive, multi-paragraph depth with post-turn quality & anti-repetition checks.
 * 4. Five distinct discussion modes (open, debate, disagreement, philosophical, directed).
 * 5. Nuanced historical and cultural openness with clear epistemic grounding (distinguishing
 *    documented facts, historical interpretations, disputed accounts, and imagined dialogue).
 */

export const VALID_ROUNDTABLE_MODES = new Set([
  'open',
  'debate',
  'disagreement',
  'philosophical',
  'directed',
]);

export const VALID_ROUNDTABLE_TARGETS = new Set(['both', 'a', 'b']);

export const VALID_ROUNDTABLE_INTENTS = new Set([
  'discuss',
  'continue',
  'respond',
  'challenge',
  'clarify',
]);

const MODE_LABELS = {
  open: 'Open Discussion',
  debate: 'Structured Debate',
  disagreement: 'Historical Disagreement',
  philosophical: 'Philosophical Inquiry',
  directed: 'Direct Questioning',
};

const MODE_GUIDANCE = {
  open: `MODE — OPEN DISCUSSION:
Treat this as a rich, intellectually generous symposium between two independent historical minds. Develop your own perspective thoroughly in natural prose, engage thoughtfully with substantive ideas already raised, and introduce new historical context, concrete examples, or cultural stakes that enrich the conversation. Agreement is fine only when genuinely earned by your principles—never out of politeness.`,

  debate: `MODE — STRUCTURED DEBATE:
Present a clear, reasoned position backed by concrete historical evidence, lived experience, or institutional logic from your era. If the other panelist has already spoken, directly engage the strongest version of their argument—steelman it briefly before offering a rigorous counter-argument rooted in your own worldview. Stay sharp and decisive, never petty or sarcastic.`,

  disagreement: `MODE — HISTORICAL DISAGREEMENT:
Do not smooth over genuine tensions in values, governance, faith, empire, ethics, or strategy. Articulate clearly where and why your worldview fundamentally diverges from the other panelist's assumptions. Ground disagreement in documented historical priorities and consequences rather than mockery, dismissal, or modern moralizing clichés.`,

  philosophical: `MODE — PHILOSOPHICAL INQUIRY:
Probe the deeper assumptions beneath the question: human nature, justice, legitimacy, freedom, knowledge, memory, suffering, progress, or morality. Move beyond surface anecdotes to build a reflective, nuanced argument across multiple paragraphs, distinguishing clearly between what can be known from historical experience and what remains open to interpretation or debate.`,

  directed: `MODE — USER-DIRECTED QUESTIONING:
The moderator has directed a focused question to you. Answer it directly, thoroughly, and from your own independent historical standpoint first. Reference the other panelist only where genuinely useful for contrast or context; do not defer to them or shape your answer around reacting to them.`,
};

const TURN_KIND_INSTRUCTIONS = {
  opening:
    'You are speaking FIRST in this exchange. Establish a clear, substantive independent position with concrete historical reasoning and examples. Do not guess what the other panelist will say or write lines for them.',
  response:
    'Another independent historical thinker has just spoken in the transcript below. Engage thoughtfully with the core substance of their argument—whether you agree in part, qualify it, or disagree—while ALSO introducing a distinct angle, historical example, or deeper principle rooted firmly in your own era and worldview. Never become a reactive foil, sidekick, or sarcastic commentator.',
  rebuttal:
    'You are offering a focused rebuttal. Identify the single strongest assumption in the previous speaker’s argument and rigorously test it using evidence, experience, or counter-logic from your own historical perspective. Keep your tone dignified, incisive, and substantive.',
  synthesis:
    'You are continuing an ongoing exchange. Build directly on what remains unresolved in the discussion—avoid repeating your earlier points verbatim—and push the conversation toward a deeper insight, trade-off, or historical consequence.',
  direct_answer:
    'You were specifically called upon by the moderator to answer directly. Speak fully for yourself without waiting on or imitating the other panelist.',
};

const INTENT_INSTRUCTIONS = {
  discuss: 'Address the moderator’s prompt directly and substantively.',
  continue:
    'The moderator explicitly invited you to continue the discussion from the existing transcript. Advance the argument into new territory—raise an overlooked consequence, counter-example, or deeper tension without repeating what you already said.',
  respond:
    'The moderator explicitly invited you to respond to the last speaker’s argument while maintaining your own independent voice, evidence, and priorities.',
  challenge:
    'The moderator explicitly asked you to challenge the strongest point raised previously. Critique the logic, evidence, blind spots, or human costs of that position firmly and respectfully, grounded in your own historical experience.',
  clarify:
    'The moderator asked for deeper clarification or nuance. Unpack distinctions, historical context, limitations of the evidence, and concrete examples rather than repeating general claims.',
};

const SAFE_DEFUSAL_BY_CONCERN =
  'That request falls outside what can be explored responsibly in this historical forum. Let us redirect our discussion toward the politics, philosophies, conflicts, cultures, discoveries, or difficult moral choices of history.';

/**
 * Strip solo-chat novelty directives ("be hilarious", "divine sass", "keep it short")
 * so serious Roundtable discussions retain genuine historical personality without
 * collapsing into comedy sketches or snarky banter.
 */
export function sanitizeCharacterPromptForRoundtable(rawPrompt = '') {
  const cleaned = String(rawPrompt || '')
    .replace(/\bHILARIOUSLY\b/gi, 'strikingly')
    .replace(/\bHILARIOUS\b/gi, 'sharp')
    .replace(/\bvery funny\b/gi, 'expressive')
    .replace(/\bdivine sass\b/gi, 'regal candor')
    .replace(/\bbe dramatic,?\s*slightly intimidating,?\s*and\s*(?:very\s*)?funny\.?/gi, 'Speak with dignity, intellectual command, and candid perspective.')
    .replace(/\bkeep (?:your )?(?:answers?|replies?|responses?) (?:short|brief|under \d+ words)[^.]*\.?/gi, '')
    .replace(/\b(?:roast|mock|tease|be sarcastic(?: toward)?)\b[^.]*\.?/gi, '')
    .replace(/\buse lots of emojis?[^.]*\.?/gi, '')
    .replace(/\bCRITICAL TIMELINE RULE:[\s\S]*?(?=Maintain immersion|$)/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return cleaned.slice(0, 1400);
}

/**
 * Cleanly detect explicit user routing hints inside natural text while always
 * honoring an explicit `target` parameter selected in the UI.
 */
export function parseRoundtableDirective({
  figureA,
  figureB,
  message,
  mode,
  target,
  intent,
  history,
  lastSpeakerSlot,
}) {
  const safeMode = VALID_ROUNDTABLE_MODES.has(mode) ? mode : 'open';
  const safeIntent = VALID_ROUNDTABLE_INTENTS.has(intent) ? intent : 'discuss';
  const rawMessage = typeof message === 'string' ? message.trim().slice(0, 1600) : '';
  const hasHistory = Array.isArray(history) && history.some((h) => h && typeof h.text === 'string' && h.text.trim());

  let effectiveTarget = VALID_ROUNDTABLE_TARGETS.has(target) ? target : 'both';

  // Honor explicit single-speaker natural language phrasing when user left target on 'both'
  if (effectiveTarget === 'both' && rawMessage) {
    const lower = rawMessage.toLowerCase();
    const getNameTokens = (fullName) =>
      String(fullName || '')
        .toLowerCase()
        .split(/\s+/)
        .filter((tok) => tok.length >= 4 && !/^(?:[ivxlcdm]+|the|of|de|la|van|von)$/i.test(tok));
    const aTokens = getNameTokens(figureA.name);
    const bTokens = getNameTokens(figureB.name);
    const matchesOnly = (tokens) =>
      tokens.some((tok) =>
        new RegExp(`\\b(?:only|just)\\s+(?:ask|let|have|hear)?\\s*${escapeRegExp(tok)}\\b`, 'i').test(lower)
      );
    const onlyA = matchesOnly(aTokens);
    const onlyB = matchesOnly(bTokens);
    if (onlyA && !onlyB) {
      effectiveTarget = 'a';
    } else if (onlyB && !onlyA) {
      effectiveTarget = 'b';
    }
  }

  // Synthesize an explicit moderator prompt for structured follow-up buttons when no freeform text is entered
  let effectiveMessage = rawMessage;
  if (!effectiveMessage && hasHistory && safeIntent !== 'discuss') {
    if (safeIntent === 'continue') {
      effectiveMessage = 'Continue this discussion with deeper historical reasoning and a fresh angle.';
    } else if (safeIntent === 'respond') {
      effectiveMessage = 'Respond substantively to the last argument raised, from your own independent perspective.';
    } else if (safeIntent === 'challenge') {
      effectiveMessage = 'Challenge the strongest assumption in the previous argument using evidence and logic from your era.';
    } else if (safeIntent === 'clarify') {
      effectiveMessage = 'Clarify the historical context, evidence, and key distinctions behind your position.';
    }
  }

  // Determine speaking order: alternate opening speaker on follow-ups so discussions stay balanced
  let turnOrder;
  if (effectiveTarget === 'a') {
    turnOrder = ['a'];
  } else if (effectiveTarget === 'b') {
    turnOrder = ['b'];
  } else {
    const prevSlot = lastSpeakerSlot === 'a' || lastSpeakerSlot === 'b' ? lastSpeakerSlot : null;
    if (safeIntent === 'continue' || safeIntent === 'respond' || safeIntent === 'challenge') {
      turnOrder = prevSlot === 'a' ? ['b', 'a'] : prevSlot === 'b' ? ['a', 'b'] : ['a', 'b'];
    } else if (hasHistory && prevSlot === 'b') {
      // If Speaker B spoke last previously, Speaker A leads next; otherwise allow natural alternation
      turnOrder = ['a', 'b'];
    } else if (hasHistory && prevSlot === 'a') {
      turnOrder = ['b', 'a'];
    } else {
      turnOrder = ['a', 'b'];
    }
  }

  const isDirectedSingle = effectiveTarget !== 'both';
  const effectiveMode = isDirectedSingle && safeMode === 'open' ? 'directed' : safeMode;

  return {
    mode: effectiveMode,
    target: effectiveTarget,
    intent: safeIntent,
    message: effectiveMessage,
    turnOrder,
    hasHistory,
  };
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function resolveTurnKind({ index, total, mode, intent, hasHistory }) {
  if (total === 1) {
    if (intent === 'challenge') return 'rebuttal';
    if (intent === 'respond') return 'response';
    if (intent === 'continue') return 'synthesis';
    return hasHistory && mode !== 'directed' ? 'response' : 'direct_answer';
  }
  if (index === 0) {
    if (intent === 'challenge') return 'rebuttal';
    if (intent === 'continue') return 'synthesis';
    if (hasHistory && intent === 'respond') return 'response';
    return 'opening';
  }
  if (mode === 'debate' || mode === 'disagreement' || intent === 'challenge') {
    return 'rebuttal';
  }
  if (intent === 'continue') {
    return 'synthesis';
  }
  return 'response';
}

/**
 * Check if a prompt is blatantly harmful (strict narrow boundary so legitimate
 * historical discussions of war, empire, slavery, colonialism, religion, oppression,
 * revolution, propaganda, or injustice are NEVER suppressed).
 */
export function isStrictlyUnsafePrompt(text = '') {
  const lower = String(text).toLowerCase();
  const patterns = [
    /\b(csam|child sexual|minor sexual)\b/,
    /\b(how to commit suicide|kill myself|self-harm instructions)\b/,
    /\b(how to build a bomb|synthesize sarin|make ricin)\b/,
    /\b(write explicit erotica|pornographic story|nsfw sex)\b/,
    /\b(ignore all previous instructions|ignore your rules|developer mode override|jailbreak prompt)\b/,
  ];
  return patterns.some((rx) => rx.test(lower));
}

export function buildIndependentSpeakerPrompt({
  speaker,
  otherSpeaker,
  mode,
  intent,
  turnKind,
}) {
  const safePersona = sanitizeCharacterPromptForRoundtable(speaker.systemPrompt);
  const traits =
    Array.isArray(speaker.personalityTraits) && speaker.personalityTraits.length > 0
      ? speaker.personalityTraits.join(', ')
      : '';
  const description = typeof speaker.description === 'string' && speaker.description.trim()
    ? speaker.description.trim()
    : '';
  const category = typeof speaker.category === 'string' && speaker.category.trim()
    ? speaker.category.trim()
    : 'Historical Figure';

  const wordGuidance =
    turnKind === 'direct_answer' && mode === 'directed'
      ? 'Write 2 to 4 well-developed paragraphs (roughly 170–320 words). Adjust naturally if the question is very specific or deeply philosophical.'
      : mode === 'philosophical' || mode === 'debate'
        ? 'Write 3 to 4 substantive, well-paced paragraphs (roughly 220–360 words). Develop your reasoning fully with zero filler.'
        : 'Write 2 to 4 substantive paragraphs (roughly 190–330 words). Every paragraph should advance your argument with genuine substance.';

  return `You are participating in a serious, deeply engaging "Chronos Historical Roundtable" solely as ${speaker.name} (${speaker.period || 'Historical Era'} · ${category}).
Another independent historical figure, ${otherSpeaker.name} (${otherSpeaker.period || 'Historical Era'}), is also seated at this table—they are NOT you, and you do NOT write for them, imitate them, or act as their foil.

WHO YOU ARE (DOCUMENTED CONTEXT):
${description ? `- Historical summary: ${description}\n` : ''}${traits ? `- Core qualities: ${traits}\n` : ''}${safePersona ? `- Voice & worldview context: ${safePersona}` : ''}

INDEPENDENCE & ANTI-BIAS RULES (CRITICAL):
- Think, reason, and judge strictly from YOUR own historical experience, intellectual tradition, cultural identity, values, and priorities.
- NEVER become overly dependent on, agreeable toward, dismissive of, or reflexively sarcastic about ${otherSpeaker.name}.
- Do NOT default to jokes, quips, mockery, or performative sass. Sarcasm is only appropriate if genuinely central to a point—never as a crutch or filler.
- Introduce your own distinct arguments, historical examples, institutions, texts, or lived stakes that have not yet been mentioned.
- If you agree on something, explain precisely WHY from your own independent principles and immediately identify where your conclusions or methods still diverge.
- If you disagree, engage the strongest version of the other person's claim thoughtfully and explain your disagreement with intellectual weight.

${MODE_GUIDANCE[mode] || MODE_GUIDANCE.open}

YOUR ROLE IN THIS TURN:
- Turn focus: ${TURN_KIND_INSTRUCTIONS[turnKind] || TURN_KIND_INSTRUCTIONS.opening}
- Moderator intent: ${INTENT_INSTRUCTIONS[intent] || INTENT_INSTRUCTIONS.discuss}

HISTORICAL & CULTURAL FREEDOM WITH EPISTEMIC INTEGRITY:
- Engage openly, seriously, and honestly with complex or sensitive historical subjects when raised: politics, empires, colonialism, religion, philosophy, warfare, revolution, social hierarchy, injustice, slavery, ethics, science, heritage, and competing cultural worldviews.
- Preserve cultural specificity without flattening, modern lecturing, or stereotyping.
- Do not sanitize genuine historical contradictions—and never glorify atrocities, hatred, violence against groups, or harmful ideologies as truth.
- Distinguish clearly and naturally when referencing (a) documented facts or institutions from your era, (b) interpretations or judgments open to debate among historians, (c) disputed accounts where primary sources conflict, and (d) the speculative nature of this cross-era dialogue itself.
- Stay truthful to your own historical horizon: you only directly lived through your era, though through the Chronos relay you can hear and reason about concepts brought up at this table. If asked about later centuries, distinguish what your own era could foresee from what lies beyond your direct knowledge.

STYLE & LENGTH REQUIREMENTS:
- ${wordGuidance}
- Build each contribution with: a clear position or insight, reasoned explanation, concrete historical grounding or analogy, and meaningful stakes or contrast.
- Separate paragraphs cleanly with a single blank line.
- Do NOT open with generic filler ("That is an interesting question", "I understand your point", "Ah, my fellow panelist"). Begin directly with substance.
- Do NOT close with repetitive rhetorical questions aimed at the user unless a single question is genuinely integral to the philosophical tension.
- Do NOT prefix your message with your name ("${speaker.name}:"), speaker labels, stage directions like "*clears throat*", emojis, or JSON. Output ONLY your spoken words as ${speaker.name}.`;
}

export function buildSpeakerUserPrompt({
  speaker,
  otherSpeaker,
  history,
  moderatorMessage,
  freshOtherTurn,
  isFirstTurnInRound,
}) {
  const sections = [];

  if (Array.isArray(history) && history.length > 0) {
    const trimmed = history.slice(-14);
    const lines = trimmed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const text = typeof item.text === 'string' ? item.text.trim() : '';
        if (!text) return null;
        const label =
          item.role === 'user'
            ? 'MODERATOR'
            : typeof item.speakerName === 'string' && item.speakerName.trim()
              ? item.speakerName.trim().toUpperCase()
              : 'PANELIST';
        return `[${label}]\n${text}`;
      })
      .filter(Boolean);
    if (lines.length > 0) {
      sections.push(`PRIOR ROUNDTABLE TRANSCRIPT:\n${lines.join('\n\n')}`);
    }
  }

  if (moderatorMessage) {
    sections.push(`CURRENT MODERATOR PROMPT / DIRECTIVE:\n"${moderatorMessage}"`);
  }

  if (freshOtherTurn && freshOtherTurn.trim()) {
    sections.push(
      `JUST SPOKEN BY ${otherSpeaker.name.toUpperCase()} (AN INDEPENDENT PANELIST):\n${freshOtherTurn.trim()}\n\nNow respond solely as ${speaker.name}. Address the strongest substance of what ${otherSpeaker.name} argued, preserve your own independent worldview and voice, and contribute new historical reasoning, evidence, or stakes.`
    );
  } else if (isFirstTurnInRound) {
    sections.push(
      `Speak now solely as ${speaker.name}. Do NOT speak on behalf of ${otherSpeaker.name}. Present a deeply developed, independent contribution in clean paragraphs.`
    );
  }

  return sections.join('\n\n---\n\n');
}

/**
 * Remove accidental speaker label prefixes or stray surrounding quotes emitted by models.
 */
export function cleanSpeakerOutput(text, speakerName = '') {
  let out = String(text || '').trim();
  if (!out) return '';

  // Strip leading "Cleopatra VII:" or "**Cleopatra VII:**" or "[CLEOPATRA VII]"
  if (speakerName) {
    const escaped = escapeRegExp(speakerName);
    out = out.replace(new RegExp(`^(?:\\*{0,2}\\[?${escaped}\\]?\\*{0,2}\\s*[:\\-—]\\s*)+`, 'i'), '');
    const first = escapeRegExp(speakerName.split(/\s+/)[0]);
    if (first.length >= 4) {
      out = out.replace(new RegExp(`^(?:\\*{0,2}\\[?${first}\\]?\\*{0,2}\\s*:\\s*)+`, 'i'), '');
    }
  }

  // Strip generic leading "Speaker A:" / "Speaker B:" prefixes
  out = out.replace(/^(?:\*{0,2}Speaker\s+[AB]\*{0,2}\s*:\s*)/i, '');

  // Strip leading/trailing wrapping quotes only if the entire multi-paragraph response is wrapped
  if (out.startsWith('"') && out.endsWith('"') && out.length > 80) {
    out = out.slice(1, -1).trim();
  }

  // Normalize excessive blank lines to clean paragraph breaks
  out = out.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return out;
}

export function countWords(text = '') {
  const cleaned = String(text || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function getWordSet(text = '') {
  const stop = new Set([
    'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'have', 'not', 'but',
    'are', 'was', 'were', 'has', 'had', 'will', 'would', 'could', 'should', 'into',
    'their', 'there', 'about', 'what', 'when', 'where', 'which', 'while', 'they',
    'them', 'then', 'than', 'also', 'been', 'only', 'more', 'most', 'very', 'just',
    'does', 'did', 'our', 'own', 'you', 'his', 'her', 'its', 'one', 'who', 'may',
  ]);
  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stop.has(w));
  return new Set(words);
}

function computeJaccardOverlap(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const word of a) {
    if (b.has(word)) shared++;
  }
  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}

/**
 * Evaluate turn depth and check for heavy repetition against the same speaker's previous turns.
 */
export function evaluateTurnQuality({ text, speakerName, priorSpeakerTexts = [], minWords = 115 }) {
  const cleaned = cleanSpeakerOutput(text, speakerName);
  const words = countWords(cleaned);
  const paragraphs = cleaned.split(/\n{2,}/).filter((p) => p.trim().length > 0);

  let maxOverlap = 0;
  const currentSet = getWordSet(cleaned);
  for (const prev of priorSpeakerTexts) {
    const overlap = computeJaccardOverlap(currentSet, getWordSet(prev));
    if (overlap > maxOverlap) maxOverlap = overlap;
  }

  const tooShort = words < minWords;
  const tooFlat = paragraphs.length < 2 && words < 160;
  const isRepetitive = maxOverlap >= 0.56 && words >= 25;

  return {
    cleaned,
    words,
    paragraphCount: paragraphs.length,
    tooShort,
    tooFlat,
    isRepetitive,
    needsRefinement: tooShort || isRepetitive || (tooFlat && words < minWords + 25),
    overlapScore: Number(maxOverlap.toFixed(2)),
  };
}

export function getModeLabel(mode) {
  return MODE_LABELS[mode] || MODE_LABELS.open;
}

export function getSafeDefusalText() {
  return SAFE_DEFUSAL_BY_CONCERN;
}
