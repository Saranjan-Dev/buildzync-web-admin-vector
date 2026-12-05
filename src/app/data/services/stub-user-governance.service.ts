import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { UserGovernanceService } from '../../core/services/user-governance.service';
import {
  AccountRestrictionRecord,
  AdminOrganisationSummary,
  AdminUserAccount,
  AdminUserDetail,
  AdminUserDirectoryQuery,
  AdminUserLinkedProject,
  AdminUserReactivateRequest,
  AdminUserRestrictRequest,
  ApiErrorEnvelope,
  ListEnvelope,
} from '../models';

const ORGANISATIONS: Record<string, AdminOrganisationSummary> = {
  'org-101': {
    id: 'org-101',
    legalName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    tradingName: 'Ceylon Apex Builders',
    businessRegNo: 'PV-00218492',
    cidaGrade: 'C1',
    locationSummary: 'Colombo 05, Western Province',
    serviceDistricts: ['Colombo', 'Gampaha', 'Kalutara'],
    serviceCategories: ['Residential Villas', 'Commercial Structures', 'Structural Retrofitting'],
    verificationState: 'Verified',
    verifiedScopeLabel: 'CIDA C1 General Building & Civil',
    verificationExpiresAt: '2027-08-31T00:00:00Z',
  },
  'org-102': {
    id: 'org-102',
    legalName: 'Kandy Heritage Constructions (Pvt) Ltd',
    tradingName: 'Kandy Heritage',
    businessRegNo: 'PV-00194420',
    cidaGrade: 'C2',
    locationSummary: 'Peradeniya Road, Kandy',
    serviceDistricts: ['Kandy', 'Matale', 'Nuwara Eliya'],
    serviceCategories: ['Residential Villas', 'Renovation & Interior Fit-Out'],
    verificationState: 'Verified',
    verifiedScopeLabel: 'CIDA C2 Building Construction',
    verificationExpiresAt: '2027-03-15T00:00:00Z',
  },
  'org-103': {
    id: 'org-103',
    legalName: 'Southern Coast Infra Works (Pvt) Ltd',
    tradingName: 'Southern Coast Infra',
    businessRegNo: 'PV-00304911',
    cidaGrade: 'C3',
    locationSummary: 'Fort, Galle',
    serviceDistricts: ['Galle', 'Matara', 'Hambantota'],
    serviceCategories: ['MEP & Solar Installations', 'Waterproofing & Roofing'],
    verificationState: 'Appealed',
    verifiedScopeLabel: 'Appeal Pending CIDA Renewal Audit',
    verificationExpiresAt: '2026-10-01T00:00:00Z',
  },
};

