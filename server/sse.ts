import type { ServerResponse } from 'node:http';

export class SseHub {
  private readonly clients = new Set<ServerResponse>();
  private readonly heartbeatTimer: ReturnType<typeof setInterval>;

  constructor() {
    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients) {
        try {
          client.write(': ping\n\n');
        } catch {
          this.clients.delete(client);
        }
      }
    }, 25_000);
    this.heartbeatTimer.unref();
  }

  public addClient(res: ServerResponse): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(
      `event: connected\ndata: ${JSON.stringify({ status: 'connected', timestamp: new Date().toISOString() })}\n\n`,
    );
    this.clients.add(res);

    const cleanup = () => {
      this.clients.delete(res);
    };
    res.on('close', cleanup);
    res.on('error', cleanup);
  }

  public broadcast(reason: string): void {
    const payload = JSON.stringify({
      type: 'state_updated',
      reason,
      timestamp: new Date().toISOString(),
    });
    for (const client of this.clients) {
      try {
        client.write(`event: state_updated\ndata: ${payload}\n\n`);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  public clientCount(): number {
    return this.clients.size;
  }

  public close(): void {
    clearInterval(this.heartbeatTimer);
    for (const client of this.clients) {
      try {
        client.end();
      } catch {
        // Ignore stream shutdown errors
      }
    }
    this.clients.clear();
  }
}
