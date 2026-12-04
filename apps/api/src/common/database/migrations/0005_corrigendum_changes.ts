/**
 * 0005 — corrigendum diff.
 *
 * `corrigendum_changes` holds what the AI read from a corrigendum: each change, the page and
 * verbatim quote it comes from, and the tender clause it acts on (NULL when it names none).
 * `tender_documents.corrigendum_analyzed_at` records when a corrigendum was last compared, so
 * a corrigendum with no changes is distinguishable from one never compared.
 */
import type { Migration } from './types.js';

export const migration0005CorrigendumChanges: Migration = {
  id: '0005_corrigendum_changes',
  sql: `
    ALTER TABLE tender_documents ADD COLUMN IF NOT EXISTS corrigendum_analyzed_at TIMESTAMPTZ;

    CREATE TABLE IF NOT EXISTS corrigendum_changes (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      bid_id TEXT NOT NULL REFERENCES bids(id) ON DELETE CASCADE,
      document_id TEXT NOT NULL REFERENCES tender_documents(id) ON DELETE CASCADE,
      target_item_id TEXT REFERENCES compliance_items(id) ON DELETE SET NULL,
      change_type TEXT NOT NULL CHECK (change_type IN ('MODIFIED', 'ADDED', 'DELETED', 'DEADLINE')),
      page_number INTEGER NOT NULL,
      quote TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_corrigendum_changes_bid
      ON corrigendum_changes(organization_id, bid_id);
    CREATE INDEX IF NOT EXISTS idx_corrigendum_changes_doc ON corrigendum_changes(document_id);
  `,
};
