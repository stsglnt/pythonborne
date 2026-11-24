// The owner's admin panel: who has played and when each was last signed in.
// The button only appears when the server says this sign-in is the owner, and the server checks again
// (verified Google sign-in, exact email) before it sends a single row. Nothing here changes any data.
import { platform, type AdminPlayer } from '../platform';
import { dialog, esc, isOpen } from './overlay';

const STYLE = `
#adminbtn { position:fixed; left:14px; bottom:14px; z-index:5; padding:6px 12px; background:rgba(20,16,26,.85); border-color:#c070ff; color:#e0b0ff; font-size:13px; }
#adminbtn.hide { display:none; }
.admin-table { width:100%; border-collapse:collapse; font-size:13px; }
.admin-table th, .admin-table td { text-align:left; padding:5px 8px; border-bottom:1px solid var(--line); vertical-align:top; }
.admin-table th { color:var(--gold, #e8c170); font-weight:600; position:sticky; top:0; background:#15131c; }
.admin-wrap { max-height:60vh; overflow:auto; margin-top:8px; }
.admin-table td small { color:var(--muted, #9a90a8); }
@media (max-width: 640px) { .admin-table .adm-opt { display:none; } }
`;

/** "3 min ago", "yesterday", "12 days ago" */
export function ago(iso: string | null, now = Date.now()): string {
  if (!iso) return '—';
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + 'Z');
  if (Number.isNaN(t)) return '—';
  const m = Math.max(0, Math.round((now - t) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
const when = (iso: string | null) => {
  if (!iso) return '—';
  const t = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + 'Z');
  return Number.isNaN(t.getTime()) ? '—' : t.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

export function adminTable(rows: AdminPlayer[]): string {
  return `<div class="admin-wrap"><table class="admin-table"><thead><tr><th>Email</th><th>Last seen</th><th class="adm-opt">First seen</th><th class="adm-opt">Name on board</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${r.guest ? '<span class="muted">Guest</span>' : esc(r.email || '(no email)')}</td><td>${esc(ago(r.last_seen))}<br><small>${esc(when(r.last_seen))}</small></td>
      <td class="adm-opt"><small>${esc(when(r.first_seen))}</small></td><td class="adm-opt">${r.handle ? esc(r.handle) : '<small>—</small>'}</td></tr>`).join('')}
  </tbody></table></div>`;
}

const count = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;

export async function openAdmin(load: () => Promise<AdminPlayer[] | null> = () => platform().adminPlayers?.() ?? Promise.resolve(null)) {
  const rows = await load();
  const body = rows
    ? `<div class="subtitle">${count(rows.filter(r => !r.guest).length, 'signed-in player')} · ${count(rows.filter(r => r.guest).length, 'guest')} · most recent first</div>${adminTable(rows)}
       <p class="meta">Last seen = the last time their game talked to the server (refreshed every few minutes while they play). A guest is someone playing without signing in: one row per browser, no name, forgotten after 90 days.</p>`
    : '<p>The server refused or could not be reached. (The free server may be waking up: try again in a minute.)</p>';
  await dialog(`<div class="title">Admin</div>${body}`, [{ label: 'Close', value: 'ok', primary: true, key: 'Esc' }]);
}

/** the button in the bottom-left corner, for the owner only */
export function mountAdminButton(force = false) {
  if (!force && !platform().isOwner) return;
  if (document.getElementById('adminbtn')) return;
  const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
  const b = document.createElement('button');
  b.id = 'adminbtn'; b.className = 'btn'; b.textContent = '⚙ Admin'; b.title = 'Players and last sign-in (owner only)';
  b.onclick = () => { if (!isOpen()) void openAdmin(); };
  document.body.appendChild(b);
  // out of the way while a fight, dialog or mini-game is open
  window.setInterval(() => b.classList.toggle('hide', isOpen()), 400);
}
