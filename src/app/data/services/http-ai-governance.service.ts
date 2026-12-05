import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { AiGovernanceService } from '../../core/services/ai-governance.service';
import {
  AiFeatureToggle,
  AiGovernanceSnapshot,
  AiUsageSummary,
  GlobalAiKillSwitchCommand,
  RagIndexCollectionMetric,
  ToggleAiFeatureCommand,
} from '../models';

/**
 * Production HTTP implementation of AiGovernanceService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpAiGovernanceService extends AiGovernanceService {
  private readonly api = inject(ApiService);

  override getGovernanceSnapshot(): Observable<AiGovernanceSnapshot> {
    return this.api.get<AiGovernanceSnapshot>(ADMIN_API_ENDPOINTS.aiGovernance.snapshot);
  }

  override toggleFeature(
    featureCode: string,
    command: ToggleAiFeatureCommand,
  ): Observable<AiFeatureToggle> {
    return this.api.post<AiFeatureToggle, ToggleAiFeatureCommand>(
      ADMIN_API_ENDPOINTS.aiGovernance.toggleFeature(featureCode),
      command,
    );
  }

  override setGlobalKillSwitch(command: GlobalAiKillSwitchCommand): Observable<AiUsageSummary> {
    return this.api.post<AiUsageSummary, GlobalAiKillSwitchCommand>(
      ADMIN_API_ENDPOINTS.aiGovernance.killSwitch,
      command,
    );
  }

  override triggerReindex(collectionId: string): Observable<RagIndexCollectionMetric> {
    return this.api.post<RagIndexCollectionMetric, Record<string, never>>(
      ADMIN_API_ENDPOINTS.aiGovernance.reindex(collectionId),
      {},
    );
  }
}
