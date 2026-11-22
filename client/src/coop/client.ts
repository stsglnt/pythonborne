// The co-op connection: one WebSocket to the API server, opened only when the player uses
// the Pyre of __init__ or the Mirror of the REPL (co-op stays off otherwise).
// Server messages are documented in docs/API.md (Co-op).
import { API_URL, platform } from '../platform';

export interface Peer { id: string; handle: string; look: Record<string, unknown>; level?: number }
export interface FlameInfo { id: string; handle: string; look: Record<string, unknown>; level: number }
export interface CoopSession {
  id: string; role: 'host' | 'phantom'; area: string; peer: Peer; world: Record<string, unknown>;
  phantom_hp: number; phantom_max: number; embers: number;
}
export interface OnlinePlayer { id: string; handle: string; level: number; look: Record<string, unknown>; area: string; pyre: boolean; status: 'idle' | 'flame' | 'mirror' | 'summoning' | 'session'; flame?: string }
export interface PresenceInfo { handle: string; level: number; look: unknown; area: string; max_hp: number; pyre: boolean }
export type Msg = { t: string; [k: string]: any };
type Fn = (m: Msg) => void;

/** local testing: a dev token ("dev:<id>:<email>") accepted only by a server started with DEV_AUTH=1 */
function devToken(): string | null {
  try { return new URLSearchParams(location.search).get('coopdev') ?? localStorage.getItem('pb-coop-dev'); } catch { return null; }
}

class CoopClient {
  ws: WebSocket | null = null;
  status: 'off' | 'connecting' | 'on' = 'off';
  planted: string | null = null;
  mirror: string | null = null;
  flames: FlameInfo[] = [];
  session: CoopSession | null = null;
  presets: string[] = [];
  /** free text in this session: both players have allowed it */
  chatOn = false;
  /** your partner in this session allows free text */
  chatPeer = false;
  /** Online: you appear in other online players' list and see theirs (remembered in this browser) */
  online = (() => { try { return localStorage.getItem('pb-coop-online') === '1'; } catch { return false; } })();
  onlineList: OnlinePlayer[] = [];
  private presenceInfo: PresenceInfo | null = null;
  /** I allow free text with strangers (off by default; remembered in this browser) */
  chatMine = (() => { try { return localStorage.getItem('pb-coop-chat') === '1'; } catch { return false; } })();
  private handlers = new Map<string, Set<Fn>>();
  private queue: Msg[] = [];
  private retry = 0;
  private wanted = false;

  /** co-op needs the deployed server and a signed-in player (or a local dev token) */
  get available(): boolean { return !!API_URL && (platform().kind === 'api' || !!devToken()); }

  on(t: string, fn: Fn): () => void {
    if (!this.handlers.has(t)) this.handlers.set(t, new Set());
    this.handlers.get(t)!.add(fn);
    return () => this.handlers.get(t)?.delete(fn);
  }
  emit(m: Msg) {
    this.handlers.get(m.t)?.forEach(f => { try { f(m); } catch (e) { console.error(e); } });
    this.handlers.get('*')?.forEach(f => { try { f(m); } catch (e) { console.error(e); } });
  }