const INITIAL_USERS: AdminUserAccount[] = [
  {
    id: 'adm-001',
    fullName: 'Nadeesha Perera',
    email: 'admin@buildzync.lk',
    phone: '+94 11 245 8900',
    accountCategory: 'PlatformAdmin',
    accountState: 'Active',
    organisationId: null,
    organisationName: 'BuildZync Governance Operations',
    registeredAt: '2025-11-04T08:00:00Z',
    lastLoginAt: '2026-12-05T05:30:00Z',
    mfaEnabled: true,
    tokenVersion: 1,
    preferredLocale: 'en',
    avatarUrl: null,
    activeSessionCount: 1,
    failedLoginAttempts: 0,
    titleLabel: 'Lead Compliance Administrator',
    version: 1,
  },
  {
    id: 'usr-own-101',
    fullName: 'Dilshan Wickramasinghe',
    email: 'dilshan.w@gmail.com',
    phone: '+94 77 412 8890',
    accountCategory: 'ProjectOwner',
    accountState: 'Active',
    organisationId: null,
    organisationName: null,
    registeredAt: '2026-03-18T10:15:00Z',
    lastLoginAt: '2026-12-04T16:40:00Z',
    mfaEnabled: false,
    tokenVersion: 2,
    preferredLocale: 'en',
    avatarUrl: null,
    activeSessionCount: 1,
    failedLoginAttempts: 0,
    titleLabel: 'Private Residential Owner (Colombo)',
    version: 2,
  },
  {
    id: 'usr-own-102',
    fullName: 'Kavindi Jayasuriya',
    email: 'kavindi.j@outlook.com',
    phone: '+94 71 884 2219',
    accountCategory: 'ProjectOwner',
    accountState: 'Active',
    organisationId: null,
    organisationName: null,
    registeredAt: '2026-06-09T09:20:00Z',
    lastLoginAt: '2026-12-03T11:12:00Z',
    mfaEnabled: false,
    tokenVersion: 1,
    preferredLocale: 'si',
    avatarUrl: null,
    activeSessionCount: 1,
    failedLoginAttempts: 0,
    titleLabel: 'Commercial Plot Owner (Kandy)',
    version: 1,
  },
  {
    id: 'usr-pm-201',
    fullName: 'Roshan Senanayake',
    email: 'roshan@ceylonapex.lk',
    phone: '+94 77 309 4410',
    accountCategory: 'ContractorPM',
    accountState: 'Active',
    organisationId: 'org-101',
    organisationName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    registeredAt: '2026-01-22T07:45:00Z',
    lastLoginAt: '2026-12-05T04:55:00Z',
    mfaEnabled: true,
    tokenVersion: 3,
    preferredLocale: 'en',
    avatarUrl: null,
    activeSessionCount: 2,
    failedLoginAttempts: 0,
    titleLabel: 'Principal Project Manager',
    version: 3,
  },
  {
    id: 'usr-pm-202',
    fullName: 'Tharindu Bandara',
    email: 'tharindu@kandyheritage.lk',
    phone: '+94 76 551 0934',
    accountCategory: 'ContractorPM',
    accountState: 'Active',
    organisationId: 'org-102',
    organisationName: 'Kandy Heritage Constructions (Pvt) Ltd',
    registeredAt: '2026-04-11T12:00:00Z',
    lastLoginAt: '2026-12-04T19:05:00Z',
    mfaEnabled: true,
    tokenVersion: 1,
    preferredLocale: 'si',
    avatarUrl: null,
    activeSessionCount: 1,
    failedLoginAttempts: 0,
    titleLabel: 'Director & Lead PM',
    version: 1,
  },
  {
    id: 'usr-pm-203',
    fullName: 'Suresh Karunaratne',
    email: 'suresh@southerncoast.lk',
    phone: '+94 77 908 1123',
    accountCategory: 'ContractorPM',
    accountState: 'Suspended',
    organisationId: 'org-103',
    organisationName: 'Southern Coast Infra Works (Pvt) Ltd',
    registeredAt: '2026-02-14T08:30:00Z',
    lastLoginAt: '2026-11-21T14:22:00Z',
    mfaEnabled: false,
    tokenVersion: 5,
    preferredLocale: 'en',
    avatarUrl: null,
    activeSessionCount: 0,
    failedLoginAttempts: 3,
    titleLabel: 'Managing Partner',
    version: 5,
  },
  {
    id: 'usr-sup-301',
    fullName: 'Pradeep Kumara',
    email: 'pradeep.site@ceylonapex.lk',
    phone: '+94 75 619 3302',
    accountCategory: 'SiteSupervisor',
    accountState: 'Active',
    organisationId: 'org-101',
    organisationName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    registeredAt: '2026-05-03T06:50:00Z',
    lastLoginAt: '2026-12-05T03:18:00Z',
    mfaEnabled: false,
    tokenVersion: 1,
    preferredLocale: 'si',
    avatarUrl: null,
    activeSessionCount: 1,
    failedLoginAttempts: 0,
    titleLabel: 'Senior Site Supervisor',
    version: 1,
  },
  {
    id: 'usr-sup-302',
    fullName: 'Aravindan Selvam',
    email: 'aravindan@kandyheritage.lk',
    phone: '+94 77 214 7760',
    accountCategory: 'SiteSupervisor',
    accountState: 'Pending',
    organisationId: 'org-102',
    organisationName: 'Kandy Heritage Constructions (Pvt) Ltd',
    registeredAt: '2026-12-02T11:10:00Z',
    lastLoginAt: '2026-12-02T11:10:00Z',
    mfaEnabled: false,
    tokenVersion: 1,
    preferredLocale: 'ta',
    avatarUrl: null,
    activeSessionCount: 0,
    failedLoginAttempts: 0,
    titleLabel: 'Field Foreman (Invited)',
    version: 1,
  },
  {
    id: 'usr-eng-401',
    fullName: 'Eng. Malith Fernando',
    email: 'malith.eng@ceylonapex.lk',
    phone: '+94 71 399 6610',
    accountCategory: 'SiteEngineer',
    accountState: 'Active',
    organisationId: 'org-101',
    organisationName: 'Ceylon Apex Civil Engineering (Pvt) Ltd',
    registeredAt: '2026-05-19T09:00:00Z',
    lastLoginAt: '2026-12-04T15:40:00Z',
    mfaEnabled: true,
    tokenVersion: 1,
    preferredLocale: 'en',
    avatarUrl: null,
    activeSessionCount: 1,
    failedLoginAttempts: 0,
    titleLabel: 'Chartered Structural Site Engineer',
    version: 1,
  },
];

