import { Observable } from 'rxjs';
import {
  AiFeatureToggle,
  AiGovernanceSnapshot,
  AiUsageSummary,
  GlobalAiKillSwitchCommand,
  RagIndexCollectionMetric,
  ToggleAiFeatureCommand,
} from '../../data/models';

/**
 * Abstract AI & RAG Governance Telemetry and Kill-Switch contract.
 * Implemented by StubAiGovernanceService (development) or HttpAiGovernanceService (.NET API).
 */
export abstract class AiGovernanceService {
  abstract getGovernanceSnapshot(): Observable<AiGovernanceSnapshot>;
  abstract toggleFeature(
    featureCode: string,
    command: ToggleAiFeatureCommand,
  ): Observable<AiFeatureToggle>;
  abstract setGlobalKillSwitch(command: GlobalAiKillSwitchCommand): Observable<AiUsageSummary>;
  abstract triggerReindex(collectionId: string): Observable<RagIndexCollectionMetric>;
}
