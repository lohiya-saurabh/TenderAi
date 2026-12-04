/**
 * AiCorrigendumClient — HTTP client for the AI worker's corrigendum diff
 * (POST /api/v1/corrigendum/diff). The diff is LLM-only: any failure is a 503 to the caller,
 * never a local comparison.
 */
import { Injectable, Inject, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableError } from '@/common/errors/errors.js';

export interface AiCorrigendumDiffRequest {
  corrigendum_document_id: string;
  pages: { page_number: number; text: string }[];
  clauses: { key: string; clause_reference: string | null; page: number | null; title: string }[];
}

export interface AiCorrigendumDiffResponse {
  corrigendum_document_id: string;
  changes: {
    change_type: 'MODIFIED' | 'ADDED' | 'DELETED' | 'DEADLINE';
    target_key: string | null;
    page: number;
    quote: string;
    summary: string;
  }[];
  rejected: number;
}

@Injectable()
export class AiCorrigendumClient {
  constructor(@Optional() @Inject(ConfigService) private readonly config?: ConfigService) {}

  async diff(request: AiCorrigendumDiffRequest): Promise<AiCorrigendumDiffResponse> {
    const baseUrl = this.config?.get<string>('AI_ENGINE_URL') ?? process.env.AI_ENGINE_URL ?? '';
    const key =
      this.config?.get<string>('INTERNAL_SERVICE_KEY') ?? process.env.INTERNAL_SERVICE_KEY ?? '';
    // Several page windows, each bounded by the AI's own LLM timeout and rate-limit wait.
    const timeoutMs = Number(
      this.config?.get<string>('AI_CORRIGENDUM_TIMEOUT_MS') ??
        process.env.AI_CORRIGENDUM_TIMEOUT_MS ??
        300_000,
    );
    let response: Response;
    try {
      response = await fetch(`${baseUrl}/api/v1/corrigendum/diff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Internal-Service-Key': key },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new ServiceUnavailableError(
        'The AI service is unreachable, so the corrigendum was not compared. Try again in a minute.',
      );
    }
    if (!response.ok) {
      throw new ServiceUnavailableError(
        `The AI service could not compare the corrigendum (HTTP ${response.status}). Try again in a minute.`,
      );
    }
    return (await response.json()) as AiCorrigendumDiffResponse;
  }
}
