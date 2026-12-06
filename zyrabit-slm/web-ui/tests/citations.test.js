import assert from 'node:assert/strict';
import test from 'node:test';
import {
    citationsFor,
    renderCitations,
    splitThought,
    stripEvidenceMarkers,
} from '../src/ui/citations.js';

const EVIDENCE_ID = '11111111-1111-4111-8111-111111111111';

test('a greeting with no sources does not render a citation block', () => {
    const html = renderCitations(citationsFor({ decision: 'conversation-greeting', sources: [] }, 'Hola'));
    assert.equal(html, '');
});

test('a document answer shows file, page, and passage without a collapsed sources panel', () => {
    const answer = `El doble gasto se resuelve con un libro mayor.\n[EVIDENCE:${EVIDENCE_ID}]`;
    const citations = citationsFor({
        decision: 'evidence-query',
        sources: [{
            evidence_id: EVIDENCE_ID,
            filename: 'bitcoin.pdf',
            locator: { page: 2 },
            excerpt: 'A peer-to-peer timestamp server solves double-spending.',
        }],
    }, answer);
    const html = renderCitations(citations);
    const prose = stripEvidenceMarkers(answer);

    assert.equal(prose.includes('[EVIDENCE:'), false);
    assert.match(prose, /doble gasto/);
    assert.match(html, /bitcoin\.pdf/);
    assert.match(html, /pág\. 2/);
    assert.match(html, /timestamp server/);
    assert.match(html, /Pasaje citado/);
    assert.equal(html.includes('<details'), false);
    assert.equal(html.includes('Sources ·'), false);
});

test('the think disclosure stays separate from the answer and the citation', () => {
    const raw = `<think>comparo páginas</think>Respuesta citada.\n[EVIDENCE:${EVIDENCE_ID}]`;
    const { thoughtText, answerText } = splitThought(raw);
    assert.equal(thoughtText, 'comparo páginas');
    assert.equal(stripEvidenceMarkers(answerText).includes('comparo páginas'), false);
    assert.equal(citationsFor({
        sources: [{ evidence_id: EVIDENCE_ID, filename: 'notas.md', locator: { page: 1 }, excerpt: 'nota' }],
    }, answerText).length, 1);
});

test('abstention with no sources keeps the refusal and adds no citation block', () => {
    const refusal = 'No encontré un pasaje o evidencia suficiente en el documento seleccionado.';
    assert.equal(renderCitations(citationsFor({
        decision: 'abstention-insufficient-evidence',
        sources: [],
    }, refusal)), '');
    assert.match(stripEvidenceMarkers(refusal), /No encontré un pasaje/);
});
