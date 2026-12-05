import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ContractorVerificationService } from '../../core/services/contractor-verification.service';
import {
  ApiErrorEnvelope,
  BusinessVerificationState,
  ContractorSuspensionCommand,
  ListEnvelope,
  VerificationChecklistItem,
  VerificationDecisionCommand,
  VerificationQueueQuery,
  VerificationStatusCounts,
  VerificationSubmission,
} from '../models';

const DEFAULT_CHECKLIST = (checkedAll = false): VerificationChecklistItem[] => [
  {
    code: 'CHK-BRN',
    label: 'Registrar of Companies BRN Certificate verified & active',
    checked: checkedAll,
    notes: checkedAll ? 'BRN verified against Registrar of Companies extract.' : '',
  },
  {
    code: 'CHK-CIDA',
    label: 'CIDA Grade Registration Book valid & unexpired',
    checked: checkedAll,
    notes: checkedAll ? 'CIDA certificate seal and grade validated.' : '',
  },
  {
    code: 'CHK-TAX',
    label: 'IRD Tax Clearance / TIN Registration confirmed',
    checked: checkedAll,
    notes: checkedAll ? 'TIN documentation matched to legal entity.' : '',
  },
  {
    code: 'CHK-ID',
    label: 'Authorized Director / Contractor PM NIC & mandate verified',
    checked: checkedAll,
    notes: checkedAll ? 'Signatory NIC matches Form 1 / Form 20.' : '',
  },
];

