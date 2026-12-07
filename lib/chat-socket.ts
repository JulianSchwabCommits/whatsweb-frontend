// Minimal event socket over a native WebSocket. Frames are JSON: { event, data }.
type Handler = (data?: any) => void;

const PING_MS = 30_000;
const MAX_DELAY_MS = 30_000;

export class ChatSocket {
  id = '';
  connected = false;
  private ws: WebSocket | null = null;
  private handlers = new Map<string, Set<Handler>>();
  private ping?: ReturnType<typeof setInterval>;
  private retry?: ReturnType<typeof setTimeout>;
  private attempts = 0;
  private closed = false;

  /** getToken is asked before every (re)connect, so it can hand out a fresh token. */
  constructor(private url: string, private getToken: () => Promise<string>) {}

  on(event: string, handler: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(handler);
  }

  off(event: string, handler?: Handler) {
    if (handler) this.handlers.get(event)?.delete(handler);
    else this.handlers.delete(event);
  }

  emit(event: string, data: unknown) {
    if (this.connected) this.ws?.send(JSON.stringify({ event, data }));
  }

  async connect() {
    this.closed = false;
    let token: string;
    try {
      token = await this.getToken();
    } catch (error) {
      if (!this.closed) this.dispatch('connect_error', error);
      return;
    }
    if (this.closed) return;

    const ws = new WebSocket(this.url, ['whatsweb', token]);
    this.ws = ws;

    ws.onopen = () => {
      this.attempts = 0;
      this.connected = true;
      this.id = crypto.randomUUID();
      this.ping = setInterval(() => ws.send('ping'), PING_MS);
      this.dispatch('connect');
    };

    ws.onmessage = ({ data }) => {
      if (data === 'pong') return;
      const frame = JSON.parse(data);
      this.dispatch(frame.event, frame.data);
    };

    ws.onclose = () => {
      clearInterval(this.ping);
      this.connected = false;
      if (this.closed) return;
      this.dispatch('disconnect');
      if (this.attempts === 2) this.dispatch('connect_error', new Error('Failed to connect to server'));
      const delay = Math.min(1000 * 2 ** this.attempts++, MAX_DELAY_MS);
      this.retry = setTimeout(() => this.connect(), delay);
    };
  }

  disconnect() {
    this.closed = true;
    this.connected = false;
    clearTimeout(this.retry);
    clearInterval(this.ping);
    this.ws?.close(1000);
    this.ws = null;
    this.dispatch('disconnect');
  }

  private dispatch(event: string, data?: unknown) {
    this.handlers.get(event)?.forEach((handler) => handler(data));
  }
}
