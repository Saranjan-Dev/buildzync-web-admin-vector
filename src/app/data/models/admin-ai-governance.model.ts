import {
  AiCapabilityScope,
  AiReleaseGate,
  RagIndexHealthStatus,
} from './admin-enums.model';

export interface RagIndexCollectionMetric {
  id: string;
  collectionName: string;
  scopeLabel: string;
  embeddingModel: string;
  vectorDimension: number;
  documentCount: number;
  chunkCount: number;
  pendingPurgeJobs: number;
  avgQueryLatencyMs: number;
  lastIndexedAt: string;
  healthStatus: RagIndexHealthStatus;
  tenantIsolationVerified: boolean;
}

export interface AiTokenUsageWindow {
  periodLabel: string;
  promptTokens: number;
  completionTokens: number;
  embeddingTokens: number;
  estimatedCostUsd: number;
  blockedRequests: number;
}

export interface AiUsageSummary {
  monthlyTokenBudget: number;
  consumedTokensMonth: number;
  activeTenantVaults: number;
  totalAiJobs30d: number;
  humanAcceptanceRatePct: number;
  p95LatencyMs: number;
  guardrailBlocks30d: number;
  globalKillSwitchActive: boolean;
  usageTrend: AiTokenUsageWindow[];
}

export interface AiFeatureToggle {
  code: string;
  name: string;
  scope: AiCapabilityScope;
  targetScreens: string;
  apiEntryPoint: string;
  releaseGate: AiReleaseGate;
  enabled: boolean;
  requiresHumanReview: true;
  rateLimitPerHour: number;
  monthlyTokensUsed: number;
  description: string;
  updatedAt: string;
  updatedBy: string;
  version: number;
}

export interface AiGovernanceSnapshot {
  summary: AiUsageSummary;
  ragIndexes: RagIndexCollectionMetric[];
  features: AiFeatureToggle[];
  tenantPrivacyNotice: string;
}

export interface ToggleAiFeatureCommand {
  enabled: boolean;
  reason: string;
  expectedVersion: number;
}

export interface GlobalAiKillSwitchCommand {
  active: boolean;
  reason: string;
}