const INITIAL_SUBMISSIONS: VerificationSubmission[] = [
  {
    id: 'VER-2026-001',
    orgId: 'ORG-1042',
    companyName: 'Lanka Apex Civil Engineering (Pvt) Ltd',
    tradingName: 'Lanka Apex Builders',
    district: 'Colombo',
    headOfficeAddress: 'No. 48, Ward Place, Colombo 07',
    applicantName: 'Ruwan Perera',
    applicantEmail: 'ruwan.perera@lankaapex.lk',
    applicantPhone: '+94 77 412 8890',
    applicantUserId: 'usr-con-101',
    yearsInBusiness: 12,
    businessRegNo: 'PV-00219842',
    cidaGrade: 'C1',
    accountStateSnapshot: 'Active',
    verificationState: 'Pending Review',
    verifiedScope: null,
    expiresAt: null,
    currentEvidenceVersion: 2,
    submittedAt: '2026-12-03T09:15:00Z',
    version: 2,
    checklist: DEFAULT_CHECKLIST(false),
    evidenceHistory: [
      {
        version: 2,
        uploadedAt: '2026-12-03T09:15:00Z',
        files: [
          {
            assetId: 'ast-101-brn',
            docType: 'BRN Certificate (Form 1 / 40)',
            fileName: 'lanka-apex-brn-2026.pdf',
            sizeLabel: '1.4 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Ruwan Perera (Contractor PM)',
            documentNumber: 'PV-00219842',
            issuedDate: '2014-05-19',
            expiryDate: null,
            summaryLines: [
              'Entity Name: Lanka Apex Civil Engineering (Pvt) Ltd',
              'Registration No: PV-00219842 (Active / Good Standing)',
              'Registered Office: No. 48, Ward Place, Colombo 07',
              'Directors Verified: R. Perera, N. Wijesekera',
            ],
          },
          {
            assetId: 'ast-101-cida',
            docType: 'CIDA Grade Registration Certificate',
            fileName: 'lanka-apex-cida-c1-2026.pdf',
            sizeLabel: '2.1 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Ruwan Perera (Contractor PM)',
            documentNumber: 'CIDA/B/C1/4419',
            issuedDate: '2026-01-12',
            expiryDate: '2027-12-31',
            summaryLines: [
              'Construction Industry Development Authority (CIDA)',
              'Classification: Building Construction — Grade C1',
              'Certificate No: CIDA/B/C1/4419',
              'Validity Period: 12 Jan 2026 to 31 Dec 2027',
            ],
          },
          {
            assetId: 'ast-101-tax',
            docType: 'IRD Tax Clearance Certificate',
            fileName: 'lanka-apex-ird-tin.pdf',
            sizeLabel: '860 KB',
            mimeType: 'application/pdf',
            uploadedBy: 'Ruwan Perera (Contractor PM)',
            documentNumber: 'TIN-114982300',
            issuedDate: '2026-10-04',
            expiryDate: '2027-03-31',
            summaryLines: [
              'Inland Revenue Department — Tax Identification No: 114982300',
              'Filing Status: Compliant up to Q3 2026',
            ],
          },
        ],
      },
      {
        version: 1,
        uploadedAt: '2026-11-28T14:20:00Z',
        files: [
          {
            assetId: 'ast-101-nic',
            docType: 'Authorized Director NIC & Board Resolution',
            fileName: 'director-nic-mandate.pdf',
            sizeLabel: '640 KB',
            mimeType: 'application/pdf',
            uploadedBy: 'Ruwan Perera (Contractor PM)',
            documentNumber: '198214500912',
            issuedDate: '2020-08-10',
            expiryDate: null,
            summaryLines: [
              'Authorized Signatory: Ruwan Saminda Perera',
              'Board Resolution dated 25 Nov 2026 authorizing BuildZync representation.',
            ],
          },
        ],
      },
    ],
    decisionHistory: [],
  },
  {
    id: 'VER-2026-002',
    orgId: 'ORG-1051',
    companyName: 'Kandy Heritage Constructions (Pvt) Ltd',
    tradingName: 'Kandy Heritage Builders',
    district: 'Kandy',
    headOfficeAddress: 'No. 214, Peradeniya Road, Kandy',
    applicantName: 'Chaminda Bandara',
    applicantEmail: 'chaminda@kandyheritage.lk',
    applicantPhone: '+94 81 223 4109',
    applicantUserId: 'usr-con-102',
    yearsInBusiness: 9,
    businessRegNo: 'PV-00184320',
    cidaGrade: 'C2',
    accountStateSnapshot: 'Active',
    verificationState: 'Appealed',
    verifiedScope: null,
    expiresAt: null,
    currentEvidenceVersion: 2,
    submittedAt: '2026-12-01T11:45:00Z',
    version: 3,
    appealStatement:
      'We have obtained the updated 2026–2027 CIDA renewal endorsement and corrected the mismatch on our registered Peradeniya Road address in Form 13. Kindly re-evaluate our accreditation.',
    checklist: [
      {
        code: 'CHK-BRN',
        label: 'Registrar of Companies BRN Certificate verified & active',
        checked: true,
        notes: 'Form 13 address update matches BRN extract.',
      },
      {
        code: 'CHK-CIDA',
        label: 'CIDA Grade Registration Book valid & unexpired',
        checked: false,
        notes: 'Awaiting inspector confirmation of renewed CIDA endorsement.',
      },
      {
        code: 'CHK-TAX',
        label: 'IRD Tax Clearance / TIN Registration confirmed',
        checked: true,
        notes: 'Valid until Mar 2027.',
      },
      {
        code: 'CHK-ID',
        label: 'Authorized Director / Contractor PM NIC & mandate verified',
        checked: true,
        notes: 'Verified against board extract.',
      },
    ],
    evidenceHistory: [
      {
        version: 2,
        uploadedAt: '2026-12-01T11:45:00Z',
        files: [
          {
            assetId: 'ast-102-cida-v2',
            docType: 'Renewed CIDA Grade C2 Certificate (Appeal)',
            fileName: 'kandy-heritage-cida-renewed.pdf',
            sizeLabel: '1.9 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Chaminda Bandara',
            documentNumber: 'CIDA/B/C2/2901',
            issuedDate: '2026-11-30',
            expiryDate: '2027-11-30',
            summaryLines: [
              'CIDA Grade C2 Renewal Endorsement — Building Construction',
              'Valid through 30 Nov 2027',
            ],
          },
        ],
      },
      {
        version: 1,
        uploadedAt: '2026-11-18T08:30:00Z',
        files: [
          {
            assetId: 'ast-102-brn-v1',
            docType: 'BRN Certificate',
            fileName: 'kandy-heritage-brn.pdf',
            sizeLabel: '1.1 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Chaminda Bandara',
            documentNumber: 'PV-00184320',
            issuedDate: '2017-03-11',
            expiryDate: null,
            summaryLines: ['Entity: Kandy Heritage Constructions (Pvt) Ltd', 'BRN: PV-00184320'],
          },
        ],
      },
    ],
    decisionHistory: [
      {
        id: 'DEC-881',
        evidenceVersion: 1,
        decision: 'Rejected',
        verifiedScope: 'N/A',
        expiresAt: null,
        reason: 'Uploaded CIDA Grade C2 registration book expired on 31 Oct 2026.',
        adminName: 'Nimali Fernando',
        timestamp: '2026-11-22T15:10:00Z',
      },
    ],
  },
  {
    id: 'VER-2026-003',
    orgId: 'ORG-1064',
    companyName: 'Southern Crest Engineering Services',
    tradingName: 'Southern Crest',
    district: 'Galle',
    headOfficeAddress: 'No. 19, Wakwella Road, Galle',
    applicantName: 'Kasun Jayawardena',
    applicantEmail: 'kasun@southerncrest.lk',
    applicantPhone: '+94 91 224 7721',
    applicantUserId: 'usr-con-103',
    yearsInBusiness: 7,
    businessRegNo: 'PV-00241908',
    cidaGrade: 'C3',
    accountStateSnapshot: 'Active',
    verificationState: 'Pending Review',
    verifiedScope: null,
    expiresAt: null,
    currentEvidenceVersion: 1,
    submittedAt: '2026-12-04T06:50:00Z',
    version: 1,
    checklist: DEFAULT_CHECKLIST(false),
    evidenceHistory: [
      {
        version: 1,
        uploadedAt: '2026-12-04T06:50:00Z',
        files: [
          {
            assetId: 'ast-103-brn',
            docType: 'BRN Certificate',
            fileName: 'southern-crest-brn.pdf',
            sizeLabel: '1.2 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Kasun Jayawardena',
            documentNumber: 'PV-00241908',
            issuedDate: '2019-07-02',
            expiryDate: null,
            summaryLines: ['Entity: Southern Crest Engineering Services', 'BRN: PV-00241908'],
          },
          {
            assetId: 'ast-103-cida',
            docType: 'CIDA Grade C3 Certificate',
            fileName: 'southern-crest-cida.pdf',
            sizeLabel: '1.6 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Kasun Jayawardena',
            documentNumber: 'CIDA/B/C3/7720',
            issuedDate: '2026-02-01',
            expiryDate: '2027-01-31',
            summaryLines: ['CIDA Grade C3', 'Expiry: 31 Jan 2027'],
          },
        ],
      },
    ],
    decisionHistory: [],
  },
  {
    id: 'VER-2026-004',
    orgId: 'ORG-1018',
    companyName: 'Serendib Structural Systems PLC',
    tradingName: 'Serendib Structural',
    district: 'Colombo',
    headOfficeAddress: 'Level 9, Park Street Tower, Colombo 02',
    applicantName: 'Dilshan Senanayake',
    applicantEmail: 'dilshan@serendibstruct.lk',
    applicantPhone: '+94 11 268 9001',
    applicantUserId: 'usr-con-104',
    yearsInBusiness: 18,
    businessRegNo: 'PQ-00011294',
    cidaGrade: 'C1',
    accountStateSnapshot: 'Active',
    verificationState: 'Verified',
    verifiedScope: 'Residential & Commercial Building Construction (CIDA C1)',
    expiresAt: '2027-11-15',
    currentEvidenceVersion: 1,
    submittedAt: '2026-11-10T10:00:00Z',
    version: 2,
    checklist: DEFAULT_CHECKLIST(true),
    evidenceHistory: [
      {
        version: 1,
        uploadedAt: '2026-11-10T10:00:00Z',
        files: [
          {
            assetId: 'ast-104-brn',
            docType: 'PLC Certificate of Incorporation',
            fileName: 'serendib-pq-11294.pdf',
            sizeLabel: '2.4 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Dilshan Senanayake',
            documentNumber: 'PQ-00011294',
            issuedDate: '2008-04-14',
            expiryDate: null,
            summaryLines: ['Public Listed Entity — PQ-00011294', 'Good Standing Confirmed'],
          },
          {
            assetId: 'ast-104-cida',
            docType: 'CIDA Grade C1 Certificate',
            fileName: 'serendib-cida-c1.pdf',
            sizeLabel: '1.8 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Dilshan Senanayake',
            documentNumber: 'CIDA/B/C1/1022',
            issuedDate: '2026-01-05',
            expiryDate: '2027-11-15',
            summaryLines: ['CIDA Grade C1 — Major Building Works'],
          },
        ],
      },
    ],
    decisionHistory: [
      {
        id: 'DEC-790',
        evidenceVersion: 1,
        decision: 'Verified',
        verifiedScope: 'Residential & Commercial Building Construction (CIDA C1)',
        expiresAt: '2027-11-15',
        reason: 'All four BRN, CIDA, IRD, and Director identity checks passed cleanly.',
        adminName: 'Nimali Fernando',
        timestamp: '2026-11-12T16:30:00Z',
      },
    ],
  },
  {
    id: 'VER-2026-005',
    orgId: 'ORG-1077',
    companyName: 'Wayamba MEP & Solar Specialists (Pvt) Ltd',
    tradingName: 'Wayamba MEP',
    district: 'Kurunegala',
    headOfficeAddress: 'No. 88, Negombo Road, Kurunegala',
    applicantName: 'Tharindu Ekanayake',
    applicantEmail: 'tharindu@wayambamep.lk',
    applicantPhone: '+94 37 222 5412',
    applicantUserId: 'usr-con-105',
    yearsInBusiness: 6,
    businessRegNo: 'PV-00268901',
    cidaGrade: 'SP',
    accountStateSnapshot: 'Active',
    verificationState: 'Needs Information',
    verifiedScope: null,
    expiresAt: null,
    currentEvidenceVersion: 1,
    submittedAt: '2026-11-26T13:20:00Z',
    version: 2,
    checklist: [
      {
        code: 'CHK-BRN',
        label: 'Registrar of Companies BRN Certificate verified & active',
        checked: true,
        notes: 'BRN verified.',
      },
      {
        code: 'CHK-CIDA',
        label: 'CIDA Grade Registration Book valid & unexpired',
        checked: true,
        notes: 'CIDA Specialist (SP) Electrical & HVAC verified.',
      },
      {
        code: 'CHK-TAX',
        label: 'IRD Tax Clearance / TIN Registration confirmed',
        checked: false,
        notes: 'Uploaded TIN slip is illegible; requested clearer scan.',
      },
      {
        code: 'CHK-ID',
        label: 'Authorized Director / Contractor PM NIC & mandate verified',
        checked: true,
        notes: 'Signatory NIC confirmed.',
      },
    ],
    evidenceHistory: [
      {
        version: 1,
        uploadedAt: '2026-11-26T13:20:00Z',
        files: [
          {
            assetId: 'ast-105-cida',
            docType: 'CIDA Specialist (SP) Registration',
            fileName: 'wayamba-cida-sp.pdf',
            sizeLabel: '1.3 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Tharindu Ekanayake',
            documentNumber: 'CIDA/SP/EL/884',
            issuedDate: '2026-03-01',
            expiryDate: '2027-02-28',
            summaryLines: ['CIDA Specialist Grade SP — MEP & Solar Systems'],
          },
        ],
      },
    ],
    decisionHistory: [
      {
        id: 'DEC-885',
        evidenceVersion: 1,
        decision: 'Needs Information',
        verifiedScope: 'Pending Resubmission',
        expiresAt: null,
        reason: 'Please re-upload a clear copy of the 2026 IRD Tax Clearance certificate.',
        adminName: 'Nimali Fernando',
        timestamp: '2026-11-29T10:15:00Z',
      },
    ],
  },
  {
    id: 'VER-2026-006',
    orgId: 'ORG-1080',
    companyName: 'Gampaha Metro Contractors',
    tradingName: 'Metro Contractors',
    district: 'Gampaha',
    headOfficeAddress: 'No. 14, Station Road, Gampaha',
    applicantName: 'Mahesh Silva',
    applicantEmail: 'mahesh@gampahametro.lk',
    applicantPhone: '+94 33 222 8810',
    applicantUserId: 'usr-con-106',
    yearsInBusiness: 4,
    businessRegNo: 'WF-00091244',
    cidaGrade: 'C3',
    accountStateSnapshot: 'Pending',
    verificationState: 'Rejected',
    verifiedScope: null,
    expiresAt: null,
    currentEvidenceVersion: 1,
    submittedAt: '2026-11-15T09:05:00Z',
    version: 2,
    checklist: [
      {
        code: 'CHK-BRN',
        label: 'Registrar of Companies BRN Certificate verified & active',
        checked: false,
        notes: 'Business registration belongs to sole proprietorship with expired renewal.',
      },
      {
        code: 'CHK-CIDA',
        label: 'CIDA Grade Registration Book valid & unexpired',
        checked: false,
        notes: 'Missing valid CIDA seal.',
      },
      {
        code: 'CHK-TAX',
        label: 'IRD Tax Clearance / TIN Registration confirmed',
        checked: true,
        notes: 'TIN matched.',
      },
      {
        code: 'CHK-ID',
        label: 'Authorized Director / Contractor PM NIC & mandate verified',
        checked: true,
        notes: 'NIC matched.',
      },
    ],
    evidenceHistory: [
      {
        version: 1,
        uploadedAt: '2026-11-15T09:05:00Z',
        files: [
          {
            assetId: 'ast-106-brn',
            docType: 'Provincial Business Registration',
            fileName: 'gampaha-wf-91244.pdf',
            sizeLabel: '740 KB',
            mimeType: 'application/pdf',
            uploadedBy: 'Mahesh Silva',
            documentNumber: 'WF-00091244',
            issuedDate: '2022-01-14',
            expiryDate: '2025-12-31',
            summaryLines: ['Provincial BRN WF-00091244 (Renewal overdue)'],
          },
        ],
      },
    ],
    decisionHistory: [
      {
        id: 'DEC-870',
        evidenceVersion: 1,
        decision: 'Rejected',
        verifiedScope: 'N/A',
        expiresAt: null,
        reason: 'Submitted provincial business registration expired on 31 Dec 2025 without renewal receipt.',
        adminName: 'Nimali Fernando',
        timestamp: '2026-11-19T14:40:00Z',
      },
    ],
  },
  {
    id: 'VER-2026-007',
    orgId: 'ORG-0991',
    companyName: 'Ruhuna Infrastructure & Civil Works (Pvt) Ltd',
    tradingName: 'Ruhuna Civil',
    district: 'Colombo',
    headOfficeAddress: 'No. 102, Havelock Road, Colombo 05',
    applicantName: 'Pradeep Kumara',
    applicantEmail: 'pradeep@ruhunacivil.lk',
    applicantPhone: '+94 11 258 4410',
    applicantUserId: 'usr-con-107',
    yearsInBusiness: 11,
    businessRegNo: 'PV-00142098',
    cidaGrade: 'C2',
    accountStateSnapshot: 'Active',
    verificationState: 'Expired',
    verifiedScope: 'Commercial & Multi-Storey Residential (CIDA C2)',
    expiresAt: '2026-11-30',
    currentEvidenceVersion: 1,
    submittedAt: '2025-11-20T08:00:00Z',
    version: 2,
    checklist: DEFAULT_CHECKLIST(true),
    evidenceHistory: [
      {
        version: 1,
        uploadedAt: '2025-11-20T08:00:00Z',
        files: [
          {
            assetId: 'ast-107-cida',
            docType: 'CIDA Grade C2 Certificate (2025-2026)',
            fileName: 'ruhuna-cida-2025.pdf',
            sizeLabel: '1.5 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Pradeep Kumara',
            documentNumber: 'CIDA/B/C2/1980',
            issuedDate: '2025-11-15',
            expiryDate: '2026-11-30',
            summaryLines: ['Expired on 30 Nov 2026 — awaiting 2027 annual CIDA renewal.'],
          },
        ],
      },
    ],
    decisionHistory: [
      {
        id: 'DEC-512',
        evidenceVersion: 1,
        decision: 'Verified',
        verifiedScope: 'Commercial & Multi-Storey Residential (CIDA C2)',
        expiresAt: '2026-11-30',
        reason: 'Annual CIDA Grade C2 certification approved for 12-month cycle.',
        adminName: 'Nimali Fernando',
        timestamp: '2025-11-24T11:20:00Z',
      },
    ],
  },
  {
    id: 'VER-2026-008',
    orgId: 'ORG-0944',
    companyName: 'Kelani Valley Builders (Pvt) Ltd',
    tradingName: 'Kelani Valley',
    district: 'Gampaha',
    headOfficeAddress: 'No. 77, Kandy Road, Kadawatha',
    applicantName: 'Nadeesha Wickramasinghe',
    applicantEmail: 'nadeesha@kelanivalley.lk',
    applicantPhone: '+94 11 292 6610',
    applicantUserId: 'usr-con-108',
    yearsInBusiness: 8,
    businessRegNo: 'PV-00199312',
    cidaGrade: 'C2',
    accountStateSnapshot: 'Suspended',
    verificationState: 'Revoked',
    verifiedScope: 'Revoked under Compliance Directive',
    expiresAt: null,
    currentEvidenceVersion: 1,
    submittedAt: '2026-09-02T10:15:00Z',
    version: 4,
    checklist: DEFAULT_CHECKLIST(false),
    evidenceHistory: [
      {
        version: 1,
        uploadedAt: '2026-09-02T10:15:00Z',
        files: [
          {
            assetId: 'ast-108-cida',
            docType: 'CIDA Grade C2 Certificate',
            fileName: 'kelani-valley-cida.pdf',
            sizeLabel: '1.7 MB',
            mimeType: 'application/pdf',
            uploadedBy: 'Nadeesha Wickramasinghe',
            documentNumber: 'CIDA/B/C2/5502',
            issuedDate: '2026-01-10',
            expiryDate: '2026-12-31',
            summaryLines: ['Revoked pending statutory compliance audit.'],
          },
        ],
      },
    ],
    decisionHistory: [
      {
        id: 'DEC-830',
        evidenceVersion: 1,
        decision: 'Revoked',
        verifiedScope: 'Revoked',
        expiresAt: null,
        reason: 'CIDA accreditation suspended by regulatory notice; public directory visibility revoked.',
        adminName: 'Nimali Fernando',
        timestamp: '2026-10-18T09:05:00Z',
      },
    ],
  },
];