const INITIAL_LINKED_PROJECTS: Record<string, AdminUserLinkedProject[]> = {
  'usr-own-101': [
    {
      projectId: 'prj-1001',
      referenceCode: 'BZ-PRJ-2026-0142',
      title: 'Nawala Two-Storey Residence',
      status: 'Active',
      district: 'Colombo',
    },
  ],
  'usr-own-102': [
    {
      projectId: 'prj-1002',
      referenceCode: 'BZ-PRJ-2026-0158',
      title: 'Peradeniya Boutique Annex',
      status: 'Active',
      district: 'Kandy',
    },
  ],
  'usr-pm-201': [
    {
      projectId: 'prj-1001',
      referenceCode: 'BZ-PRJ-2026-0142',
      title: 'Nawala Two-Storey Residence',
      status: 'Active',
      district: 'Colombo',
    },
    {
      projectId: 'prj-1004',
      referenceCode: 'BZ-PRJ-2026-0174',
      title: 'Negombo Coastal Villa Shell',
      status: 'HandedOver',
      district: 'Gampaha',
    },
  ],
  'usr-pm-202': [
    {
      projectId: 'prj-1002',
      referenceCode: 'BZ-PRJ-2026-0158',
      title: 'Peradeniya Boutique Annex',
      status: 'Active',
      district: 'Kandy',
    },
  ],
  'usr-sup-301': [
    {
      projectId: 'prj-1001',
      referenceCode: 'BZ-PRJ-2026-0142',
      title: 'Nawala Two-Storey Residence',
      status: 'Active',
      district: 'Colombo',
    },
  ],
  'usr-eng-401': [
    {
      projectId: 'prj-1001',
      referenceCode: 'BZ-PRJ-2026-0142',
      title: 'Nawala Two-Storey Residence',
      status: 'Active',
      district: 'Colombo',
    },
  ],
};

const INITIAL_RESTRICTIONS: AccountRestrictionRecord[] = [
  {
    id: 'rst-001',
    targetUserId: 'usr-pm-203',
    targetUserName: 'Suresh Karunaratne',
    action: 'Restrict',
    previousState: 'Active',
    newState: 'Suspended',
    reason: 'Expired CIDA certificate mismatch and repeated unverified BOQ submission warnings.',
    policyReference: 'POL-VER-04',
    actingAdminName: 'Nadeesha Perera',
    timestamp: '2026-11-22T09:14:00Z',
  },
];

/**
 * Temporary swappable stub implementation of UserGovernanceService.
 */
@Injectable()
export class StubUserGovernanceService extends UserGovernanceService {
  private readonly authService = inject(AdminAuthService);
  private users: AdminUserAccount[] = structuredClone(INITIAL_USERS);
  private restrictions: AccountRestrictionRecord[] = structuredClone(INITIAL_RESTRICTIONS);

  override getUsers(query?: AdminUserDirectoryQuery): Observable<ListEnvelope<AdminUserAccount>> {
    const search = query?.search?.trim().toLowerCase() ?? '';
    const role = query?.role ?? 'ALL';
    const accountState = query?.accountState ?? 'ALL';
    const page = Math.max(1, query?.page ?? 1);
    const pageSize = Math.max(1, query?.pageSize ?? 20);

    const filtered = this.users.filter((user) => {
      if (role !== 'ALL' && user.accountCategory !== role) {
        return false;
      }
      if (accountState !== 'ALL' && user.accountState !== accountState) {
        return false;
      }
      if (!search) {
        return true;
      }
      return (
        user.fullName.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search) ||
        (user.organisationName?.toLowerCase().includes(search) ?? false) ||
        user.titleLabel.toLowerCase().includes(search)
      );
    });

