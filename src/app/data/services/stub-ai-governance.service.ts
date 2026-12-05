import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { AiGovernanceService } from '../../core/services/ai-governance.service';
import {
  AiFeatureToggle,
  AiGovernanceSnapshot,
  AiUsageSummary,
  ApiErrorEnvelope,
  GlobalAiKillSwitchCommand,
  RagIndexCollectionMetric,
  ToggleAiFeatureCommand,
} from '../models';

const INITIAL_SNAPSHOT: AiGovernanceSnapshot = {
  tenantPrivacyNotice:
    'Strict Tenant AI Isolation Enforced: Platform Admin monitors aggregate pgvector health, token budgets, guardrail blocks, and server-authoritative feature switches only. Contractor private AI Knowledge Vault documents, corporate BOQ pricing sheets, and raw vector chunks are strictly unreadable by Admin.',
  summary: {
    monthlyTokenBudget: 25000000,
    consumedTokensMonth: 14820400,
    activeTenantVaults: 68,
    totalAiJobs30d: 19420,
    humanAcceptanceRatePct: 87.4,
    p95LatencyMs: 1420,
    guardrailBlocks30d: 43,
    globalKillSwitchActive: false,
    usageTrend: [
      {
        periodLabel: 'Jul',
        promptTokens: 4100000,
        completionTokens: 1650000,
        embeddingTokens: 980000,
        estimatedCostUsd: 82.4,
        blockedRequests: 11,
      },
      {
        periodLabel: 'Aug',
        promptTokens: 5200000,
        completionTokens: 2040000,
        embeddingTokens: 1120000,
        estimatedCostUsd: 104.2,
        blockedRequests: 16,
      },
      {
        periodLabel: 'Sep',
        promptTokens: 6450000,
        completionTokens: 2490000,
        embeddingTokens: 1380000,
        estimatedCostUsd: 129.6,
        blockedRequests: 19,
      },
      {
        periodLabel: 'Oct',
        promptTokens: 7400000,
        completionTokens: 2810000,
        embeddingTokens: 1620000,
        estimatedCostUsd: 148.9,
        blockedRequests: 28,
      },
      {
        periodLabel: 'Nov',
        promptTokens: 8250000,
        completionTokens: 3120000,
        embeddingTokens: 1840000,
        estimatedCostUsd: 167.3,
        blockedRequests: 35,
      },
      {
        periodLabel: 'Dec MTD',
        promptTokens: 9120000,
        completionTokens: 3480000,
        embeddingTokens: 2220400,
        estimatedCostUsd: 189.5,
        blockedRequests: 43,
      },
    ],
  },
  ragIndexes: [
    {
      id: 'rag-company-vaults',
      collectionName: 'company_ai_doc_chunks',
      scopeLabel: 'Contractor Private AI Vaults (Tenant-Scoped)',
      embeddingModel: 'text-embedding-3-small (pgvector HNSW)',
      vectorDimension: 1536,
      documentCount: 1842,
      chunkCount: 64210,
      pendingPurgeJobs: 0,
      avgQueryLatencyMs: 142,
      lastIndexedAt: '2026-12-05T05:18:00Z',
      healthStatus: 'Healthy',
      tenantIsolationVerified: true,
    },
    {
      id: 'rag-cida-standards',
      collectionName: 'public_cida_spec_norms',
      scopeLabel: 'CIDA Public Specifications & Trade Norms',
      embeddingModel: 'text-embedding-3-small (pgvector HNSW)',
      vectorDimension: 1536,
      documentCount: 124,
      chunkCount: 8420,
      pendingPurgeJobs: 0,
      avgQueryLatencyMs: 96,
      lastIndexedAt: '2026-12-04T22:00:00Z',
      healthStatus: 'Healthy',
      tenantIsolationVerified: true,
    },
    {
      id: 'rag-lkr-benchmarks',
      collectionName: 'regional_lkr_cost_index',
      scopeLabel: 'District Construction Rate Benchmarks (Advisory)',
      embeddingModel: 'text-embedding-3-small (pgvector IVFFlat)',
      vectorDimension: 1536,
      documentCount: 48,
      chunkCount: 2150,
      pendingPurgeJobs: 2,
      avgQueryLatencyMs: 285,
      lastIndexedAt: '2026-12-02T14:30:00Z',
      healthStatus: 'Degraded',
      tenantIsolationVerified: true,
    },
    {
      id: 'rag-trilingual-lexicon',
      collectionName: 'construction_trilingual_glossary',
      scopeLabel: 'EN / தமிழ் / සිංහල Site Terminology Index',
      embeddingModel: 'text-embedding-3-small (pgvector HNSW)',
      vectorDimension: 1536,
      documentCount: 36,
      chunkCount: 1890,
      pendingPurgeJobs: 0,
      avgQueryLatencyMs: 84,
      lastIndexedAt: '2026-12-05T03:45:00Z',
      healthStatus: 'Healthy',
      tenantIsolationVerified: true,
    },
  ],
  features: [
    {
      code: 'AI-01',
      name: 'AI Contractor Matchmaker',
      scope: 'Owner',
      targetScreens: 'OWN-SCR-006',
      apiEntryPoint: 'POST /v1/owner/ai/match-contractors',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 60,
      monthlyTokensUsed: 1120000,
      description: 'Ranks verified public contractors against owner district and scope; owner decides whom to invite.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-02',
      name: 'Trilingual AI Scope Writer',
      scope: 'Owner',
      targetScreens: 'OWN-SCR-010',
      apiEntryPoint: 'POST /v1/owner/ai/scope-draft',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 45,
      monthlyTokensUsed: 1840000,
      description: 'Drafts structured English construction scope from EN/TA/SI text or voice notes for Owner editing.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-03',
      name: 'Budget Sanity Check',
      scope: 'Owner',
      targetScreens: 'OWN-SCR-011',
      apiEntryPoint: 'POST /v1/owner/ai/budget-sanity',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 40,
      monthlyTokensUsed: 760000,
      description: 'Advisory LKR range check based on district, sqft, and finish tier; never replaces binding quotes.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-04',
      name: 'Quotation Comparator',
      scope: 'Owner',
      targetScreens: 'OWN-SCR-015',
      apiEntryPoint: 'POST /v1/owner/projects/{projectId}/ai/compare-quotations',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 30,
      monthlyTokensUsed: 1350000,
      description: 'Normalizes Owner-authorized immutable bid revisions side-by-side and flags omissions.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-05',
      name: 'BOQ Risk Detector',
      scope: 'Owner',
      targetScreens: 'OWN-SCR-016',
      apiEntryPoint: 'POST /v1/owner/quotations/{quotationId}/ai/boq-risks',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 30,
      monthlyTokensUsed: 890000,
      description: 'Highlights provisional sums, missing items, and ambiguous allowances in authorized quotations.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-06',
      name: 'Agreement Explainer',
      scope: 'Owner',
      targetScreens: 'OWN-SCR-017',
      apiEntryPoint: 'POST /v1/owner/agreements/{agreementId}/ai/explain',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 30,
      monthlyTokensUsed: 640000,
      description: 'Summarizes retention, milestones, and clause obligations in plain language (non-legal advisory).',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-07',
      name: 'Company AI Pricing & Knowledge Vault',
      scope: 'Contractor',
      targetScreens: 'CON-SCR-031',
      apiEntryPoint: 'POST /v1/contractor/company/ai-vault/query',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 120,
      monthlyTokensUsed: 3280000,
      description: 'Strict org-isolated pgvector RAG over corporate specs, safety manuals, and past winning BOQs.',
      updatedAt: '2026-11-20T09:30:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 2,
    },
    {
      code: 'AI-08',
      name: 'Personalized AI BOQ Drafter',
      scope: 'Contractor',
      targetScreens: 'CON-SCR-012, CON-SCR-031',
      apiEntryPoint: 'POST /v1/contractor/projects/{projectId}/ai-estimator/generate-boq',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 40,
      monthlyTokensUsed: 2410000,
      description: 'Generates editable draft BOQ line items grounded in firm Vault rates; PM must review before bid.',
      updatedAt: '2026-11-20T09:30:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 2,
    },
    {
      code: 'AI-09',
      name: 'Trilingual Voice-to-Daily-Log',
      scope: 'Supervisor',
      targetScreens: 'CON-SCR-030',
      apiEntryPoint: 'POST /v1/supervisor/projects/{projectId}/ai/daily-log-transcribe',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 90,
      monthlyTokensUsed: 1090000,
      description: 'Transcribes EN/TA/SI site voice updates into structured daily report drafts for Supervisor confirmation.',
      updatedAt: '2026-11-22T12:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-10',
      name: 'Chat Translation & Formalization',
      scope: 'CrossApp',
      targetScreens: 'OWN-SCR-030, CON-SCR-017, CON-SCR-030',
      apiEntryPoint: 'POST /v1/projects/{projectId}/chat/threads/{threadId}/ai/translate',
      releaseGate: 'Production',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 150,
      monthlyTokensUsed: 840000,
      description: 'Channel-scoped EN/TA/SI translation preview; never auto-sends or crosses private thread boundaries.',
      updatedAt: '2026-11-22T12:00:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-11',
      name: 'Visual Milestone Pre-Check',
      scope: 'CrossApp',
      targetScreens: 'OWN-SCR-019, OWN-SCR-020, CON-SCR-018',
      apiEntryPoint: 'POST /v1/owner/projects/{projectId}/milestones/{milestoneId}/ai/visual-precheck',
      releaseGate: 'Beta',
      enabled: true,
      requiresHumanReview: true,
      rateLimitPerHour: 40,
      monthlyTokensUsed: 600400,
      description: 'Advisory photo completeness pre-check on published evidence; cannot mark tasks or milestones accepted.',
      updatedAt: '2026-11-25T16:10:00Z',
      updatedBy: 'Nadeesha Perera',
      version: 1,
    },
    {
      code: 'AI-12',
      name: 'Silent Scope-Creep Candidate Detector',
      scope: 'Contractor',
      targetScreens: 'Feature-Gated PM Panel (Pending Sign-off)',
      apiEntryPoint: 'POST /v1/contractor/projects/{projectId}/ai/scope-creep/detect',
      releaseGate: 'ConditionalGated',
      enabled: false,
      requiresHumanReview: true,
      rateLimitPerHour: 20,
      monthlyTokensUsed: 0,
      description: 'Detects potential out-of-scope site instructions for PM review; disabled pending UI & policy sign-off.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Governance Baseline',
      version: 1,
    },
    {
      code: 'AI-13',
      name: 'Cost Overrun Forecast',
      scope: 'Contractor',
      targetScreens: 'Feature-Gated PM Panel (Pending Sign-off)',
      apiEntryPoint: 'POST /v1/contractor/projects/{projectId}/ai/cost-overrun/forecast',
      releaseGate: 'ConditionalGated',
      enabled: false,
      requiresHumanReview: true,
      rateLimitPerHour: 15,
      monthlyTokensUsed: 0,
      description: 'Predictive cost-plan variance alert; gated until historical dataset & ML.NET validation pass.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Governance Baseline',
      version: 1,
    },
    {
      code: 'AI-14',
      name: 'Schedule Slippage Forecast',
      scope: 'Contractor',
      targetScreens: 'Feature-Gated PM Panel (Pending Sign-off)',
      apiEntryPoint: 'POST /v1/contractor/projects/{projectId}/ai/schedule-slippage/forecast',
      releaseGate: 'ConditionalGated',
      enabled: false,
      requiresHumanReview: true,
      rateLimitPerHour: 15,
      monthlyTokensUsed: 0,
      description: 'Task dependency delay predictor; gated until UI review and baseline protection gates complete.',
      updatedAt: '2026-11-18T10:00:00Z',
      updatedBy: 'Governance Baseline',
      version: 1,
    },
  ],
};