const ALL_STATES: readonly BusinessVerificationState[] = [
  'Unverified',
  'Pending Review',
  'Needs Information',
  'Verified',
  'Rejected',
  'Expired',
  'Revoked',
  'Appealed',
];

/**
 * Temporary swappable stub implementation of ContractorVerificationService.
 * Enforces BuildZync checklist, reason, concurrency, and self-suspension rules locally.
 */
@Injectable()
export class StubContractorVerificationService extends ContractorVerificationService {
  private readonly authService = inject(AdminAuthService);
  private submissions: VerificationSubmission[] = structuredClone(INITIAL_SUBMISSIONS);

  constructor() {
    super();
    this.syncPendingBadgeCount();
  }

  override getQueue(query?: VerificationQueueQuery): Observable<ListEnvelope<VerificationSubmission>> {
    const search = query?.search?.trim().toLowerCase() ?? '';
    const stateFilter = query?.verificationState ?? 'ALL';
    const accountFilter = query?.accountState ?? 'ALL';
    const cidaFilter = query?.cidaGrade ?? 'ALL';
    const page = Math.max(1, query?.page ?? 1);
    const pageSize = Math.max(1, query?.pageSize ?? 20);

    const filtered = this.submissions.filter((item) => {
      if (stateFilter !== 'ALL' && item.verificationState !== stateFilter) {
        return false;
      }
      if (accountFilter !== 'ALL' && item.accountStateSnapshot !== accountFilter) {
        return false;
      }
      if (cidaFilter !== 'ALL' && item.cidaGrade !== cidaFilter) {
        return false;
      }
      if (search) {
        const haystack = [
          item.id,
          item.companyName,
          item.tradingName,
          item.applicantName,
          item.applicantEmail,
          item.businessRegNo,
          item.district,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(search)) {
          return false;
        }
      }
      return true;
    });

    const start = (page - 1) * pageSize;
    const items = structuredClone(filtered.slice(start, start + pageSize));

    return of({
      items,
      totalCount: filtered.length,
      page,
      pageSize,
    }).pipe(delay(200));
  }