    const start = (page - 1) * pageSize;
    return of({
      items: structuredClone(filtered.slice(start, start + pageSize)),
      totalCount: filtered.length,
      page,
      pageSize,
    }).pipe(delay(160));
  }

  override getUserById(userId: string): Observable<AdminUserDetail> {
    const found = this.users.find((u) => u.id === userId);
    if (!found) {
      return this.failWith({
        status: 404,
        code: 'USER_NOT_FOUND',
        message: `User account ${userId} was not found.`,
      });
    }
    return of(this.buildDetail(found)).pipe(delay(120));
  }

  override restrictUser(
    userId: string,
    request: AdminUserRestrictRequest,
  ): Observable<AdminUserDetail> {
    const currentAdmin = this.authService.currentAdmin();
    if (currentAdmin && currentAdmin.id === userId) {
      return this.failWith({
        status: 403,
        code: 'SELF_SUSPENSION_BLOCKED',
        message: 'Administrators cannot suspend or restrict their own active session.',
      });
    }

    const index = this.users.findIndex((u) => u.id === userId);
    if (index === -1) {
      return this.failWith({
        status: 404,
        code: 'USER_NOT_FOUND',
        message: `User account ${userId} was not found.`,
      });
    }

    const target = this.users[index];
    const previousState = target.accountState;
    const nextState = request.action === 'Suspend' ? 'Suspended' : previousState;

    const updated: AdminUserAccount = {
      ...target,
      accountState: nextState,
      tokenVersion: target.tokenVersion + 1,
      activeSessionCount: 0,
      mfaEnabled: request.action === 'ResetMfa' ? false : target.mfaEnabled,
      version: (target.version ?? 1) + 1,
    };

    this.users[index] = updated;
    this.restrictions = [
      {
        id: `rst-${Date.now()}`,
        targetUserId: updated.id,
        targetUserName: updated.fullName,
        action: 'Restrict',
        previousState,
        newState: nextState,
        reason: request.rationale.trim(),
        policyReference: request.policyReference.trim(),
        actingAdminName: currentAdmin?.fullName ?? 'Platform Admin',
        timestamp: new Date().toISOString(),
      },
      ...this.restrictions,
    ];

    return of(this.buildDetail(updated)).pipe(delay(200));
  }

  override reactivateUser(
    userId: string,
    request: AdminUserReactivateRequest,
  ): Observable<AdminUserDetail> {
    const index = this.users.findIndex((u) => u.id === userId);
    if (index === -1) {
      return this.failWith({
        status: 404,
        code: 'USER_NOT_FOUND',
        message: `User account ${userId} was not found.`,
      });
    }

    const currentAdmin = this.authService.currentAdmin();
    const target = this.users[index];
    const previousState = target.accountState;

    const updated: AdminUserAccount = {
      ...target,
      accountState: 'Active',
      failedLoginAttempts: 0,
      version: (target.version ?? 1) + 1,
    };

    this.users[index] = updated;
    this.restrictions = [
      {
        id: `rst-${Date.now()}`,
        targetUserId: updated.id,
        targetUserName: updated.fullName,
        action: 'Reactivate',
        previousState,
        newState: 'Active',
        reason: request.rationale.trim(),
        actingAdminName: currentAdmin?.fullName ?? 'Platform Admin',
        timestamp: new Date().toISOString(),
      },
      ...this.restrictions,
    ];

    return of(this.buildDetail(updated)).pipe(delay(200));
  }

  private buildDetail(user: AdminUserAccount): AdminUserDetail {
    return {
      ...structuredClone(user),
      linkedProjects: structuredClone(INITIAL_LINKED_PROJECTS[user.id] ?? []),
      restrictionHistory: structuredClone(
        this.restrictions.filter((record) => record.targetUserId === user.id),
      ),
      organisationSummary: user.organisationId
        ? structuredClone(ORGANISATIONS[user.organisationId] ?? null)
        : null,
    };
  }

  private failWith(error: ApiErrorEnvelope): Observable<never> {
    return throwError(() => error);
  }
}
