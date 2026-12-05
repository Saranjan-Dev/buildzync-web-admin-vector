import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, switchMap, tap } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { AiGovernanceService } from '../../core/services/ai-governance.service';
import {
  BackendAdminAiFeatureToggleResponse,
  BackendAdminAiUsageLogItemResponse,
  BackendAdminAiUsageMetricsResponse,
  BackendAdminAiVaultRecordResponse,
  BackendAdminRagHealthResponse,
  BackendListEnvelope,
  mapAiFeatureToggle,
  mapAiGovernanceSnapshot,
  mapRagHealthToMetrics,
} from '../mappers/backend-dto.mappers';
import {
  AiFeatureToggle,
  AiGovernanceSnapshot,
  AiUsageSummary,
  GlobalAiKillSwitchCommand,
  RagIndexCollectionMetric,
  ToggleAiFeatureCommand,
} from '../models';

/**
 * Live HTTP implementation of AiGovernanceService wired to .NET 10 Admin endpoints:
 * - GET /api/v1/admin/ai/rag-health
 * - GET /api/v1/admin/ai/vaults
 * - GET /api/v1/admin/ai/usage-metrics
 * - GET /api/v1/admin/ai/usage-logs
 * - GET /api/v1/admin/ai/feature-toggles
 * - PATCH /api/v1/admin/ai/feature-toggles/{featureKey}
 * - POST /api/v1/admin/ai/kill-switch
 */
@Injectable()
export class HttpAiGovernanceService extends AiGovernanceService {
  private readonly api = inject(ApiService);
  private readonly codeToKeyMap = new Map<string, string>();
  private readonly codeToTokensMap = new Map<string, number>();

  override getGovernanceSnapshot(): Observable<AiGovernanceSnapshot> {
    return forkJoin({
      ragHealth: this.api.get<BackendAdminRagHealthResponse>(ADMIN_API_ENDPOINTS.ai.ragHealth),
      vaults: this.api.get<BackendAdminAiVaultRecordResponse[]>(ADMIN_API_ENDPOINTS.ai.vaults),
      usageMetrics: this.api.get<BackendAdminAiUsageMetricsResponse>(
        ADMIN_API_ENDPOINTS.ai.usageMetrics,
        { params: { days: 30 } },
      ),
      usageLogs: this.api.get<BackendListEnvelope<BackendAdminAiUsageLogItemResponse>>(
        ADMIN_API_ENDPOINTS.ai.usageLogs,
        { params: { page: 1, pageSize: 25 } },
      ),
      toggles: this.api.get<BackendAdminAiFeatureToggleResponse[]>(
        ADMIN_API_ENDPOINTS.ai.featureToggles,
      ),
    }).pipe(
      tap(({ toggles, usageMetrics }) => {
        this.codeToKeyMap.clear();
        for (const t of toggles) {
          this.codeToKeyMap.set(t.featureCode, t.featureKey);
          this.codeToKeyMap.set(t.featureKey, t.featureKey);
        }
        this.codeToTokensMap.clear();
        for (const b of usageMetrics.byFeature ?? []) {
          this.codeToTokensMap.set(b.featureCode, b.totalTokens);
          this.codeToTokensMap.set(b.featureKey, b.totalTokens);
        }
      }),
      map(({ ragHealth, vaults, usageMetrics, usageLogs, toggles }) =>
        mapAiGovernanceSnapshot(ragHealth, vaults, usageMetrics, usageLogs, toggles),
      ),
    );
  }

  override toggleFeature(
    featureCode: string,
    command: ToggleAiFeatureCommand,
  ): Observable<AiFeatureToggle> {
    const featureKey = this.codeToKeyMap.get(featureCode) ?? featureCode;

    return this.api
      .patch<
        BackendAdminAiFeatureToggleResponse,
        {
          isEnabled: boolean;
          reason: string;
          expectedRowVersion?: number;
        }
      >(ADMIN_API_ENDPOINTS.ai.updateFeatureToggle(featureKey), {
        isEnabled: command.enabled,
        reason: command.reason,
        expectedRowVersion: command.expectedVersion,
      })
      .pipe(
        map((dto) =>
          mapAiFeatureToggle(dto, this.codeToTokensMap.get(dto.featureCode) ?? 0),
        ),
      );
  }

  override setGlobalKillSwitch(command: GlobalAiKillSwitchCommand): Observable<AiUsageSummary> {
    return this.api
      .post<
        BackendAdminAiFeatureToggleResponse[],
        {
          disableAll: boolean;
          reason: string;
          includeConditionalFeatures: boolean;
        }
      >(ADMIN_API_ENDPOINTS.ai.killSwitch, {
        disableAll: command.active,
        reason: command.reason,
        includeConditionalFeatures: false,
      })
      .pipe(
        switchMap(() => this.getGovernanceSnapshot()),
        map((snapshot) => snapshot.summary),
      );
  }

  override triggerReindex(_collectionId: string): Observable<RagIndexCollectionMetric> {
    return forkJoin({
      ragHealth: this.api.get<BackendAdminRagHealthResponse>(ADMIN_API_ENDPOINTS.ai.ragHealth),
      usageMetrics: this.api.get<BackendAdminAiUsageMetricsResponse>(
        ADMIN_API_ENDPOINTS.ai.usageMetrics,
        { params: { days: 30 } },
      ),
    }).pipe(
      map(({ ragHealth, usageMetrics }) => mapRagHealthToMetrics(ragHealth, usageMetrics)[0]),
    );
  }
}
