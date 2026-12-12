import fs from 'node:fs';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import type {
  CallStatus,
  CasePriority,
  FraudStatus,
  LossCalculatorInputs,
  PilotScopingPlan,
  SignalState,
  TradingAlertStatus,
  VerificationCheckId,
  VerificationStatus,
} from '../src/types/demo.ts';
import type { NeuroCallRepository } from './db.ts';
import { validateNoSecrets } from '../src/utils/guardrails.ts';
import { SseHub } from './sse.ts';

const MAX_BODY_BYTES = 256 * 1024;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const VALID_SIGNALS = new Set<SignalState>(['none', 'green', 'amber', 'red']);
const VALID_CALL_STATUSES = new Set<CallStatus>([
  'incoming',
  'active',
  'on_hold',
  'paused_verification',
  'ended',
]);
const VALID_VERIF_CHECKS = new Set<VerificationCheckId>([
  'trusted_device',
  'in_app_approval',
  'registered_channel',
  'kyc_identity',
]);
const VALID_VERIF_STATUSES = new Set<VerificationStatus>(['pending', 'passed', 'failed']);
const VALID_FRAUD_STATUSES = new Set<FraudStatus>([
  'New',
  'Under Investigation',
  'Escalated',
  'Resolved',
  'False Alarm',
]);
const VALID_PRIORITIES = new Set<CasePriority>(['Critical', 'High', 'Medium', 'Low']);
const VALID_ALERT_STATUSES = new Set<TradingAlertStatus>([
  'New',
  'Under Review',
  'Cleared',
  'Escalated',
]);

class HttpError extends Error {
  public readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function sendText(
  res: ServerResponse,
  status: number,
  contentType: string,
  body: string,
  downloadFilename?: string,
): void {
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
  };
  if (downloadFilename) {
    headers['Content-Disposition'] = `attachment; filename="${downloadFilename}"`;
  }
  res.writeHead(status, headers);
  res.end(body);
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new HttpError(413, 'Request payload exceeds 256 KB limit.');
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new HttpError(400, 'Expected a JSON object body.');
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'Malformed JSON request body.');
  }
}

function assertSafeText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const check = validateNoSecrets(value);
  if (!check.safe) {
    throw new HttpError(400, check.reason ?? 'Blocked by security policy.');
  }
  return value;
}

function tryServeStatic(staticDir: string, pathname: string, res: ServerResponse): boolean {
  if (!fs.existsSync(staticDir)) return false;
  const resolvedRoot = path.resolve(staticDir);
  const cleanPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const candidate = path.resolve(resolvedRoot, cleanPath);

  if (!candidate.startsWith(resolvedRoot)) {
    sendJson(res, 403, { error: 'Forbidden path.' });
    return true;
  }

  let targetFile = candidate;
  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    targetFile = path.join(resolvedRoot, 'index.html');
  }
  if (!fs.existsSync(targetFile)) return false;

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(targetFile).pipe(res);
  return true;
}

export interface BackendApp {
  server: http.Server;
  hub: SseHub;
  close: () => Promise<void>;
}

