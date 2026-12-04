/**
 * CorrigendumService — compares a bid's corrigenda with its tender clauses through the AI
 * worker and serves the stored result. The AI decides what changed; this service only maps
 * clause keys back to compliance items and reports when the bid decision predates the result.
 */
import { Injectable, Inject } from '@nestjs/common';
import type {
  CorrigendumChange,
  CorrigendumChangeType,
  CorrigendumChangesResponse,
} from '@tenderpulse/shared-types';
import { TenantContextHolder } from '@/common/security/TenantContext.js';
import { BadRequestError, NotFoundError } from '@/common/errors/errors.js';
import type * as schema from '@/common/database/schema.js';
import { CorrigendumRepository } from './corrigendum.repository.js';
import { AiCorrigendumClient } from './application/AiCorrigendumClient.js';

const CORRIGENDUM = 'CORRIGENDUM';
const iso = (d: Date | string | null): string | null =>
  d === null ? null : d instanceof Date ? d.toISOString() : new Date(d).toISOString();

@Injectable()
export class CorrigendumService {
  constructor(
    @Inject(CorrigendumRepository) private readonly repo: CorrigendumRepository,
    @Inject(AiCorrigendumClient) private readonly ai: AiCorrigendumClient,
  ) {}

  private async context(bidId: string): Promise<string> {
    const orgId = TenantContextHolder.getRequired().organizationId;
    if (!(await this.repo.findBid(bidId, orgId)))
      throw new NotFoundError(`Bid '${bidId}' not found.`);
    return orgId;
  }

  async list(bidId: string): Promise<CorrigendumChangesResponse> {
    const orgId = await this.context(bidId);
    const [docs, rows, clauses, decision] = await Promise.all([
      this.repo.listDocuments(bidId, orgId),
      this.repo.listChanges(bidId, orgId),
      this.repo.listClauses(bidId, orgId),
      this.repo.findLatestDecision(bidId, orgId),
    ]);
    const corrigenda = docs.filter((d) => d.documentType === CORRIGENDUM);
    const names = new Map(docs.map((d) => [d.id, d.fileName]));
    const byId = new Map(clauses.map((c) => [c.id, c]));
    const statuses = await Promise.all(
      corrigenda.map(async (d) => ({
        documentId: d.id,
        documentName: d.fileName,
        uploadedAt: iso(d.uploadedAt) as string,
        hasPageText: (await this.repo.listPages(d.id, orgId)).length > 0,
        analyzedAt: iso(d.corrigendumAnalyzedAt),
      })),
    );
    const changes: CorrigendumChange[] = rows.map((r) => {
      const target = r.targetItemId ? byId.get(r.targetItemId) : undefined;
      return {
        id: r.id,
        documentId: r.documentId,
        documentName: names.get(r.documentId) ?? r.documentId,
        changeType: r.changeType as CorrigendumChangeType,
        page: r.pageNumber,
        quote: r.quote,
        summary: r.summary,
        target: target
          ? {
              clauseId: target.id,
              title: target.title,
              clauseRef: target.clauseRef ?? null,
              page: target.primaryPage ?? null,
            }
          : null,
      };
    });
    const lastChangeAt = Math.max(0, ...rows.map((r) => new Date(r.createdAt).getTime()));
    return {
      bidId,
      corrigenda: statuses,
      changes,
      decisionEvaluatedAt: decision ? iso(decision.createdAt) : null,
      reEvaluationRequired:
        decision !== null && lastChangeAt > new Date(decision.createdAt).getTime(),
    };
  }

  /** Compares every extracted corrigendum of the bid with the tender clauses (503 if the AI fails). */
  async analyze(bidId: string): Promise<CorrigendumChangesResponse> {
    const orgId = await this.context(bidId);
    const [docs, clauses] = await Promise.all([
      this.repo.listDocuments(bidId, orgId),
      this.repo.listClauses(bidId, orgId),
    ]);
    const corrigenda = docs.filter((d) => d.documentType === CORRIGENDUM);
    if (corrigenda.length === 0) {
      throw new BadRequestError('This bid has no corrigendum document to compare.');
    }
    const corrigendumIds = new Set(corrigenda.map((d) => d.id));
    const tenderClauses = clauses.filter((c) => !c.documentId || !corrigendumIds.has(c.documentId));
    const withText: { doc: schema.TenderDocument; pages: { page: number; text: string }[] }[] = [];
    for (const doc of corrigenda) {
      const pages = await this.repo.listPages(doc.id, orgId);
      if (pages.length > 0) withText.push({ doc, pages });
    }
    if (withText.length === 0) {
      throw new BadRequestError(
        'No corrigendum has finished extraction yet, so there is no page text to compare.',
      );
    }
    const keys = new Set(tenderClauses.map((c) => c.id));
    for (const { doc, pages } of withText) {
      const result = await this.ai.diff({
        corrigendum_document_id: doc.id,
        pages: pages.map((p) => ({ page_number: p.page, text: p.text })),
        clauses: tenderClauses.map((c) => ({
          key: c.id,
          clause_reference: c.clauseRef ?? null,
          page: c.primaryPage ?? null,
          title: c.title,
        })),
      });
      await this.repo.replaceChanges(
        doc,
        result.changes.map((c) => ({
          targetItemId: c.target_key && keys.has(c.target_key) ? c.target_key : null,
          changeType: c.change_type,
          pageNumber: c.page,
          quote: c.quote,
          summary: c.summary,
        })),
        new Date(),
      );
    }
    return this.list(bidId);
  }
}
