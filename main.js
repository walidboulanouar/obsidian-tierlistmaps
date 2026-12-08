// Tierlistmaps for Obsidian: a `tierlistmaps` code block shows a live map from tierlistmaps.com, and a command turns the
// list in a note (or the selection) into a tier list, 2x2 map, ranked list or logo wall. No key, no account.
'use strict';
const { Plugin, Modal, Notice, SuggestModal, MarkdownView, requestUrl } = require('obsidian');

const BASE = 'https://tierlistmaps.com';
const KINDS = [
  { name: 'Tier list', mode: 'tier', note: 'Lines are read best first and spread from S to D' },
  { name: 'Ranked list', mode: 'ranked', note: 'A numbered top list, in the order of the lines' },
  { name: '2x2 map', mode: 'quadrant', note: 'Items wait in the tray; drag them onto the grid' },
  { name: 'Alignment chart', mode: 'grid', note: 'Items wait in the tray; drag them into the 3x3 grid' },
  { name: 'Logo wall', mode: 'logowall', note: 'One logo per line: Name=domain.com' },
  { name: 'Starter pack', mode: 'starter', note: 'Six to nine things with captions' },
];

/** A map id from an id, a link or an edit link. */
function mapIdOf(s) {
  const m = /(?:\/m\/)?([A-Za-z0-9]{12})(?:[?#/\s]|$)/.exec(String(s || '').trim());
  return m ? m[1] : null;
}

/** The list items of a note: bullet, numbered and task lines, without the markers. */
function listLines(text) {
  return text.split(/\r?\n/)
    .map((l) => /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(l))
    .filter(Boolean)
    .map((m) => m[1].replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).replace(/[*_`]/g, '').trim())
    .filter(Boolean)
    .slice(0, 300);
}

function itemOf(line, mode, i, n) {
  const [label, src] = line.split('=').map((s) => s.trim());
  const it = { label: label.slice(0, 60) };
  if (src) it[/^https?:/.test(src) ? 'imageUrl' : 'domain'] = src;
  else if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(label)) it.domain = label;
  if (mode === 'tier') {
    const cuts = [0.1, 0.3, 0.65, 0.9, 1], names = ['S', 'A', 'B', 'C', 'D'];
    it.tier = names[cuts.findIndex((c) => i / n < c)];
  } else if ((mode === 'ranked' && i < 100) || (mode === 'starter' && i < 12)) it.rank = i + 1;
  return it;
}

async function api(method, path, body, token) {
  const headers = { accept: 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const r = await requestUrl({ url: BASE + path, method, headers, contentType: 'application/json', body: body === undefined ? undefined : JSON.stringify(body), throw: false });
  if (r.status >= 400) throw new Error((r.json && r.json.error && r.json.error.message) || `tierlistmaps answered ${r.status}`);
  return r.json;
}

class KindModal extends SuggestModal {
  constructor(app, count, onPick) { super(app); this.count = count; this.onPick = onPick; this.setPlaceholder(`What should the ${count} items become?`); }
  getSuggestions(q) { return KINDS.filter((k) => k.name.toLowerCase().includes(q.toLowerCase())); }
  renderSuggestion(k, el) { el.createEl('div', { text: k.name }); el.createEl('small', { text: k.note }); }
  onChooseSuggestion(k) { this.onPick(k); }
}

class TitleModal extends Modal {
  constructor(app, value, onSubmit) { super(app); this.value = value; this.onSubmit = onSubmit; }
  onOpen() {
    const { contentEl } = this;
    contentEl.createEl('h3', { text: 'Title' });
    const input = contentEl.createEl('input', { type: 'text', value: this.value });
    input.style.width = '100%';
    const go = () => { const v = input.value.trim(); if (v) { this.close(); this.onSubmit(v); } };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const btn = contentEl.createEl('button', { text: 'Make it', cls: 'mod-cta' });
    btn.style.marginTop = '12px';
    btn.addEventListener('click', go);
    window.setTimeout(() => input.focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}

module.exports = class TierlistmapsPlugin extends Plugin {
  async onload() {
    // ```tierlistmaps
    // https://tierlistmaps.com/m/<id>   (or the 12 character id; an optional second line "height: 600")
    // ```
    this.registerMarkdownCodeBlockProcessor('tierlistmaps', (source, el) => {
      const id = mapIdOf(source);
      if (!id) { el.createEl('p', { text: 'tierlistmaps: put a map link or id in this block, for example https://tierlistmaps.com/m/AbCdEf123456' }); return; }
      const h = /height:\s*(\d{2,4})/.exec(source);
      const wrap = el.createDiv({ cls: 'tierlistmaps-embed' });
      const frame = wrap.createEl('iframe', { attr: { src: `${BASE}/embed/m/${id}`, title: 'tierlistmaps map', loading: 'lazy', referrerpolicy: 'strict-origin-when-cross-origin' } });
      frame.style.width = '100%';
      frame.style.border = '0';
      frame.style.borderRadius = '8px';
      if (h) frame.style.height = `${h[1]}px`; else frame.style.aspectRatio = '1080 / 1350';
      const links = wrap.createDiv({ cls: 'tierlistmaps-links' });
      links.style.fontSize = '12px';
      links.createEl('a', { text: 'Open on tierlistmaps', href: `${BASE}/m/${id}` });
      links.createSpan({ text: ' · ' });
      links.createEl('a', { text: 'Download PNG', href: `${BASE}/m/${id}?download=png` });
    });

    this.addCommand({
      id: 'make-map-from-list',
      name: 'Make a tier list from the list in this note',
      editorCallback: (editor, view) => {
        const sel = editor.getSelection();
        const text = sel || editor.getValue();
        let lines = listLines(text);
        if (!lines.length && sel) lines = sel.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 300);
        if (!lines.length) { new Notice('No list found. Write a bullet list, or select some lines.'); return; }
        new KindModal(this.app, lines.length, (kind) => {
          const fallback = (view.file && view.file.basename) || 'My tier list';
          new TitleModal(this.app, fallback, (title) => this.make(editor, title, kind, lines));
        }).open();
      },
    });

    this.addCommand({
      id: 'embed-map-link',
      name: 'Embed a tierlistmaps link from the clipboard',
      editorCallback: async (editor) => {
        const clip = await navigator.clipboard.readText().catch(() => '');
        const id = mapIdOf(clip);
        if (!id) { new Notice('Copy a tierlistmaps map link first.'); return; }
        editor.replaceSelection(`\`\`\`tierlistmaps\n${BASE}/m/${id}\n\`\`\`\n`);
      },
    });
  }

  async make(editor, title, kind, lines) {
    const notice = new Notice('Making the map on tierlistmaps.com...', 0);
    try {
      const m = await api('POST', '/api/v1/maps', { title, mode: kind.mode });
      const items = lines.map((l, i) => itemOf(l, kind.mode, i, lines.length));
      for (let i = 0; i < items.length; i += 150) await api('POST', `/api/v1/maps/${m.mapId}/items`, { items: items.slice(i, i + 150) }, m.editToken);
      const cursor = editor.getCursor('to');
      const block = `\n\`\`\`tierlistmaps\n${m.viewUrl}\n\`\`\`\n[Edit the map](${m.editUrl}) (kept 7 days after the last edit; download the PNG to keep it)\n`;
      editor.replaceRange(block, { line: cursor.line + 1, ch: 0 });
      notice.hide();
      new Notice(`"${title}" is ready with ${items.length} items.`);
    } catch (e) {
      notice.hide();
      new Notice(`tierlistmaps: ${e.message}`);
    }
  }
};

module.exports.mapIdOf = mapIdOf;
module.exports.listLines = listLines;
module.exports.itemOf = itemOf;
