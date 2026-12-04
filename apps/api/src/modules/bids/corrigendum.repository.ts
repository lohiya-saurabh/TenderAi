/**
 * CorrigendumRepository — reads the inputs of a corrigendum diff (corrigendum pages, tender
 * clauses) and stores its result (corrigendum_changes, tender_documents.corrigendum_analyzed_at).
 */
import { Injectable, Inject } from '@nestjs/common';
import { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { and, asc, desc, eq } from 'drizzle-orm';
import { DRIZZLE_TOKEN, type DrizzleDb, createDrizzle } from '@/common/database/database.module.js';
import * as schema from '@/common/database/schema.js';

export interface NewCorrigendumChange {
  targetItemId: string | null;
  changeType: string;
  pageNumber: number;
  quote: string;
  summary: string;
}

@Injectable()
export class CorrigendumRepository {
  private readonly db: DrizzleDb;

  constructor(@Inject(DRIZZLE_TOKEN) db: DrizzleDb | PGlite) {
    this.db = 'select' in db ? (db as DrizzleDb) : createDrizzle(db as PGlite);
  }

  async findBid(bidId: string, orgId: string): Promise<schema.Bid | null> {
    const [bid] = await this.db
      .select()
      .from(schema.bids)
      .where(and(eq(schema.bids.id, bidId), eq(schema.bids.organizationId, orgId)));
    return bid ?? null;
  }

  async listDocuments(bidId: string, orgId: string): Promise<schema.TenderDocument[]> {
    return this.db
      .select()
      .from(schema.tenderDocuments)
      .where(
        and(
          eq(schema.tenderDocuments.bidId, bidId),
          eq(schema.tenderDocuments.organizationId, orgId),
        ),
      )
      .orderBy(asc(schema.tenderDocuments.uploadedAt));
  }

  /** Stored page text of one document, one entry per page in page order. */
  async listPages(documentId: string, orgId: string): Promise<{ page: number; text: string }[]> {
    const chunks = await this.db
      .select({
        page: schema.tenderDocumentChunks.pageNumber,
        content: schema.tenderDocumentChunks.content,
      })
      .from(schema.tenderDocumentChunks)
      .where(
        and(
          eq(schema.tenderDocumentChunks.documentId, documentId),
          eq(schema.tenderDocumentChunks.organizationId, orgId),
        ),
      )
      .orderBy(
        asc(schema.tenderDocumentChunks.pageNumber),
        asc(schema.tenderDocumentChunks.chunkIndex),
      );
    const pages = new Map<number, string[]>();
    for (const c of chunks) pages.set(c.page, [...(pages.get(c.page) ?? []), c.content]);
    return [...pages].map(([page, parts]) => ({ page, text: parts.join('\n') }));
  }

  async listClauses(bidId: string, orgId: string): Promise<schema.ComplianceItem[]> {
    return this.db
      .select()
      .from(schema.complianceItems)
      .where(
        and(
          eq(schema.complianceItems.bidId, bidId),
          eq(schema.complianceItems.organizationId, orgId),
        ),
      );
  }

  async listChanges(bidId: string, orgId: string): Promise<schema.CorrigendumChangeRow[]> {
    return this.db
      .select()
      .from(schema.corrigendumChanges)
      .where(
        and(
          eq(schema.corrigendumChanges.bidId, bidId),
          eq(schema.corrigendumChanges.organizationId, orgId),
        ),
      )
      .orderBy(
        asc(schema.corrigendumChanges.documentId),
        asc(schema.corrigendumChanges.pageNumber),
      );
  }

  async findLatestDecision(bidId: string, orgId: string): Promise<schema.BidDecision | null> {
    const [row] = await this.db
      .select()
      .from(schema.bidDecisions)
      .where(
        and(eq(schema.bidDecisions.bidId, bidId), eq(schema.bidDecisions.organizationId, orgId)),
      )
      .orderBy(desc(schema.bidDecisions.createdAt))
      .limit(1);
    return row ?? null;
  }

  /** Replaces a corrigendum's stored changes and stamps when it was compared. */
  async replaceChanges(
    doc: schema.TenderDocument,
    changes: NewCorrigendumChange[],
    analyzedAt: Date,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .delete(schema.corrigendumChanges)
        .where(
          and(
            eq(schema.corrigendumChanges.documentId, doc.id),
            eq(schema.corrigendumChanges.organizationId, doc.organizationId),
          ),
        );
      if (changes.length > 0) {
        await tx.insert(schema.corrigendumChanges).values(
          changes.map((c) => ({
            id: `cc-${randomUUID()}`,
            organizationId: doc.organizationId,
            bidId: doc.bidId,
            documentId: doc.id,
            ...c,
            createdAt: analyzedAt,
          })),
        );
      }
      await tx
        .update(schema.tenderDocuments)
        .set({ corrigendumAnalyzedAt: analyzedAt })
        .where(eq(schema.tenderDocuments.id, doc.id));
    });
  }
}
