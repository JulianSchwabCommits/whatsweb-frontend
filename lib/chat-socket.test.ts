import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ChatSocket } from './chat-socket';

class FakeSocket {
  static all: FakeSocket[] = [];
  sent: string[] = [];
  onopen?: () => void;
  onclose?: () => void;
  onmessage?: (e: { data: string }) => void;
  constructor(public url: string, public protocols: string[]) {
    FakeSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.onclose?.();
  }
}

beforeEach(() => {
  FakeSocket.all = [];
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', FakeSocket);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ChatSocket', () => {
  test('sends the token as a subprotocol and routes frames both ways', async () => {
    const socket = new ChatSocket('wss://x/api/ws', async () => 'tok');
    const got = vi.fn();
    socket.on('message', got);
    await socket.connect();
    const ws = FakeSocket.all[0];
    expect(ws.protocols).toEqual(['whatsweb', 'tok']);
    ws.onopen!();
    socket.emit('joinRoom', { room: 'a' });
    ws.onmessage!({ data: JSON.stringify({ event: 'message', data: { content: 'hi' } }) });
    ws.onmessage!({ data: 'pong' });
    expect(ws.sent).toEqual(['{"event":"joinRoom","data":{"room":"a"}}']);
    expect(got).toHaveBeenCalledExactlyOnceWith({ content: 'hi' });
  });

  test('reconnects with a freshly fetched token, but not after disconnect()', async () => {
    let n = 0;
    const socket = new ChatSocket('wss://x', async () => `t${++n}`);
    await socket.connect();
    FakeSocket.all[0].onclose!();
    await vi.advanceTimersByTimeAsync(1000);
    expect(FakeSocket.all[1].protocols[1]).toBe('t2');
    socket.disconnect();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(FakeSocket.all).toHaveLength(2);
  });

  test('reports an expired session instead of connecting', async () => {
    const socket = new ChatSocket('wss://x', async () => {
      throw new Error('Session expired');
    });
    const failed = vi.fn();
    socket.on('connect_error', failed);
    await socket.connect();
    expect(failed).toHaveBeenCalled();
    expect(FakeSocket.all).toHaveLength(0);
  });
});