/**
 * Temporary swappable stub implementation of AiGovernanceService.
 */
@Injectable()
export class StubAiGovernanceService extends AiGovernanceService {
  private readonly authService = inject(AdminAuthService);
  private snapshot: AiGovernanceSnapshot = structuredClone(INITIAL_SNAPSHOT);

  override getGovernanceSnapshot(): Observable<AiGovernanceSnapshot> {
    return of(structuredClone(this.snapshot)).pipe(delay(170));
  }

  override toggleFeature(
    featureCode: string,
    command: ToggleAiFeatureCommand,
  ): Observable<AiFeatureToggle> {
    const index = this.snapshot.features.findIndex((f) => f.code === featureCode);
    if (index === -1) {
      const error: ApiErrorEnvelope = {
        status: 404,
        code: 'AI_FEATURE_NOT_FOUND',
        message: `AI capability ${featureCode} does not exist.`,
      };
      return throwError(() => error);
    }

    const current = this.snapshot.features[index];
    if (current.version !== command.expectedVersion) {
      const error: ApiErrorEnvelope = {
        status: 409,
        code: 'VERSION_CONFLICT',
        message: 'Feature configuration changed concurrently. Refresh and try again.',
      };
      return throwError(() => error);
    }

    const updated: AiFeatureToggle = {
      ...current,
      enabled: command.enabled,
      updatedAt: new Date().toISOString(),
      updatedBy: this.authService.currentAdmin()?.fullName ?? 'Platform Admin',
      version: current.version + 1,
    };

    this.snapshot.features[index] = updated;
    return of(structuredClone(updated)).pipe(delay(180));
  }

  override setGlobalKillSwitch(command: GlobalAiKillSwitchCommand): Observable<AiUsageSummary> {
    this.snapshot.summary = {
      ...this.snapshot.summary,
      globalKillSwitchActive: command.active,
    };
    return of(structuredClone(this.snapshot.summary)).pipe(delay(200));
  }

  override triggerReindex(collectionId: string): Observable<RagIndexCollectionMetric> {
    const index = this.snapshot.ragIndexes.findIndex((c) => c.id === collectionId);
    if (index === -1) {
      const error: ApiErrorEnvelope = {
        status: 404,
        code: 'RAG_COLLECTION_NOT_FOUND',
        message: `Vector index collection ${collectionId} was not found.`,
      };
      return throwError(() => error);
    }

    const current = this.snapshot.ragIndexes[index];
    const updated: RagIndexCollectionMetric = {
      ...current,
      healthStatus: 'Healthy',
      pendingPurgeJobs: 0,
      avgQueryLatencyMs: Math.min(current.avgQueryLatencyMs, 118),
      lastIndexedAt: new Date().toISOString(),
    };

    this.snapshot.ragIndexes[index] = updated;
    return of(structuredClone(updated)).pipe(delay(240));
  }
}