  override getStatusCounts(): Observable<VerificationStatusCounts> {
    const counts = ALL_STATES.reduce((acc, state) => {
      acc[state] = 0;
      return acc;
    }, {} as VerificationStatusCounts);

    for (const item of this.submissions) {
      counts[item.verificationState] = (counts[item.verificationState] ?? 0) + 1;
    }

    return of(counts).pipe(delay(100));
  }

  override getSubmissionById(submissionId: string): Observable<VerificationSubmission> {
    const found = this.submissions.find((item) => item.id === submissionId);
    if (!found) {
      return this.failWith({
        status: 404,
        code: 'SUBMISSION_NOT_FOUND',
        message: `Verification case ${submissionId} could not be found.`,
      });
    }
    return of(structuredClone(found)).pipe(delay(180));
  }

  override updateChecklist(
    submissionId: string,
    checklist: VerificationChecklistItem[],
  ): Observable<VerificationSubmission> {
    const index = this.submissions.findIndex((item) => item.id === submissionId);
    if (index < 0) {
      return this.failWith({
        status: 404,
        code: 'SUBMISSION_NOT_FOUND',
        message: `Verification case ${submissionId} could not be found.`,
      });
    }

    const updated: VerificationSubmission = {
      ...this.submissions[index],
      checklist: structuredClone(checklist),
    };
    this.submissions[index] = updated;
    return of(structuredClone(updated)).pipe(delay(150));
  }

