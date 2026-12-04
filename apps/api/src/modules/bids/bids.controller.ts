/**
 * BidsController — NestJS controller for bid project endpoints with RBAC guards.
 */
import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  HttpCode,
  Inject,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { BidsService, type ListBidsQuery } from '@/modules/bids/bids.service.js';
import { ComplianceService } from '@/modules/compliance/compliance.service.js';
import { GetBidDecisionUseCase } from '@/modules/bids/application/GetBidDecisionUseCase.js';
import { CorrigendumService } from '@/modules/bids/corrigendum.service.js';
import { RequirePermission } from '@/common/security/decorators/permissions.decorator.js';
import { Permissions } from '@/common/security/permissions.js';

@Controller('api/v1/bids')
export class BidsController {
  constructor(
    @Inject(BidsService) private readonly bidsService: BidsService,
    @Inject(ComplianceService) private readonly complianceService: ComplianceService,
    @Inject(GetBidDecisionUseCase) private readonly bidDecisionUseCase: GetBidDecisionUseCase,
    @Inject(CorrigendumService) private readonly corrigendumService: CorrigendumService,
  ) {}

  @Get()
  @RequirePermission(Permissions.BIDS_READ)
  async list(@Query() query?: ListBidsQuery) {
    return this.bidsService.listBids(query);
  }

  @Get(':id')
  @RequirePermission(Permissions.BIDS_READ)
  async getById(@Param('id') id: string) {
    return this.bidsService.getBidById(id);
  }

  @Post()
  @HttpCode(201)
  @RequirePermission(Permissions.BIDS_CREATE)
  async create(
    @Body()
    body: {
      companyId?: string;
      title?: string;
      tenderNumber?: string;
      tenderingAuthority?: string;
      estimatedValueRupees?: number | string;
      submissionDeadline?: string | null;
      locationState?: string | null;
    },
  ) {
    const newBid = await this.bidsService.createBid(body);
    return {
      bidId: newBid.id,
      companyId: newBid.companyId,
      title: newBid.title,
      tenderNumber: newBid.tenderNumber,
      tenderingAuthority: newBid.tenderingAuthority,
      status: newBid.status,
      createdAt: newBid.createdAt,
    };
  }

  @Delete(':id')
  @HttpCode(200)
  @RequirePermission(Permissions.BIDS_DELETE)
  async delete(@Param('id') id: string) {
    return this.bidsService.deleteBid(id);
  }

  // -------------------------------------------------------------------------
  // Bid decision — "Should we bid on this tender?"
  // -------------------------------------------------------------------------

  /**
   * Latest persisted decision for this bid.
   * Returns 204 (no body) when the bid has never been evaluated.
   */
  @Get(':id/bid-decision')
  @RequirePermission(Permissions.BIDS_READ)
  async getBidDecision(@Param('id') id: string, @Res({ passthrough: true }) res?: Response) {
    const decision = await this.bidDecisionUseCase.getLatestDecision(id);
    if (!decision) {
      // Not evaluated yet is a normal state, not an error: no body.
      res?.status(204);
      return undefined;
    }
    return this.toDecisionWire(decision);
  }

  /**
   * Runs a fresh deterministic evaluation against the
   * pinned Company Capability Profile and persists
   * the result. Requires BIDS_UPDATE (it writes a
   * decision record) and a configured profile.
   */
  @Post(':id/bid-decision')
  @HttpCode(201)
  @RequirePermission(Permissions.BIDS_UPDATE)
  async evaluateBidDecision(@Param('id') id: string) {
    const decision = await this.bidDecisionUseCase.evaluate(id);
    return this.toDecisionWire(decision);
  }

  // -------------------------------------------------------------------------
  // Compliance projections (review tasks, readiness)
  // -------------------------------------------------------------------------

  @Get(':id/review-tasks')
  @RequirePermission(Permissions.BIDS_READ)
  async listReviewTasks(@Param('id') id: string) {
    return this.complianceService.listReviewTasks(id);
  }

  @Get(':id/readiness')
  @RequirePermission(Permissions.BIDS_READ)
  async getReadiness(@Param('id') id: string) {
    return this.complianceService.getReadinessRollup(id);
  }

  @Get(':id/evidence-matches')
  @RequirePermission(Permissions.BIDS_READ)
  async getEvidenceMatches(@Param('id') id: string) {
    return this.complianceService.getEvidenceMatches(id);
  }

  @Get(':id/risk-findings')
  @RequirePermission(Permissions.BIDS_READ)
  async getRiskFindings(@Param('id') id: string) {
    return this.complianceService.getRiskFindings(id);
  }

  @Get(':id/deadlines')
  @RequirePermission(Permissions.BIDS_READ)
  async getDeadlines(@Param('id') id: string) {
    return this.bidsService.getTenderDeadlines(id);
  }

  /** What the bid's corrigenda change in the tender, as last compared. */
  @Get(':id/amendments')
  @RequirePermission(Permissions.BIDS_READ)
  async getAmendments(@Param('id') id: string) {
    return this.corrigendumService.list(id);
  }

  /** Compares every extracted corrigendum with the tender clauses (AI, 503 when it fails). */
  @Post(':id/amendments')
  @HttpCode(200)
  @RequirePermission(Permissions.BIDS_UPDATE)
  async analyzeAmendments(@Param('id') id: string) {
    return this.corrigendumService.analyze(id);
  }

  private toDecisionWire(decision: Awaited<ReturnType<GetBidDecisionUseCase['evaluate']>>) {
    const {
      decisionId,
      bidId,
      profileVersionId,
      verdict,
      state,
      readinessScore,
      evaluatedAt,
      response,
    } = decision;
    return {
      decisionId,
      bidId,
      profileVersionId,
      verdict,
      state,
      readinessScore,
      evaluatedAt,
      reasonsToPursue: response.reasons_to_pursue,
      reasonsNotToPursue: response.reasons_not_to_pursue,
      hardDisqualifiers: response.hard_disqualifiers,
      missingInformation: response.missing_information,
      uncertainAreas: response.uncertain_areas,
      commercialRisks: response.commercial_risks,
      evidenceCitations: response.evidence_citations,
      reviewTriggers: response.review_triggers,
    };
  }
}