  async connect(): Promise<boolean> {
    this.wanted = true;
    if (this.status !== 'off') return true;
    if (!this.available) return false;
    const token = (await platform().token?.()) ?? devToken();
    if (!token) return false;
    this.status = 'connecting';
    const ws = new WebSocket(API_URL.replace(/^http/, 'ws') + '/ws');
    this.ws = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({ t: 'auth', token }));
    };
    ws.onmessage = ev => {
      let m: Msg;
      try { m = JSON.parse(ev.data); } catch { return; }
      this.receive(m);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null; this.status = 'off';
      this.emit({ t: 'socket', on: false });
      // keep trying while something depends on the connection
      if (this.wanted && (this.planted || this.mirror || this.session || this.online)) {
        const wait = Math.min(15000, 1000 * 2 ** this.retry++);
        window.setTimeout(() => { void this.connect().then(ok => { if (ok) this.resume(); }); }, wait);
      }
    };
    return true;
  }

  setChat(on: boolean) {
    this.chatMine = on;
    try { localStorage.setItem('pb-coop-chat', on ? '1' : '0'); } catch { /* storage off */ }
    this.send({ t: 'chat_pref', on });
  }

  /** go online or offline */
  async setOnline(on: boolean, info?: PresenceInfo): Promise<boolean> {
    this.online = on;
    try { localStorage.setItem('pb-coop-online', on ? '1' : '0'); } catch { /* storage off */ }
    if (info) this.presenceInfo = info;
    if (on) {
      if (!(await this.connect())) { this.online = false; return false; }
      this.send({ t: 'presence', on: true, ...this.presenceInfo });
    } else {
      this.onlineList = [];
      if (this.ws) this.send({ t: 'presence', on: false });
      this.idle();
    }
    this.emit({ t: 'online_changed' });
    return true;
  }
  /** where you are and how you look, sent again when it changes (travel, level up) */
  updatePresence(info: PresenceInfo) {
    this.presenceInfo = info;
    if (this.online && this.status === 'on') this.send({ t: 'presence', on: true, ...info });
  }
  call(target: string, profile: Record<string, unknown>) { this.send({ t: 'call', target, ...profile }); }

  private resume() {
    if (this.online && this.presenceInfo) this.send({ t: 'presence', on: true, ...this.presenceInfo });
    if (this.lastPlant) this.send(this.lastPlant);
    if (this.mirror) this.send({ t: 'mirror', area: this.mirror });
  }
  private lastPlant: Msg | null = null;

  private receive(m: Msg) {
    switch (m.t) {
      case 'hello':
        this.status = 'on'; this.retry = 0; this.presets = m.presets ?? [];
        if (this.chatMine) this.ws?.send(JSON.stringify({ t: 'chat_pref', on: true }));
        for (const q of this.queue.splice(0)) this.ws?.send(JSON.stringify(q));
        this.emit({ t: 'socket', on: true });
        // the session ended while this game was offline (the 30 s wait ran out): nobody will say so, so end it here
        if (m.in_session === false && this.session) {
          this.emit(m);
          this.receive({ t: 'ended', reason: 'disconnected', embers: this.session.embers });
          return;
        }
        break;
      case 'planted': this.planted = m.area; break;
      case 'extinguished': this.planted = null; this.lastPlant = null; break;
      case 'flames': if (m.area === this.mirror) this.flames = m.list ?? []; break;
      case 'session':
        this.session = m as unknown as CoopSession; this.planted = null; this.lastPlant = null; this.mirror = null; this.flames = [];
        this.chatOn = !!m.chat; this.chatPeer = !!m.chat_peer;
        break;
      case 'ended': this.session = null; this.chatOn = false; break;
      case 'chat_state': this.chatOn = !!m.on; this.chatPeer = !!(this.session?.role === 'host' ? m.phantom : m.host); break;
      case 'online': this.onlineList = m.list ?? []; break;
      case 'reward': if (this.session) this.session.embers = m.total; break;
      case 'replaced': this.wanted = false; break;
    }
    this.emit(m);
  }

  send(m: Msg) {
    if (this.ws && this.status === 'on') this.ws.send(JSON.stringify(m));
    else if (m.t !== 'pos') { this.queue.push(m); void this.connect(); }
  }

  // ---------- the two items ----------
  async plant(area: string, profile: { handle: string; look: unknown; level: number; max_hp: number }) {
    if (!(await this.connect())) return false;
    this.lastPlant = { t: 'plant', area, ...profile };
    this.send(this.lastPlant);
    return true;
  }
  extinguish() { if (this.planted || this.lastPlant) this.send({ t: 'extinguish' }); this.planted = null; this.lastPlant = null; this.idle(); }
  async raiseMirror(area: string) {
    if (!(await this.connect())) return false;
    this.mirror = area; this.flames = [];
    this.send({ t: 'mirror', area });
    return true;
  }
  lowerMirror() { if (this.mirror) this.send({ t: 'unmirror' }); this.mirror = null; this.flames = []; this.idle(); }
  summon(target: string, profile: Record<string, unknown>) { this.send({ t: 'summon', target, ...profile }); }
  reply(from: string, accept: boolean) { this.send({ t: 'summon_reply', from, accept }); }
  leave() { this.send({ t: 'leave' }); }

  /** close the socket when nothing needs it any more */
  private idle() {
    if (!this.planted && !this.lastPlant && !this.mirror && !this.session && !this.online) {
      this.wanted = false;
      window.setTimeout(() => { if (!this.wanted && this.ws && !this.planted && !this.mirror && !this.session && !this.online) { const w = this.ws; this.ws = null; this.status = 'off'; w.close(); } }, 2000);
    }
  }
  /** a solo fight puts your flame out: you are not idle any more */
  soloFight() { if (this.planted || this.lastPlant) this.extinguish(); }
  endedSession() { this.session = null; this.idle(); }
}

export const coop = new CoopClient();