export function createBackendApp(options: {
  repo: NeuroCallRepository;
  staticDir?: string;
  corsOrigin?: string;
}): BackendApp {
  const { repo, staticDir = path.join(process.cwd(), 'dist'), corsOrigin = '*' } = options;
  const hub = new SseHub();

  const applyCommonHeaders = (res: ServerResponse) => {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
  };

  const server = http.createServer(async (req, res) => {
    applyCommonHeaders(res);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const pathname = reqUrl.pathname;
    const method = req.method ?? 'GET';

    try {
      // Server-Sent Events live stream
      if (method === 'GET' && pathname === '/api/events') {
        hub.addClient(res);
        return;
      }

      if (method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          status: 'ok',
          service: 'neurocall-fraud-defence-backend',
          storage: 'sqlite',
          dbPath: repo.dbPath === ':memory:' ? ':memory:' : path.basename(repo.dbPath),
          sseClients: hub.clientCount(),
          boundaries: {
            simulatedSignalsOnly: true,
            liveVoiceDetection: false,
            liveExchangeControls: false,
            secretCollectionAllowed: false,
          },
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/state') {
        sendJson(res, 200, repo.getSnapshot());
        return;
      }

      if (method === 'POST' && pathname === '/api/demo/reset') {
        const snapshot = repo.resetDemoData();
        hub.broadcast('demo_reset');
        sendJson(res, 200, snapshot);
        return;
      }

      if (method === 'GET' && pathname === '/api/cases') {
        sendJson(res, 200, { cases: repo.getCases() });
        return;
      }

      if (method === 'POST' && pathname === '/api/cases') {
        const created = repo.launchNewScenarioCall();
        hub.broadcast(`case_created:${created.id}`);
        sendJson(res, 201, { case: created, snapshot: repo.getSnapshot() });
        return;
      }

      if (method === 'GET' && pathname === '/api/trading-alerts') {
        sendJson(res, 200, { tradingAlerts: repo.getTradingAlerts() });
        return;
      }

      if (method === 'GET' && pathname === '/api/webhooks') {
        sendJson(res, 200, { webhookLogs: repo.getWebhookLogs() });
        return;
      }

      if (method === 'PUT' && pathname === '/api/calculator') {
        const body = await readJsonBody(req);
        const patch: Partial<LossCalculatorInputs> = {};
        if (typeof body.lossPerIncident === 'number') patch.lossPerIncident = body.lossPerIncident;
        if (typeof body.incidentsPerYear === 'number') patch.incidentsPerYear = body.incidentsPerYear;
        if (typeof body.callsScreenedPerYear === 'number')
          patch.callsScreenedPerYear = body.callsScreenedPerYear;
        if (typeof body.pricePerCheck === 'number') patch.pricePerCheck = body.pricePerCheck;
        if (typeof body.assumedAvoidedSharePct === 'number')
          patch.assumedAvoidedSharePct = body.assumedAvoidedSharePct;
        if (typeof body.includeOptionalOpsCost === 'boolean')
          patch.includeOptionalOpsCost = body.includeOptionalOpsCost;
        if (typeof body.optionalOpsCostPerYear === 'number')
          patch.optionalOpsCostPerYear = body.optionalOpsCostPerYear;

        const calculatorInputs = repo.updateCalculatorInputs(patch);
        hub.broadcast('calculator_updated');
        sendJson(res, 200, { calculatorInputs });
        return;
      }

      if (method === 'POST' && pathname === '/api/calculator/reset') {
        const calculatorInputs = repo.resetCalculatorInputs();
        hub.broadcast('calculator_reset');
        sendJson(res, 200, { calculatorInputs });
        return;
      }

      if (method === 'PUT' && pathname === '/api/pilot-scoping') {
        const body = await readJsonBody(req);
        const patch: Partial<PilotScopingPlan> = {};
        if (typeof body.exchangeProfile === 'string') {
          patch.exchangeProfile = assertSafeText(body.exchangeProfile);
        }
        if (
          body.evaluationMode === 'Shadow Mode (Recorded Audio)' ||
          body.evaluationMode === 'Controlled Live Queue (Advisory Banner)'
        ) {
          patch.evaluationMode = body.evaluationMode;
        }
        if (typeof body.dailyRecoveryCallVolume === 'number') {
          patch.dailyRecoveryCallVolume = Math.max(0, body.dailyRecoveryCallVolume);
        }
        if (typeof body.targetDurationWeeks === 'number') {
          patch.targetDurationWeeks = Math.max(1, body.targetDurationWeeks);
        }
        if (Array.isArray(body.includedWorkflows)) {
          patch.includedWorkflows = body.includedWorkflows.filter(
            (w): w is string => typeof w === 'string',
          );
        }
        if (typeof body.successCriteriaNote === 'string') {
          patch.successCriteriaNote = assertSafeText(body.successCriteriaNote);
        }

        const pilotScoping = repo.updatePilotScoping(patch);
        hub.broadcast('pilot_scoping_updated');
        sendJson(res, 200, { pilotScoping });
        return;
      }

      if (method === 'GET' && pathname === '/api/pilot-scoping/export') {
        const md = repo.exportPilotBriefMarkdown();
        sendText(
          res,
          200,
          'text/markdown; charset=utf-8',
          md,
          'neurocall-controlled-pilot-brief.md',
        );
        return;
      }

      // Trading Alert status update: PATCH /api/trading-alerts/:alertId
      const alertMatch = pathname.match(/^\/api\/trading-alerts\/([^/]+)$/);
      if (alertMatch && method === 'PATCH') {
        const alertId = decodeURIComponent(alertMatch[1]);
        const body = await readJsonBody(req);
        const status = body.status as TradingAlertStatus;
        if (!VALID_ALERT_STATUSES.has(status)) {
          throw new HttpError(400, 'Invalid trading alert status.');
        }
        const opsNote = body.opsNote !== undefined ? assertSafeText(body.opsNote) : undefined;
        const updated = repo.updateTradingAlertStatus(alertId, status, opsNote);
        if (!updated) throw new HttpError(404, `Trading alert ${alertId} not found.`);
        hub.broadcast(`trading_alert_updated:${alertId}`);
        sendJson(res, 200, { tradingAlert: updated, snapshot: repo.getSnapshot() });
        return;
      }

      // Case-specific endpoints: /api/cases/:id/...
      const caseMatch = pathname.match(/^\/api\/cases\/([^/]+)(?:\/(.*))?$/);
      if (caseMatch) {
        const caseId = decodeURIComponent(caseMatch[1]);
        const subRoute = caseMatch[2] ?? '';

        if (method === 'GET' && subRoute === '') {
          const demoCase = repo.getCase(caseId);
          if (!demoCase) throw new HttpError(404, `Case ${caseId} not found.`);
          sendJson(res, 200, { case: demoCase });
          return;
        }

        if (method === 'GET' && subRoute === 'export') {
          const format = reqUrl.searchParams.get('format') ?? 'md';
          const demoCase = repo.getCase(caseId);
          if (!demoCase) throw new HttpError(404, `Case ${caseId} not found.`);
          if (format === 'json') {
            sendText(
              res,
              200,
              'application/json; charset=utf-8',
              JSON.stringify(
                {
                  demoNotice: 'SIMULATED DEMO CASE SUMMARY — NO REAL PERSONAL DATA',
                  exportedAt: new Date().toISOString(),
                  case: demoCase,
                },
                null,
                2,
              ),
              `${caseId.toLowerCase()}-audit.json`,
            );
            return;
          }
          const md = repo.exportCaseMarkdown(caseId)!;
          sendText(
            res,
            200,
            'text/markdown; charset=utf-8',
            md,
            `${caseId.toLowerCase()}-audit-report.md`,
          );
          return;
        }

        if (method === 'PATCH' && subRoute === 'call-status') {
          const body = await readJsonBody(req);
          const status = body.status as CallStatus;
          if (!VALID_CALL_STATUSES.has(status)) {
            throw new HttpError(400, 'Invalid call status.');
          }
          const updated = repo.updateCallStatus(caseId, status);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`call_status:${caseId}`);
          sendJson(res, 200, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }

        if (method === 'POST' && subRoute === 'signal') {
          const body = await readJsonBody(req);
          const signalState = body.signalState as SignalState;
          if (!VALID_SIGNALS.has(signalState)) {
            throw new HttpError(400, 'Invalid simulated signal state.');
          }
          const sourceModule =
            typeof body.sourceModule === 'string' && body.sourceModule.trim()
              ? body.sourceModule.trim()
              : 'Signal Demo';
          const autoNotifyOps = Boolean(body.autoNotifyOps);
          const updated = repo.triggerSignal(caseId, signalState, sourceModule, autoNotifyOps);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`signal:${caseId}:${signalState}`);
          sendJson(res, 200, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }

        if (method === 'POST' && subRoute === 'pause') {
          const body = await readJsonBody(req);
          const sourceModule =
            typeof body.sourceModule === 'string' && body.sourceModule.trim()
              ? body.sourceModule.trim()
              : 'Live Calls';
          const updated = repo.pauseSensitiveChanges(caseId, sourceModule);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`pause:${caseId}`);
          sendJson(res, 200, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }

        if (method === 'POST' && subRoute === 'escalate') {
          const updated = repo.escalateFromSupport(caseId);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`escalate:${caseId}`);
          sendJson(res, 200, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }

        if (method === 'POST' && subRoute === 'replay') {
          const updated = repo.replayIncomingCall(caseId);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`replay:${caseId}`);
          sendJson(res, 200, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }

        const verifMatch = subRoute.match(/^verification\/([^/]+)$/);
        if (method === 'PATCH' && verifMatch) {
          const checkId = decodeURIComponent(verifMatch[1]) as VerificationCheckId;
          if (!VALID_VERIF_CHECKS.has(checkId)) {
            throw new HttpError(400, 'Invalid verification check ID.');
          }
          const body = await readJsonBody(req);
          const status = body.status as VerificationStatus;
          if (!VALID_VERIF_STATUSES.has(status)) {
            throw new HttpError(400, 'Invalid verification status.');
          }
          const note = body.note !== undefined ? assertSafeText(body.note) : undefined;
          const updated = repo.updateVerificationItem(caseId, checkId, status, note);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`verification:${caseId}:${checkId}`);
          sendJson(res, 200, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }

        if (method === 'PATCH' && subRoute === 'fraud') {
          const body = await readJsonBody(req);
          const patch: {
            assignedAnalyst?: string;
            fraudStatus?: FraudStatus;
            priority?: CasePriority;
            finalDecision?: string;
          } = {};
          if (typeof body.assignedAnalyst === 'string') {
            patch.assignedAnalyst = assertSafeText(body.assignedAnalyst);
          }
          if (body.fraudStatus !== undefined) {
            if (!VALID_FRAUD_STATUSES.has(body.fraudStatus as FraudStatus)) {
              throw new HttpError(400, 'Invalid fraud status.');
            }
            patch.fraudStatus = body.fraudStatus as FraudStatus;
          }
          if (body.priority !== undefined) {
            if (!VALID_PRIORITIES.has(body.priority as CasePriority)) {
              throw new HttpError(400, 'Invalid case priority.');
            }
            patch.priority = body.priority as CasePriority;
          }
          if (typeof body.finalDecision === 'string') {
            patch.finalDecision = assertSafeText(body.finalDecision);
          }
          const updated = repo.updateFraudMetadata(caseId, patch);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`fraud:${caseId}`);
          sendJson(res, 200, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }

        if (method === 'POST' && subRoute === 'notes') {
          const body = await readJsonBody(req);
          const text = assertSafeText(body.text);
          if (!text.trim()) {
            throw new HttpError(400, 'Investigation note cannot be empty.');
          }
          const author =
            typeof body.author === 'string' && body.author.trim()
              ? assertSafeText(body.author.trim())
              : 'Fraud Desk (Demo)';
          const updated = repo.addCaseNote(caseId, author, text);
          if (!updated) throw new HttpError(404, `Case ${caseId} not found.`);
          hub.broadcast(`note:${caseId}`);
          sendJson(res, 201, { case: updated, snapshot: repo.getSnapshot() });
          return;
        }
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: `Unknown API endpoint: ${method} ${pathname}` });
        return;
      }

      if (method === 'GET' && tryServeStatic(staticDir, pathname, res)) {
        return;
      }

      sendJson(res, 404, {
        error: 'Frontend build not found in dist/. Run "npm run build" or use the Vite dev server.',
      });
    } catch (err) {
      if (err instanceof HttpError) {
        sendJson(res, err.status, { error: err.message });
        return;
      }
      console.error('[NeuroCall Backend Error]', err);
      sendJson(res, 500, { error: 'Internal server error in demo backend.' });
    }
  });

  const close = async () => {
    hub.close();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  };

  return { server, hub, close };
}
