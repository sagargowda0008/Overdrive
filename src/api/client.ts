import type {
  CallStatus,
  CasePriority,
  DemoCase,
  DemoSnapshot,
  FraudStatus,
  LossCalculatorInputs,
  PilotScopingPlan,
  SignalState,
  TradingAlert,
  TradingAlertStatus,
  VerificationCheckId,
  VerificationStatus,
} from '../types/demo.ts';

const API_URL_STORAGE_KEY = 'neurocall_api_base_url';

export function getConfiguredApiBaseUrl(): string {
  try {
    const custom = window.localStorage.getItem(API_URL_STORAGE_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage access errors
  }
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  return typeof envUrl === 'string' && envUrl.trim() ? envUrl.trim().replace(/\/+$/, '') : '';
}

export function setConfiguredApiBaseUrl(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (!cleaned) {
      window.localStorage.removeItem(API_URL_STORAGE_KEY);
    } else {
      window.localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
    }
  } catch {
    // Ignore storage errors
  }
}

export function buildApiUrl(path: string): string {
  const base = getConfiguredApiBaseUrl();
  return base ? `${base}${path}` : path;
}

export class ApiError extends Error {
  public readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = buildApiUrl(path);
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(res.status, 'Backend API not available at this origin.');
  }

  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      typeof data.error === 'string' ? data.error : `Request failed (${res.status})`,
    );
  }
  return data as T;
}

export const backendApi = {
  getHealth: () =>
    requestJson<{
      status: string;
      storage: string;
      dbPath: string;
      sseClients: number;
      boundaries: Record<string, boolean>;
    }>('/api/health'),

  getState: () => requestJson<DemoSnapshot>('/api/state'),

  resetDemo: () => requestJson<DemoSnapshot>('/api/demo/reset', { method: 'POST' }),

  createNewScenarioCall: () =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>('/api/cases', { method: 'POST' }),

  triggerSignal: (
    caseId: string,
    signalState: SignalState,
    sourceModule: string,
    autoNotifyOps: boolean,
  ) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/signal`,
      {
        method: 'POST',
        body: JSON.stringify({ signalState, sourceModule, autoNotifyOps }),
      },
    ),

  updateCallStatus: (caseId: string, status: CallStatus) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/call-status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    ),

  pauseSensitiveChanges: (caseId: string, sourceModule: string) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/pause`,
      {
        method: 'POST',
        body: JSON.stringify({ sourceModule }),
      },
    ),

  escalateCase: (caseId: string) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/escalate`,
      { method: 'POST' },
    ),

  replayCall: (caseId: string) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/replay`,
      { method: 'POST' },
    ),

  updateVerificationItem: (
    caseId: string,
    checkId: VerificationCheckId,
    status: VerificationStatus,
    note?: string,
  ) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/verification/${encodeURIComponent(checkId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      },
    ),

  updateFraudMetadata: (
    caseId: string,
    patch: {
      assignedAnalyst?: string;
      fraudStatus?: FraudStatus;
      priority?: CasePriority;
      finalDecision?: string;
    },
  ) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/fraud`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    ),

  addCaseNote: (caseId: string, author: string, text: string) =>
    requestJson<{ case: DemoCase; snapshot: DemoSnapshot }>(
      `/api/cases/${encodeURIComponent(caseId)}/notes`,
      {
        method: 'POST',
        body: JSON.stringify({ author, text }),
      },
    ),

  updateTradingAlert: (alertId: string, status: TradingAlertStatus, opsNote?: string) =>
    requestJson<{ tradingAlert: TradingAlert; snapshot: DemoSnapshot }>(
      `/api/trading-alerts/${encodeURIComponent(alertId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, opsNote }),
      },
    ),

  updateCalculator: (patch: Partial<LossCalculatorInputs>) =>
    requestJson<{ calculatorInputs: LossCalculatorInputs }>('/api/calculator', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  resetCalculator: () =>
    requestJson<{ calculatorInputs: LossCalculatorInputs }>('/api/calculator/reset', {
      method: 'POST',
    }),

  updatePilotScoping: (patch: Partial<PilotScopingPlan>) =>
    requestJson<{ pilotScoping: PilotScopingPlan }>('/api/pilot-scoping', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
};
