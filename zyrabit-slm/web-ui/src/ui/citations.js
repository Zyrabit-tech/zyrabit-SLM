/**
 * Visible citations for chat answers (#137).
 * Evidence markers stay out of the prose; the passage sits next to the answer.
 */

const EVIDENCE_MARK = /\[EVIDENCE:([0-9a-fA-F-]{36})\]/g;

export function splitThought(text) {
    const raw = text || '';
    if (raw.includes('</think>')) {
        const parts = raw.split('</think>');
        return {
            thoughtText: parts[0].replace(/<think>/i, '').trim(),
            answerText: parts.slice(1).join('</think>').trim(),
        };
    }
    const open = raw.match(/<think>([\s\S]*)$/i);
    if (open) {
        return {
            thoughtText: open[1].trim(),
            answerText: raw.replace(/<think>[\s\S]*$/i, '').trim(),
        };
    }
    return { thoughtText: '', answerText: raw };
}

export function citedEvidenceIds(text) {
    return [...(text || '').matchAll(EVIDENCE_MARK)].map((match) => match[1]);
}

export function stripEvidenceMarkers(text) {
    return (text || '')
        .replace(/\n?\[EVIDENCE:[0-9a-fA-F-]{36}\]/g, '')
        .replace(/\n{0,2}(?:evidencia|evidence|fuente|source):\s*$/i, '')
        .trim();
}

export function locatorLabel(locator) {
    if (!locator || typeof locator !== 'object') return '';
    if (locator.page != null && locator.page !== '') return `pág. ${locator.page}`;
    if (locator.sheet) return `hoja ${locator.sheet}${locator.range ? ` ${locator.range}` : ''}`.trim();
    if (locator.slide != null && locator.slide !== '') return `diapositiva ${locator.slide}`;
    if (locator.paragraph != null && locator.paragraph !== '') return `párrafo ${locator.paragraph}`;
    if (locator.table != null && locator.table !== '') return `tabla ${locator.table}`;
    return '';
}

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

export function citationsFor(metadata, answerText) {
    const sources = Array.isArray(metadata?.sources) ? metadata.sources.filter((item) => item != null && item !== '') : [];
    if (!sources.length) return [];
    const ids = citedEvidenceIds(answerText);
    const byId = new Map(
        sources
            .filter((item) => item && typeof item === 'object' && item.evidence_id)
            .map((item) => [String(item.evidence_id), item]),
    );
    if (ids.length && byId.size) {
        const matched = ids.map((id) => byId.get(id)).filter(Boolean);
        if (matched.length) return matched;
    }
    return sources;
}

export function renderCitations(citations) {
    if (!citations.length) return '';
    const cards = citations.map((source) => {
        if (typeof source === 'string') {
            return `<article class="citation"><p class="citation-kicker">Pasaje citado</p><p class="citation-file">${escapeHtml(source)}</p></article>`;
        }
        const file = source.filename || 'documento';
        const where = locatorLabel(source.locator);
        const heading = where ? `${file} · ${where}` : file;
        const excerpt = source.excerpt
            ? `<p class="citation-excerpt">${escapeHtml(source.excerpt)}</p>`
            : '';
        return `<article class="citation"><p class="citation-kicker">Pasaje citado</p><p class="citation-file">${escapeHtml(heading)}</p>${excerpt}</article>`;
    }).join('');
    return `<aside class="citations" aria-label="Pasajes citados">${cards}</aside>`;
}
