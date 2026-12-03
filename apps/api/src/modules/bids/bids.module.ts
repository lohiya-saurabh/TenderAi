/**
 * BidsModule — Bid project management feature module.
 */
import { Module } from '@nestjs/common';
import { BidsController } from '@/modules/bids/bids.controller.js';
import { BidsService } from '@/modules/bids/bids.service.js';
import { BidsRepository } from '@/modules/bids/bids.repository.js';
import { BidsQueries } from '@/modules/bids/bids.queries.js';
import { BID_REPOSITORY_TOKEN } from '@/modules/bids/domain/repositories/IBidRepository.js';
import { PostgresBidRepository } from '@/modules/bids/infrastructure/PostgresBidRepository.js';
import { DRIZZLE_TOKEN, type DrizzleDb } from '@/common/database/database.module.js';
import { ComplianceModule } from '@/modules/compliance/compliance.module.js';
import {
  GetBidDecisionUseCase,
  AI_DECISION_CLIENT_TOKEN,
} from '@/modules/bids/application/GetBidDecisionUseCase.js';
import { AiDecisionClient } from '@/modules/bids/application/AiDecisionClient.js';
import { AiCorrigendumClient } from '@/modules/bids/application/AiCorrigendumClient.js';
import { CorrigendumRepository } from '@/modules/bids/corrigendum.repository.js';
import { CorrigendumService } from '@/modules/bids/corrigendum.service.js';

@Module({
  imports: [ComplianceModule],
  controllers: [BidsController],
  providers: [
    BidsService,
    BidsRepository,
    BidsQueries,
    GetBidDecisionUseCase,
    CorrigendumRepository,
    CorrigendumService,
    AiCorrigendumClient,
    {
      provide: AI_DECISION_CLIENT_TOKEN,
      useClass: AiDecisionClient,
    },
    {
      provide: BID_REPOSITORY_TOKEN,
      useFactory: (db: DrizzleDb) => new PostgresBidRepository(db),
      inject: [DRIZZLE_TOKEN],
    },
  ],
  exports: [BidsService, BidsRepository, BidsQueries, BID_REPOSITORY_TOKEN, GetBidDecisionUseCase],
})
export class BidsModule {}