  override submitDecision(
    submissionId: string,
    command: VerificationDecisionCommand,
  ): Observable<VerificationSubmission> {
    const index = this.submissions.findIndex((item) => item.id === submissionId);
    if (index < 0) {
      return this.failWith({
        status: 404,
        code: 'SUBMISSION_NOT_FOUND',
        message: `Verification case ${submissionId} could not be found.`,
      });
    }

    const existing = this.submissions[index];
    if (command.expectedVersion !== existing.version) {
      return this.failWith({
        status: 409,
        code: 'CONCURRENCY_CONFLICT',
        message: 'This verification case was modified by another administrator. Reload and retry.',
      });
    }

    const reason = command.reason.trim();
    if (reason.length < 5) {
      return this.failWith({
        status: 400,
        code: 'REASON_REQUIRED',
        message: 'A governance decision rationale of at least 5 characters is mandatory.',
      });
    }

    if (command.decision === 'Verified') {
      const allChecked = command.checklist.length > 0 && command.checklist.every((item) => item.checked);
      if (!allChecked) {
        return this.failWith({
          status: 400,
          code: 'CHECKLIST_INCOMPLETE',
          message: 'All 4 compliance checklist items (BRN, CIDA, Tax, Identity) must be verified before approval.',
        });
      }
      if (!command.expiresAt) {
        return this.failWith({
          status: 400,
          code: 'EXPIRY_REQUIRED',
          message: 'Certificate expiry date is required when approving contractor verification.',
        });
      }
    }

    const adminName = this.authService.currentAdmin()?.fullName ?? 'Platform Admin';
    const decisionRecord = {
      id: `DEC-${Math.floor(1000 + Math.random() * 9000)}`,
      evidenceVersion: existing.currentEvidenceVersion,
      decision: command.decision,
      verifiedScope:
        command.decision === 'Verified'
          ? command.verifiedScope?.trim() || `Verified CIDA ${existing.cidaGrade}`
          : command.decision,
      expiresAt: command.decision === 'Verified' ? (command.expiresAt ?? null) : null,
      reason,
      adminName,
      timestamp: new Date().toISOString(),
    };

    const updated: VerificationSubmission = {
      ...existing,
      verificationState: command.decision,
      verifiedScope:
        command.decision === 'Verified' ? decisionRecord.verifiedScope : existing.verifiedScope,
      expiresAt: command.decision === 'Verified' ? decisionRecord.expiresAt : existing.expiresAt,
      checklist: structuredClone(command.checklist),
      decisionHistory: [decisionRecord, ...existing.decisionHistory],
      version: existing.version + 1,
    };

    this.submissions[index] = updated;
    this.syncPendingBadgeCount();

    return of(structuredClone(updated)).pipe(delay(260));
  }

