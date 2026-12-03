// Captures the landing page product screenshots (apps/web/public/landing) from a demo workspace.
// Needs a demo API on :3004 (SEED_DEMO_DATA, ALLOW_MOCK_SERVICES, mock queue and storage,
// INTERNAL_SERVICE_KEY=demo-local-internal-key) and web on :5177 proxying to it; see docs/DESIGN.md.
// Usage: node scripts/capture-landing-screens.mjs <outDir>  (THEMES=light|dark, default both)
// Then convert <outDir>/raw/*.png with cwebp -q 78 -resize 1440 0.
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const WEB = 'http://localhost:5177';
const API = 'http://localhost:3004/api/v1';
const KEY = 'demo-local-internal-key';
const OUT = process.argv[2];
const RAW = `${OUT}/raw`;
mkdirSync(RAW, { recursive: true });
const fx = readFileSync('e2e/support/clauseFixture.ts', 'utf8');
const [, EMAIL, PASSWORD] = fx.match(/manager: \{ email: '([^']+)', password: '([^']+)'/);

const j = async (r) => {
  if (!r.ok) throw new Error(`${r.url} ${r.status} ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
};
const login = await j(
  await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  }),
);
const H = { 'content-type': 'application/json', Authorization: `Bearer ${login.accessToken}` };
const org = JSON.parse(Buffer.from(login.accessToken.split('.')[1], 'base64url')).organizationId;

function pdfNaming(lines) {
  const esc = (s) => s.replace(/[\\()]/g, (c) => `\\${c}`);
  const stream = lines
    .map((l, i) => `BT /F1 11 Tf 72 ${760 - i * 16} Td (${esc(l)}) Tj ET`)
    .join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let body = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = body.length;
  body +=
    `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
    offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  body += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body);
}
let TENDER = null;
async function upload(bidId, fileName, documentType) {
  const pdf = pdfNaming([
    `Notice: ${TENDER.title}`,
    `Tender Number: ${TENDER.tenderNumber}`,
    'Tendering Authority: Example Highways Authority',
  ]);
  const up = await j(
    await fetch(`${API}/bids/${bidId}/upload-url`, {
      method: 'POST',
      headers: H,
      body: JSON.stringify({
        fileName,
        mimeType: 'application/pdf',
        sizeBytes: pdf.length,
        documentType,
      }),
    }),
  );
  await fetch(
    up.uploadUrl.startsWith('http') ? up.uploadUrl : `http://localhost:3004${up.uploadUrl}`,
    { method: 'PUT', body: pdf },
  );
  await j(
    await fetch(`${API}/bids/${bidId}/documents/confirm`, {
      method: 'POST',
      headers: H,
      body: JSON.stringify({ documentId: up.documentId }),
    }),
  );
  return up.documentId;
}

// Seed: a tender with the golden extraction (clauses, conflicts, page text) and a corrigendum.
const bid = await j(
  await fetch(`${API}/bids`, {
    method: 'POST',
    headers: H,
    body: JSON.stringify({
      companyId: 'comp_acme_infra_001',
      title: 'Four-laning of NH-48, Package 3 (example)',
      tenderNumber: `NH48/PKG3/${Date.now() % 100000}`,
      tenderingAuthority: 'Example Highways Authority',
      estimatedValueRupees: 4_850_000_000,
      submissionDeadline: '2027-01-20',
    }),
  }),
);
const bidId = bid.bidId;
TENDER = bid;
const docId = await upload(bidId, 'NIT_NH48_Package3.pdf', 'NIT');
const ev = JSON.parse(
  readFileSync('packages/shared-types/fixtures/extraction-completed.phase1.json', 'utf8'),
);
const done = await j(
  await fetch(`${API}/internal/extraction-completed`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-internal-service-key': KEY },
    body: JSON.stringify({
      ...ev,
      organizationId: org,
      companyId: 'comp_acme_infra_001',
      bidId,
      documentId: docId,
      chunks: ev.chunks.map((c) => ({ ...c, id: `${c.id}_${docId}`, chunkId: `${c.id}_${docId}` })),
    }),
  }),
);
if (done.status !== 'COMPLETED') throw new Error(JSON.stringify(done));
const corrId = await upload(bidId, 'Corrigendum_1.pdf', 'CORRIGENDUM');
const { clauses } = await j(await fetch(`${API}/bids/${bidId}/clauses`, { headers: H }));
const byTitle = (t) => clauses.find((c) => c.title === t);
const emd = byTitle('Earnest Money Deposit');
const validity = byTitle('Bid validity');
const ref = (c) => ({
  clauseId: c.id,
  title: c.title,
  clauseRef: c.clauseRef,
  page: c.pages.primary,
});

