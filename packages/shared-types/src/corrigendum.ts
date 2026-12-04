/**
 * Corrigendum diff — what a corrigendum changes in the tender (GET/POST /bids/:id/amendments).
 * Every change carries the corrigendum's own page and verbatim quote; `target` is the tender
 * clause it acts on, or null when the corrigendum names no clause the tender list holds.
 */
export type CorrigendumChangeType = 'MODIFIED' | 'ADDED' | 'DELETED' | 'DEADLINE';

export interface CorrigendumChange {
  id: string;
  documentId: string;
  documentName: string;
  changeType: CorrigendumChangeType;
  page: number;
  quote: string;
  summary: string;
  target: {
    clauseId: string;
    title: string;
    clauseRef: string | null;
    page: number | null;
  } | null;
}

export interface CorrigendumDocumentStatus {
  documentId: string;
  documentName: string;
  uploadedAt: string;
  /** Page text is stored once extraction finishes; a corrigendum is compared only then. */
  hasPageText: boolean;
  /** When it was last compared with the tender; null when never. */
  analyzedAt: string | null;
}

export interface CorrigendumChangesResponse {
  bidId: string;
  corrigenda: CorrigendumDocumentStatus[];
  changes: CorrigendumChange[];
  /** Latest bid decision; null when the bid was never evaluated. */
  decisionEvaluatedAt: string | null;
  /** A decision exists and predates the latest comparison that found changes. */
  reEvaluationRequired: boolean;
}
