import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { initDatabase } from '@/common/database/database.provider.js';
import { createDrizzle, type DrizzleDb } from '@/common/database/database.module.js';
import * as schema from '@/common/database/schema.js';
import { TenantContextHolder } from '@/common/security/TenantContext.js';
import { ensureOrganizations } from '@/test/support/organizations.js';
import { ServiceUnavailableError } from '@/common/errors/errors.js';
import { CorrigendumRepository } from '../corrigendum.repository.js';
import { CorrigendumService } from '../corrigendum.service.js';
import type {
  AiCorrigendumClient,
  AiCorrigendumDiffResponse,
} from '../application/AiCorrigendumClient.js';
import { BidsQueries } from '../bids.queries.js';
import { ClausesRepository } from '@/modules/compliance/clauses.repository.js';
import { toClause } from '@/modules/compliance/application/clause-model.js';

const ORG = 'org_corr';
const BID = 'bid_corr';

const item = (id: string, documentId: string, title: string) => ({
  id,
  bidId: BID,
  organizationId: ORG,
  documentId,
  category: 'TECHNICAL',
  title,
  description: title,
  executionRules: {},
  provenance: {},
  clauseRef: id === 'ci_due' ? '2.1' : null,
  primaryPage: 3,
});

describe('CorrigendumService', () => {
  let db: DrizzleDb;
  let diff: ReturnType<typeof vi.fn>;
  let service: CorrigendumService;
  const run = <T>(fn: () => Promise<T>) =>
    TenantContextHolder.run({ organizationId: ORG, userId: 'usr_1', role: 'BID_MANAGER' }, fn);

  beforeEach(async () => {
    const pg = new PGlite();
    await initDatabase(pg, {
      seedUsers: false,
      seedFullProfile: false,
      seedBidsAndCompliance: false,
    });
    db = createDrizzle(pg);
    await ensureOrganizations(db, ORG);
    await db
      .insert(schema.companies)
      .values({ id: 'comp_corr', organizationId: ORG, legalName: 'C' });
    await db.insert(schema.bids).values({
      id: BID,
      organizationId: ORG,
      companyId: 'comp_corr',
      title: 'T',
      tenderNumber: 'T-1',
      tenderingAuthority: 'A',
      estimatedValueRupees: 1,
    });
    const doc = (id: string, documentType: string) => ({
      id,
      bidId: BID,
      organizationId: ORG,
      fileName: `${id}.pdf`,
      storagePath: id,
      fileSizeBytes: 1,
      mimeType: 'application/pdf',
      documentType,
    });
    await db
      .insert(schema.tenderDocuments)
      .values([doc('doc_nit', 'NIT'), doc('doc_corr', 'CORRIGENDUM')]);
    await db
      .insert(schema.complianceItems)
      .values([
        item('ci_due', 'doc_nit', 'Bid due date'),
        item('ci_seven', 'doc_nit', 'Bid security form'),
        item('ci_from_corr', 'doc_corr', 'Site visit certificate'),
      ]);
    diff = vi.fn();
    service = new CorrigendumService(new CorrigendumRepository(db), {
      diff,
    } as unknown as AiCorrigendumClient);
  });

  const addPageText = () =>
    db.insert(schema.tenderDocumentChunks).values(
      ['Due date extended to 20 May.', 'Clause 7 stands deleted.'].map((content, i) => ({
        id: `chk_${i}`,
        organizationId: ORG,
        bidId: BID,
        documentId: 'doc_corr',
        chunkIndex: i,
        content,
        pageNumber: i + 1,
      })),
    );

  const answer = (changes: AiCorrigendumDiffResponse['changes']): AiCorrigendumDiffResponse => ({
    corrigendum_document_id: 'doc_corr',
    changes,
    rejected: 0,
  });

  it('refuses to compare a corrigendum that has no page text yet', async () => {
    await expect(run(() => service.analyze(BID))).rejects.toThrow(/finished extraction/);
    expect(diff).not.toHaveBeenCalled();
    const listed = await run(() => service.list(BID));
    expect(listed.corrigenda).toEqual([
      expect.objectContaining({ documentId: 'doc_corr', hasPageText: false, analyzedAt: null }),
    ]);
  });

  it('sends only tender clauses, stores grounded changes and links them to clauses', async () => {
    await addPageText();
    diff.mockResolvedValue(
      answer([
        {
          change_type: 'DEADLINE',
          target_key: 'ci_due',
          page: 1,
          quote: 'Due date extended to 20 May.',
          summary: 'Due date moves to 20 May.',
        },
        {
          change_type: 'DELETED',
          target_key: 'ci_seven',
          page: 2,
          quote: 'Clause 7 stands deleted.',
          summary: 'Clause 7 withdrawn.',
        },
        {
          change_type: 'ADDED',
          target_key: 'ci_from_corr',
          page: 2,
          quote: 'x',
          summary: 'Not a tender clause.',
        },
      ]),
    );

    const result = await run(() => service.analyze(BID));

    const sent = diff.mock.calls[0]![0];
    expect(sent.clauses.map((c: { key: string }) => c.key).sort()).toEqual(['ci_due', 'ci_seven']);
    expect(sent.pages).toEqual([
      { page_number: 1, text: 'Due date extended to 20 May.' },
      { page_number: 2, text: 'Clause 7 stands deleted.' },
    ]);
    expect(result.changes.map((c) => [c.changeType, c.target?.clauseId ?? null])).toEqual([
      ['DEADLINE', 'ci_due'],
      ['DELETED', 'ci_seven'],
      ['ADDED', null],
    ]);
    expect(result.changes[0]!.target).toEqual({
      clauseId: 'ci_due',
      title: 'Bid due date',
      clauseRef: '2.1',
      page: 3,
    });
    expect(result.corrigenda[0]!.analyzedAt).not.toBeNull();
    expect(result.reEvaluationRequired).toBe(false); // never evaluated: nothing to re-run

    const amended = await new ClausesRepository(db).listAmendedClauseIds(BID, ORG);
    expect([...amended].sort()).toEqual(['ci_due', 'ci_seven']);
    const [row] = await db.select().from(schema.complianceItems).limit(1);
    expect(toClause(row!, [], false, true).flags).toContain('AMENDED');
    expect([...(await new BidsQueries(db).listClauseIdsDeletedByCorrigendum(BID, ORG))]).toEqual([
      'ci_seven',
    ]);
  });

  it('flags a bid decision that predates the comparison', async () => {
    await addPageText();
    await db.insert(schema.bidDecisions).values({
      id: 'dec_1',
      bidId: BID,
      organizationId: ORG,
      profileVersionId: 'v1',
      verdict: 'GO',
      state: 'AI_PROPOSED',
      readinessScore: 1,
      response: {},
      createdAt: new Date(Date.now() - 60_000),
    });
    diff.mockResolvedValue(
      answer([
        { change_type: 'MODIFIED', target_key: 'ci_due', page: 1, quote: 'q', summary: 's' },
      ]),
    );
    const result = await run(() => service.analyze(BID));
    expect(result.decisionEvaluatedAt).not.toBeNull();
    expect(result.reEvaluationRequired).toBe(true);
  });

  it('keeps the previous result when the AI cannot answer', async () => {
    await addPageText();
    diff.mockResolvedValueOnce(
      answer([
        { change_type: 'MODIFIED', target_key: 'ci_due', page: 1, quote: 'q', summary: 's' },
      ]),
    );
    await run(() => service.analyze(BID));
    diff.mockRejectedValueOnce(new ServiceUnavailableError('down'));

    await expect(run(() => service.analyze(BID))).rejects.toThrow(ServiceUnavailableError);
    expect((await run(() => service.list(BID))).changes).toHaveLength(1);
  });

  it('rejects a bid of another organisation', async () => {
    await expect(
      TenantContextHolder.run({ organizationId: 'org_other', userId: 'u', role: 'ADMIN' }, () =>
        service.list(BID),
      ),
    ).rejects.toThrow(/not found/);
  });
});