// Example corrigendum result (the AI comparison needs the worker; the card is the real component).
const amendments = {
  bidId,
  corrigenda: [
    {
      documentId: corrId,
      documentName: 'Corrigendum_1.pdf',
      uploadedAt: new Date().toISOString(),
      hasPageText: true,
      analyzedAt: new Date().toISOString(),
    },
  ],
  changes: [
    {
      id: 'cc1',
      documentId: corrId,
      documentName: 'Corrigendum_1.pdf',
      changeType: 'DEADLINE',
      page: 1,
      quote: 'The last date for online submission of bids is extended to 03.02.2027, 15:00 hrs.',
      summary: 'Bid due date moves from 20 Jan 2027 to 3 Feb 2027, 15:00.',
      target: null,
    },
    {
      id: 'cc2',
      documentId: corrId,
      documentName: 'Corrigendum_1.pdf',
      changeType: 'MODIFIED',
      page: 1,
      quote: 'Bid validity shall be 180 days from the last date of submission.',
      summary: 'Bid validity increases from 120 to 180 days.',
      target: validity ? ref(validity) : null,
    },
    {
      id: 'cc3',
      documentId: corrId,
      documentName: 'Corrigendum_1.pdf',
      changeType: 'ADDED',
      page: 2,
      quote: 'Bidders shall submit a site visit certificate signed by the Engineer-in-Charge.',
      summary: 'New requirement: a site visit certificate.',
      target: null,
    },
  ],
  decisionEvaluatedAt: new Date(Date.now() - 86_400_000).toISOString(),
  reEvaluationRequired: true,
};
const chatReply = {
  conversationId: 'conv_example',
  message: {
    id: 'msg_example',
    conversationId: 'conv_example',
    organizationId: org,
    role: 'assistant',
    createdAt: new Date().toISOString(),
    content:
      'The EMD is stated in the tender as a bank guarantee, valid beyond the bid validity period. The amount and validity are on the pages cited below.',
    citations: emd
      ? [
          {
            citationId: 'c1',
            sourceType: 'TENDER_DOCUMENT',
            documentId: docId,
            documentName: 'NIT_NH48_Package3.pdf',
            pageNumber: emd.pages.primary,
            clauseReference: emd.clauseRef,
            verbatimQuote: emd.quote,
          },
        ]
      : [],
  },
};

const shots = [];
const b = await chromium.launch();
for (const theme of (process.env.THEMES ?? 'light,dark').split(',')) {
  const ctx = await b.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
    colorScheme: theme,
  });
  await ctx.addInitScript((t) => localStorage.setItem('tenderpulse_theme', t), theme);
  const p = await ctx.newPage();
  await p.route('**/api/v1/bids/*/amendments', (r) => r.fulfill({ json: amendments }));
  await p.route('**/api/v1/chat/messages', (r) => r.fulfill({ json: chatReply }));
  const signIn = async () => {
    await p.goto(`${WEB}/login`);
    await p.getByLabel('Email address').fill(EMAIL);
    await p.getByLabel('Password').fill(PASSWORD);
    await p.keyboard.press('Enter');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'));
  };
  await signIn();
  const go = async (url, wait) => {
    await p.goto(url);
    await p.waitForTimeout(wait);
    if (p.url().includes('/login')) {
      await signIn();
      await p.goto(url);
      await p.waitForTimeout(wait);
    }
  };
  const snap = async (name, target) => {
    const f = `${RAW}/${name}-${theme}.png`;
    try {
      await (target ?? p).screenshot({ path: f, timeout: 8000 });
      shots.push(f);
    } catch (e) {
      console.log('FAIL', name, p.url());
      await p.screenshot({ path: `${RAW}/FAIL-${name}-${theme}.png` });
    }
  };

  await go(`${WEB}/bids/${bidId}/clauses?clause=${emd.id}`, 1500);
  await snap('extract');
  await go(`${WEB}/bids/${bidId}/clauses`, 1500);
  await snap('review');
  await go(`${WEB}/bids/${bidId}/conflicts`, 1500);
  await snap('conflicts');
  await go(`${WEB}/bids/bid-nhai-44-001`, 2000);
  await snap('decision', p.locator('#eligibility-verdict'));
  await go(`${WEB}/bids/${bidId}`, 2000);
  await snap('corrigendum', p.getByTestId('corrigendum-changes'));
  await go(`${WEB}/company-profile`, 2000);
  await snap('evidence');
  await go(`${WEB}/bids/${bidId}`, 1500);
  try {
    await p.getByRole('button', { name: /ask copilot/i }).click({ timeout: 8000 });
  } catch {
    console.log('no copilot button');
  }
  await p.waitForTimeout(800);
  const box = p.locator('textarea').last();
  if (await box.count())
    await box.fill('What EMD does this tender ask for, and where is it stated?');
  if (await box.count()) await box.press('Enter');
  await p.waitForTimeout(1500);
  await snap('chat');
  await ctx.close();
}
await b.close();
console.log(JSON.stringify({ bidId, shots: shots.length }));