  override suspendContractor(
    submissionId: string,
    command: ContractorSuspensionCommand,
  ): Observable<VerificationSubmission> {
    const index = this.submissions.findIndex((item) => item.id === submissionId);
    if (index < 0) {
      return this.failWith({
        status: 404,
        code: 'SUBMISSION_NOT_FOUND',
        message: `Verification case ${submissionId} could not be found.`,
      });
    }

    const existing = this.submissions[index];
    if (command.expectedVersion !== existing.version) {
      return this.failWith({
        status: 409,
        code: 'CONCURRENCY_CONFLICT',
        message: 'Case version mismatch. Refresh before applying account suspension.',
      });
    }

    const activeAdmin = this.authService.currentAdmin();
    if (activeAdmin && existing.applicantUserId === activeAdmin.id) {
      return this.failWith({
        status: 403,
        code: 'SELF_SUSPENSION_BLOCKED',
        message: 'Administrators cannot suspend their own active session.',
      });
    }

    const policyRef = command.policyRef.trim();
    const reason = command.reason.trim();
    if (!policyRef || reason.length < 5) {
      return this.failWith({
        status: 400,
        code: 'SUSPENSION_RATIONALE_REQUIRED',
        message: 'Policy Reference and a suspension reason (min 5 characters) are required.',
      });
    }

    // Account state is strictly separated from BusinessVerificationState.
    const adminName = activeAdmin?.fullName ?? 'Platform Admin';
    const governanceNote = {
      id: `GOV-${Math.floor(1000 + Math.random() * 9000)}`,
      evidenceVersion: existing.currentEvidenceVersion,
      decision: existing.verificationState,
      verifiedScope: `Account Suspended (${policyRef})`,
      expiresAt: existing.expiresAt ?? null,
      reason: `[${policyRef}] ${reason}`,
      adminName,
      timestamp: new Date().toISOString(),
    };

    const updated: VerificationSubmission = {
      ...existing,
      accountStateSnapshot: 'Suspended',
      decisionHistory: [governanceNote, ...existing.decisionHistory],
      version: existing.version + 1,
    };

    this.submissions[index] = updated;
    return of(structuredClone(updated)).pipe(delay(260));
  }

  private syncPendingBadgeCount(): void {
    const actionable = this.submissions.filter(
      (item) =>
        item.verificationState === 'Pending Review' || item.verificationState === 'Appealed',
    ).length;
    this.authService.setPendingVerificationsCount(actionable);
  }

  private failWith(error: ApiErrorEnvelope): Observable<never> {
    return throwError(() => error);
  }
}
