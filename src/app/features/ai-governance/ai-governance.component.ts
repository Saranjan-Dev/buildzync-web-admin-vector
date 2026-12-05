import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AiGovernanceService } from '../../core/services/ai-governance.service';
import { ToastService } from '../../core/services/toast.service';
import {
  AiCapabilityScope,
  AiFeatureToggle,
  AiGovernanceSnapshot,
  AiReleaseGate,
  ApiErrorEnvelope,
} from '../../data/models';
import {
  BzIconComponent,
  ConfirmModalComponent,
  DataTableComponent,
  StatusBadgeComponent,
} from '../../shared/components';

interface TokenBarColumn {
  label: string;
  x: number;
  width: number;
  promptY: number;
  promptH: number;
  completionY: number;
  completionH: number;
  embeddingY: number;
  embeddingH: number;
  totalMillions: string;
  costUsd: number;
  blocked: number;
}

/**
 * AI & RAG Governance Console (/admin/ai-governance).
 * Monitors pgvector index health, aggregate token metrics, and kill-switches across all 14 AI features.
 */
@Component({
  selector: 'app-ai-governance',
  standalone: true,
  imports: [
    FormsModule,
    DatePipe,
    DecimalPipe,
    BzIconComponent,
    StatusBadgeComponent,
    DataTableComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './ai-governance.component.html',
  styleUrl: './ai-governance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiGovernanceComponent {
  private readonly aiService = inject(AiGovernanceService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly snapshot = signal<AiGovernanceSnapshot | null>(null);

  protected readonly scopeFilter = signal<AiCapabilityScope | 'ALL'>('ALL');
  protected readonly gateFilter = signal<AiReleaseGate | 'ALL'>('ALL');
  protected readonly searchQuery = signal<string>('');
  protected readonly reindexingId = signal<string | null>(null);

  protected readonly pendingFeature = signal<AiFeatureToggle | null>(null);
  protected readonly featureToggleReason = signal<string>('');
  protected readonly featureSubmitting = signal<boolean>(false);

  protected readonly killSwitchModalOpen = signal<boolean>(false);
  protected readonly killSwitchReason = signal<string>('');
  protected readonly killSwitchSubmitting = signal<boolean>(false);

  protected readonly tokenUtilizationPct = computed<number>(() => {
    const summary = this.snapshot()?.summary;
    if (!summary || summary.monthlyTokenBudget <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((summary.consumedTokensMonth / summary.monthlyTokenBudget) * 100));
  });

  protected readonly filteredFeatures = computed<AiFeatureToggle[]>(() => {
    const all = this.snapshot()?.features ?? [];
    const scope = this.scopeFilter();
    const gate = this.gateFilter();
    const q = this.searchQuery().trim().toLowerCase();

    return all.filter((f) => {
      if (scope !== 'ALL' && f.scope !== scope) {
        return false;
      }
      if (gate !== 'ALL' && f.releaseGate !== gate) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        f.code.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.targetScreens.toLowerCase().includes(q) ||
        f.apiEntryPoint.toLowerCase().includes(q)
      );
    });
  });

  protected readonly enabledFeaturesCount = computed<number>(
    () => (this.snapshot()?.features ?? []).filter((f) => f.enabled).length,
  );

  protected readonly usageChartBars = computed<TokenBarColumn[]>(() => {
    const trend = this.snapshot()?.summary.usageTrend ?? [];
    if (trend.length === 0) {
      return [];
    }
    const maxTokens = Math.max(
      1,
      ...trend.map((t) => t.promptTokens + t.completionTokens + t.embeddingTokens),
    );
    const chartH = 148;
    const topPad = 14;
    const slotW = 78;
    const barW = 36;

    return trend.map((win, idx) => {
      const total = win.promptTokens + win.completionTokens + win.embeddingTokens;
      const promptH = (win.promptTokens / maxTokens) * chartH;
      const completionH = (win.completionTokens / maxTokens) * chartH;
      const embeddingH = (win.embeddingTokens / maxTokens) * chartH;

      const baseLine = topPad + chartH;
      const promptY = baseLine - promptH;
      const completionY = promptY - completionH;
      const embeddingY = completionY - embeddingH;

      return {
        label: win.periodLabel,
        x: 36 + idx * slotW,
        width: barW,
        promptY: Math.round(promptY * 10) / 10,
        promptH: Math.round(promptH * 10) / 10,
        completionY: Math.round(completionY * 10) / 10,
        completionH: Math.round(completionH * 10) / 10,
        embeddingY: Math.round(embeddingY * 10) / 10,
        embeddingH: Math.round(embeddingH * 10) / 10,
        totalMillions: (total / 1_000_000).toFixed(1),
        costUsd: win.estimatedCostUsd,
        blocked: win.blockedRequests,
      };
    });
  });

  constructor() {
    this.loadSnapshot();
  }

  protected loadSnapshot(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.aiService
      .getGovernanceSnapshot()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => this.snapshot.set(data),
        error: (err: unknown) => {
          this.errorMessage.set(this.extractError(err));
        },
      });
  }

  protected triggerReindex(collectionId: string): void {
    this.reindexingId.set(collectionId);
    this.aiService
      .triggerReindex(collectionId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.reindexingId.set(null)),
      )
      .subscribe({
        next: (updatedMetric) => {
          this.snapshot.update((curr) =>
            curr
              ? {
                  ...curr,
                  ragIndexes: curr.ragIndexes.map((r) =>
                    r.id === updatedMetric.id ? updatedMetric : r,
                  ),
                }
              : curr,
          );
          this.toast.success(
            'Vector Reindex Completed',
            `${updatedMetric.collectionName} is Healthy (${updatedMetric.avgQueryLatencyMs}ms avg latency).`,
          );
        },
        error: (err: unknown) => {
          this.toast.error('Reindex Failed', this.extractError(err));
        },
      });
  }

  protected openFeatureToggleModal(feature: AiFeatureToggle): void {
    this.pendingFeature.set(feature);
    this.featureToggleReason.set('');
  }

  protected closeFeatureToggleModal(): void {
    if (!this.featureSubmitting()) {
      this.pendingFeature.set(null);
    }
  }

  protected confirmFeatureToggle(): void {
    const feature = this.pendingFeature();
    if (!feature || this.featureToggleReason().trim().length < 8) {
      return;
    }

    const nextEnabled = !feature.enabled;
    this.featureSubmitting.set(true);

    this.aiService
      .toggleFeature(feature.code, {
        enabled: nextEnabled,
        reason: this.featureToggleReason().trim(),
        expectedVersion: feature.version,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.featureSubmitting.set(false)),
      )
      .subscribe({
        next: (updatedFeature) => {
          this.snapshot.update((curr) =>
            curr
              ? {
                  ...curr,
                  features: curr.features.map((f) =>
                    f.code === updatedFeature.code ? updatedFeature : f,
                  ),
                }
              : curr,
          );
          this.pendingFeature.set(null);
          this.toast.success(
            `${updatedFeature.code} ${updatedFeature.enabled ? 'Enabled' : 'Killed'}`,
            `${updatedFeature.name} rollout switch updated (v${updatedFeature.version}).`,
          );
        },
        error: (err: unknown) => {
          this.toast.error('Switch Update Failed', this.extractError(err));
        },
      });
  }

  protected openKillSwitchModal(): void {
    this.killSwitchReason.set('');
    this.killSwitchModalOpen.set(true);
  }

  protected closeKillSwitchModal(): void {
    if (!this.killSwitchSubmitting()) {
      this.killSwitchModalOpen.set(false);
    }
  }

  protected confirmGlobalKillSwitch(): void {
    const current = this.snapshot()?.summary;
    if (!current || this.killSwitchReason().trim().length < 8) {
      return;
    }

    const nextActive = !current.globalKillSwitchActive;
    this.killSwitchSubmitting.set(true);

    this.aiService
      .setGlobalKillSwitch({
        active: nextActive,
        reason: this.killSwitchReason().trim(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.killSwitchSubmitting.set(false)),
      )
      .subscribe({
        next: (updatedSummary) => {
          this.snapshot.update((curr) => (curr ? { ...curr, summary: updatedSummary } : curr));
          this.killSwitchModalOpen.set(false);
          if (updatedSummary.globalKillSwitchActive) {
            this.toast.warning(
              'Global AI Kill-Switch Engaged',
              'All 14 AI Gateway inference endpoints are now suspended.',
            );
          } else {
            this.toast.success(
              'Global AI Gateway Resumed',
              'Permitted production AI capabilities have resumed operation.',
            );
          }
        },
        error: (err: unknown) => {
          this.toast.error('Kill-Switch Action Failed', this.extractError(err));
        },
      });
  }

  private extractError(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = String((err as Partial<ApiErrorEnvelope>).message ?? '');
      if (msg) {
        return msg;
      }
    }
    return 'Unable to load AI/RAG governance telemetry.';
  }
}
