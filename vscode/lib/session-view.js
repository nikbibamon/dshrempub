'use strict';

function sessionCopy(locale) {
  const i = locale === 'ru' ? 1 : locale === 'uk' ? 2 : 0;
  const words = (en, ru, uk) => [en, ru, uk][i];
  return {
    sessions: words('Sessions', 'Сессии', 'Сесії'),
    recent: words('Recent sessions', 'Недавние сессии', 'Нещодавні сесії'),
    settings: words('Session settings', 'Настройка сессии', 'Налаштування сесії'),
    back: words('Back to chat', 'Вернуться к чату', 'Повернутися до чату'),
    search: words('Search sessions', 'Поиск по сессиям', 'Пошук у сесіях'),
    refresh: words('Refresh', 'Обновить', 'Оновити'),
    date: words('By date', 'По дате', 'За датою'),
    duration: words('By duration', 'По длительности', 'За тривалістю'),
    sort: words('Sort sessions', 'Сортировка сессий', 'Сортування сесій'),
    empty: words('No local sessions yet.', 'Локальных сессий пока нет.', 'Локальних сесій поки немає.'),
    noMatches: words('No sessions match your search.', 'По этому запросу сессий нет.', 'За цим запитом сесій немає.'),
    signIn: words('Sign in to see your sessions.', 'Войдите, чтобы увидеть свои сессии.', 'Увійдіть, щоб побачити свої сесії.'),
    results: n => words('Sessions found: ' + n, 'Найдено сессий: ' + n, 'Знайдено сесій: ' + n),
    more: n => words('More ' + n, 'Ещё ' + n, 'Ще ' + n),
    untitled: words('Untitled session', 'Сессия без названия', 'Сесія без назви'),
    legacy: words('Earlier chats without an assigned folder', 'Прежние диалоги без назначенной папки', 'Попередні діалоги без призначеної папки'),
    local: words('Folder sessions', 'Сессии папки', 'Сесії папки'),
    archived: words('Archived', 'Архивировано', 'Архівовано'),
    active: words('Active', 'Активна', 'Активна'),
    saved: n => words('Messages saved: ' + n, 'Сохранено сообщений: ' + n, 'Збережено повідомлень: ' + n),
    pin: words('Pin', 'Закрепить', 'Закріпити'),
    unpin: words('Unpin', 'Открепить', 'Відкріпити'),
    pinLimit: words('You can pin three chats. Unpin one first.', 'Можно закрепить три чата. Сначала открепите один.', 'Можна закріпити три чати. Спочатку відкріпіть один.'),
    actions: words('Session actions', 'Действия с сессией', 'Дії із сесією'),
    rename: words('Rename', 'Переименовать', 'Перейменувати'),
    remove: words('Delete', 'Удалить', 'Видалити'),
    needName: words('Enter a name for the session.', 'Введите название сессии.', 'Введіть назву сесії.'),
    confirmDelete: name => words('Delete local chat “' + name + '”?', 'Удалить локальный диалог «' + name + '»?', 'Видалити локальний діалог «' + name + '»?'),
    running: words('Running', 'Выполняется', 'Виконується'),
    completed: words('Completed', 'Завершено', 'Завершено'),
    failed: words('Failed', 'Ошибка', 'Помилка'),
    partial: words('Partial', 'Частично', 'Частково'),
    blocked: words('Blocked', 'Заблокировано', 'Заблоковано'),
    cancelled: words('Cancelled', 'Отменено', 'Скасовано'),
    interrupted: words('Interrupted', 'Прервано', 'Перервано'),
    unknown: words('Status unknown', 'Статус неизвестен', 'Стан невідомий'),
    elapsed: words('Execution time', 'Время выполнения', 'Час виконання'),
    measured: words('Measured ≥', 'Измерено ≥', 'Виміряно ≥'),
    lastCommit: words('Last confirmed auto-commit', 'Последний подтверждённый автокоммит', 'Останній підтверджений автокоміт'),
    shared: words('Shared project', 'Общий проект', 'Спільний проєкт'),
    thread: words('Choose thread', 'Выбрать тред', 'Вибрати гілку'),
    web: words('Open server thread', 'Открыть тред на сервере', 'Відкрити гілку на сервері'),
    selectProject: words('Choose a project folder', 'Выберите папку проекта', 'Виберіть папку проєкту'),
    rules: words('Project instructions', 'Инструкции проекта', 'Інструкції проєкту'),
    applied: words('Applied', 'Применяются', 'Застосовуються'),
    rulesUpTo: words('up to', 'до', 'до'),
    rulesAsk: words('confirmation required', 'нужно подтверждение', 'потрібне підтвердження'),
    rulesPaths: words('depends on referenced files', 'зависит от упомянутых файлов', 'залежить від згаданих файлів'),
    open: words('Open', 'Открыть', 'Відкрити'),
    configure: words('Configure', 'Настроить', 'Налаштувати'),
    change: words('Change', 'Изменить', 'Змінити'),
    manage: words('Manage rules', 'Управление правилами', 'Керування правилами'),
    untrusted: words('Workspace trust is required.', 'Требуется доверие к рабочей области.', 'Потрібна довіра до робочої області.'),
    disabled: words('Off', 'Выключены', 'Вимкнено'),
    included: words('Applied', 'Применяется', 'Застосовується'),
    skipped: words('Skipped', 'Пропущено', 'Пропущено'),
    quarantined: words('Quarantined', 'В карантине', 'У карантині'),
    ruleTruncated: words('Text shortened', 'Текст усечён', 'Текст скорочено'),
    pack: words('Skill pack', 'Пакет навыков', 'Пакет навичок'),
    available: words('Available', 'Доступно', 'Доступно'),
    noPack: words('No pack selected', 'Пакет не выбран', 'Пакет не вибрано'),
    offline: words('Unavailable', 'Недоступно', 'Недоступно'),
    lint: words('Configure automatic checks', 'Настроить автопроверки', 'Налаштувати автоперевірки'),
    autoCommit: words('Auto-commit', 'Автокоммит', 'Автокоміт'),
    afterTask: words('After task', 'После задачи', 'Після завдання'),
    access: words('Agent access', 'Доступ агента', 'Доступ агента'),
    auto: words('Auto', 'Авто', 'Авто'),
    ask: words('Ask first', 'С подтверждением', 'З підтвердженням'),
    manual: words('Ask first', 'С подтверждением', 'З підтвердженням'),
    plan: words('Plan', 'План', 'План'),
    edit: words('Auto edit', 'Автоправки', 'Авторедагування'),
    custom: words('Auto run', 'Автозапуск', 'Автозапуск'),
    full: words('Full access', 'Полный доступ', 'Повний доступ'),
    extra: words('Host-wide access', 'Доступ ко всему хосту', 'Доступ до всього хоста'),
    folder: words('Project folder', 'Папка проекта', 'Папка проєкту'),
    workspace: words('Workspace setting', 'Настройка рабочей области', 'Налаштування робочої області'),
    user: words('User setting', 'Настройка пользователя', 'Налаштування користувача'),
    'folder-user': words('Folder · user preset', 'Папка · пользовательский режим', 'Папка · користувацький режим'),
    attention: words('Needs attention', 'Требует внимания', 'Потребує уваги'),
    scan: words('The last rule scan for this folder was incomplete.', 'Последнее сканирование правил этой папки было усечено.', 'Останнє сканування правил цієї папки було неповним.'),
    reenable: words('Re-enable', 'Включить снова', 'Увімкнути знову'),
    additional: words('More for this project', 'Дополнительно для проекта', 'Додатково для проєкту'),
    connections: words('Project connections', 'Подключения проекта', 'Підключення проєкту'),
    resources: words('Tvijo resources', 'Материалы Tvijo', 'Матеріали Tvijo')
  };
}

function customizationState({ project, rules = [], rulesStatus, rulesNeedConsent, scanTruncated, catalogueCount, pack, packScope, autoCommit, autoCommitScope, access, preset }) {
  const files = rules.map(row => ({
    id: row.quarantineId || row.id, file: row.file, applied: row.includedBytes > 0 && !row.disabled && !row.quarantined,
    conditional: row.status === 'unmatched' && !row.disabled && !row.quarantined, disabled: row.disabled === true,
    truncated: row.truncated === true, quarantined: row.quarantined === true
  }));
  return {
    project, files, rulesStatus, scanTruncated: scanTruncated === true,
    rulesCount: files.filter(row => row.applied).length,
    rulesNeedConsent: !!rulesNeedConsent, rulesDependOnFiles: files.some(row => row.conditional),
    catalogueCount: Number.isInteger(catalogueCount) ? catalogueCount : null, pack, packScope,
    autoCommit, autoCommitScope, access: access?.extra ? 'extra' : access?.enabled ? 'full' : preset || 'ask'
  };
}

const SESSION_HTML = `
<section id="sessions" class="session-screen" aria-labelledby="session-title" hidden>
  <div class="session-heading"><h2 id="session-title"></h2><button id="session-refresh" type="button" class="icon">↻</button><button id="session-close" type="button" class="icon">×</button></div>
  <div id="session-tools"><input id="session-search" type="search" maxlength="200"><select id="session-sort"><option id="session-by-date" value="date"></option><option id="session-by-duration" value="duration"></option></select></div>
  <p id="session-status" role="status"></p><div id="session-rows"></div>
  <div class="session-footer"><button id="session-more" type="button" hidden></button><button id="session-legacy" type="button" hidden></button></div>
</section>
<section id="session-settings" class="session-screen" aria-labelledby="session-settings-title" hidden>
  <div class="session-heading"><h2 id="session-settings-title"></h2><button id="session-settings-close" type="button" class="icon">×</button></div>
  <div id="session-settings-rows"></div>
</section>
`;

const SESSION_CSS = `
.session-screen{flex:1;min-height:0;overflow:auto;padding:12px;box-sizing:border-box}
.session-heading{display:flex;align-items:center;gap:6px;margin-bottom:9px}
.session-heading h2{font-size:15px;line-height:1.3;margin:0 auto 0 0;min-width:0;overflow-wrap:anywhere}
#session-tools{display:flex;flex-wrap:wrap;gap:6px}
#session-search,#session-sort{font:inherit;color:var(--text);background:var(--input);border:1px solid var(--border);padding:6px 8px;border-radius:6px}
#session-search{flex:1 1 135px;min-width:0}
#session-search:focus,#session-sort:focus{outline:1px solid var(--accent)}
#session-status{color:var(--muted);margin:8px 0;font-size:11px}
#session-status:empty{margin:0}
#session-rows,.session-setting-group{border:1px solid var(--border);border-radius:8px;background:var(--raised)}
#session-rows:empty{display:none}
.session-row{display:grid;grid-template-columns:1fr auto auto;column-gap:3px;align-items:start;padding:4px;min-width:0}
.session-row+.session-row,.session-setting+.session-setting{border-top:1px solid var(--border)}
.session-row > button{min-width:0}
.session-open{text-align:left;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}
.session-open[aria-current=true]{border-left:2px solid var(--accent)}
.session-open strong{line-height:1.35}
.session-meta,.session-snippet,.session-setting-note{font-size:11px;color:var(--muted)}
.session-dot{font-size:9px;margin-right:4px;color:var(--muted)}
.session-dot.completed{color:var(--good)}.session-dot.failed{color:var(--bad)}.session-dot.running{color:var(--accent)}
.session-mark{background:color-mix(in srgb,var(--accent) 27%,var(--raised));color:var(--text);border-radius:2px}
.session-pin{filter:grayscale(1);opacity:.65}.session-pin[aria-pressed=true]{filter:none;opacity:1}
.session-row-menu{grid-column:1/-1;display:flex;justify-content:flex-end}
.session-row-menu button,.session-footer button{color:var(--accent)}
.session-footer{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.session-setting-group{margin-bottom:9px;padding:4px 7px}
.session-setting{display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:4px 1px}
.session-setting>button{border-color:var(--border);text-align:left}
.session-setting>span{overflow-wrap:anywhere;min-width:0}
.session-setting-details{margin:7px 0 4px;font-size:11px;color:var(--muted);overflow-wrap:anywhere}
.session-setting-details p{margin:4px 0}
.session-setting-heading{font-size:12px;margin:8px 0 4px}
`;

function bindSessions(document, { post, locale, currentScope, hasLiveQuestion, showChat, focusChat, showRules, showAccess }) {
  const get = id => document.getElementById(id);
  const list = get('sessions'), settings = get('session-settings'), messages = get('messages');
  const search = get('session-search'), sort = get('session-sort'), rows = get('session-rows'), status = get('session-status');
  const more = get('session-more'), older = get('session-legacy');
  let screen = 'chat', recent = null, result = null, model = null, signedIn = false, blocked = false, inline = false, revision;
  let query = '', limit = 10, legacy = false, requestId = 0, notice = '', menus = [], focusable = new Map();
  const c = () => sessionCopy(locale());
  function node(tag, text, className) {
    const value = document.createElement(tag);
    if (text !== undefined) value.textContent = text;
    if (className) value.className = className;
    return value;
  }
  function button(text, run, label) {
    const value = node('button', text);
    value.type = 'button';
    if (label) { value.setAttribute('aria-label', label); value.title = label; }
    value.addEventListener('click', run);
    return value;
  }
  function label(id, text) { get(id).setAttribute('aria-label', text); get(id).title = text; }
  function mark(element, value, ranges) {
    if (!ranges) { element.textContent = value; return; }
    element.append(node('span', ranges.before), node('mark', ranges.match, 'session-mark'), node('span', ranges.after));
  }
  function relative(at) {
    const seconds = Math.round((at - Date.now()) / 1000);
    const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
    const [unit, unitSeconds] = units.find(([, value]) => Math.abs(seconds) >= value) || units.at(-1);
    return new Intl.RelativeTimeFormat(locale(), { numeric: 'auto', style: 'short' })
      .format(Math.round(seconds / unitSeconds), unit).replace(/\.(?=\s|$)/g, '');
  }
  function runtime(ms) {
    const seconds = Math.round(ms / 1000);
    const [unit, value] = seconds >= 3600 ? ['hour', seconds / 3600] : seconds >= 60 ? ['minute', seconds / 60] : ['second', seconds];
    return new Intl.NumberFormat(locale(), { style: 'unit', unit, maximumFractionDigits: 1 }).format(value);
  }
  function ask() { post({ type: 'sessionList', query, limit, legacy, requestId: ++requestId }); }
  function mutate(action, row, options) {
    post({ type: 'sessionChange', action, id: row?.id, revision: (screen === 'list' ? result : recent)?.revision, legacy: screen === 'list' && legacy, ...options });
  }
  function back() {
    screen = 'chat'; notice = ''; legacy = false; query = ''; limit = 5;
    search.value = ''; ++requestId;
    draw(); focusChat();
  }
  function declare() {
    const copy = c();
    for (const id of ['settings-sessions', 'plus-sessions']) get(id).textContent = copy.settings;
    label('session-close', copy.back); label('session-settings-close', copy.back);
    label('session-refresh', copy.refresh); label('session-search', copy.search); label('session-sort', copy.sort);
    search.placeholder = copy.search;
    get('session-by-date').textContent = copy.date;
    get('session-by-duration').textContent = copy.duration;
  }
  function drawList() {
    const copy = c(), visible = screen === 'list' ? result : recent;
    const explicit = screen === 'list', shared = visible?.shared;
    get('session-title').textContent = explicit ? (legacy ? copy.legacy : copy.sessions) : copy.recent;
    get('session-tools').hidden = !explicit || !!shared || !signedIn;
    get('session-close').hidden = !explicit;
    get('session-refresh').hidden = !explicit || !!shared || !signedIn;
    more.hidden = !visible?.remaining || !!shared;
    if (!more.hidden) more.textContent = copy.more(visible.remaining);
    older.hidden = !explicit || !visible?.hasLegacy;
    older.textContent = legacy ? copy.local : copy.legacy;
    const focused = [...focusable].find(([, element]) => element === document.activeElement)?.[0];
    focusable = new Map();
    rows.replaceChildren();
    menus = [];
    if (shared) {
      const section = node('div', undefined, 'session-setting-group');
      section.append(node('strong', copy.shared + ' · ' + shared.project));
      if (shared.thread) section.append(node('p', shared.thread));
      const choose = button(copy.thread, () => post({ type: 'sessionSetting', action: 'thread' })); choose.disabled = blocked;
      section.append(choose);
      if (shared.thread) {
        const refresh = button(copy.refresh, () => post({ type: 'sessionSetting', action: 'refreshThread' })); refresh.disabled = blocked;
        section.append(refresh);
      }
      if (shared.url) section.append(button(copy.web, () => post({ type: 'openSharedThread' })));
      rows.append(section); status.textContent = '';
      return;
    }
    sort.value = visible?.sort || 'date';
    status.textContent = notice || (explicit ? !signedIn ? copy.signIn : visible?.total ? copy.results(visible.total) : query ? copy.noMatches : copy.empty : '');
    const openButtons = [];
    for (const row of visible?.rows || []) {
      const wrapper = node('div', undefined, 'session-row');
      const open = button('', () => row.active ? back() : mutate('switch', row));
      open.className = 'session-open';
      open.disabled = blocked && !row.active;
      if (row.active) open.setAttribute('aria-current', 'true');
      const heading = node('strong');
      mark(heading, row.title || copy.untitled, row.titleMatch);
      const metadata = node('span', undefined, 'session-meta');
      const outcome = ['running','completed','failed','partial','blocked','cancelled','interrupted'].includes(row.outcome) ? row.outcome : 'unknown';
      const dot = node('span', '●', 'session-dot ' + outcome);
      dot.setAttribute('aria-hidden', 'true');
      metadata.append(dot, node('span', copy[outcome]));
      const details = [row.title || copy.untitled, copy[outcome], row.active ? copy.active : copy.archived, copy.saved(row.count)];
      const at = row.updatedAt ?? row.archivedAt;
      if (Number.isFinite(at)) {
        metadata.append(node('span', ' · ' + relative(at)));
        details.push(new Date(at).toLocaleString(locale()));
      }
      if (Number.isSafeInteger(row.commit?.added) && Number.isSafeInteger(row.commit?.removed)) {
        const stats = '+' + row.commit.added + ' −' + row.commit.removed;
        metadata.append(node('span', ' · ' + stats));
        details.push(copy.lastCommit + ' ' + stats);
      }
      if (Number.isFinite(row.elapsed)) {
        const elapsed = runtime(row.elapsed);
        const partial = row.measured !== 'complete';
        metadata.append(node('span', ' · ' + (partial ? '≥' : '') + elapsed));
        details.push((partial ? copy.measured : copy.elapsed) + ' ' + elapsed);
      }
      open.title = details.join(' · ');
      open.setAttribute('aria-label', open.title);
      open.append(heading, metadata);
      if (row.snippet) {
        const snippet = node('span', undefined, 'session-snippet'); mark(snippet, '', row.snippet); open.append(snippet);
      }
      openButtons.push(open);
      focusable.set('open:' + row.id, open);
      wrapper.append(open);
      if (!legacy) {
        const pinned = row.pinRank != null;
        const pin = button('📌', () => mutate('pin', row, { pin: !pinned }), pinned ? copy.unpin : copy.pin);
        pin.className = 'session-pin';
        pin.setAttribute('aria-pressed', String(pinned)); pin.disabled = blocked;
        const actions = node('div', undefined, 'session-row-menu');
        actions.hidden = true;
        const menu = button('···', () => {
          const open = actions.hidden;
          for (const item of menus) { item.actions.hidden = true; item.menu.setAttribute('aria-expanded', 'false'); }
          actions.hidden = !open; menu.setAttribute('aria-expanded', String(open));
          if (open) rename.focus();
        }, copy.actions);
        menu.setAttribute('aria-expanded', 'false'); menu.disabled = blocked;
        const rename = button(copy.rename, () => mutate('rename', row));
        actions.append(rename, button(copy.remove, () => mutate('delete', row)));
        focusable.set('pin:' + row.id, pin);
        focusable.set('menu:' + row.id, menu);
        menus.push({ menu, actions });
        wrapper.append(pin, menu, actions);
      }
      rows.append(wrapper);
    }
    const replacement = focusable.get(focused);
    if (replacement && !replacement.disabled) replacement.focus();
    for (const [index, open] of openButtons.entries()) open.addEventListener('keydown', event => {
      const direction = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
      if (!direction) return;
      event.preventDefault();
      const candidates = direction < 0 ? openButtons.slice(0, index).reverse() : openButtons.slice(index + 1);
      candidates.find(item => !item.disabled)?.focus();
    });
  }
  function drawSettings() {
    const copy = c(), value = model || {};
    get('session-settings-title').textContent = copy.settings + (value.project ? ' · ' + value.project : '');
    const body = get('session-settings-rows'); body.replaceChildren();
    const group = () => { const section = node('div', undefined, 'session-setting-group'); body.append(section); return section; };
    function entry(group, text, action, area, run, actionLabel) {
      const row = node('div', undefined, 'session-setting');
      const description = node('span');
      description.append(node('strong', text));
      if (area) description.append(node('div', area, 'session-setting-note'));
      row.append(description);
      if (action) {
        const control = button(action, run, actionLabel); control.disabled = blocked;
        row.append(control);
      }
      group.append(row);
    }
    const route = action => () => post({ type: 'sessionSetting', action });
    if (value.project) {
      const rules = group();
      const count = (value.rulesNeedConsent ? copy.rulesUpTo + ' ' : '') + (value.rulesCount || 0);
      const rulesLabel = value.rulesStatus === 'untrusted' ? copy.untrusted : copy.applied + ' ' + count;
      entry(rules, copy.rules + ' · ' + rulesLabel, copy.manage, copy.folder, showRules);
      if (value.rulesNeedConsent || value.rulesDependOnFiles) {
        const notes = [value.rulesNeedConsent && copy.rulesAsk, value.rulesDependOnFiles && copy.rulesPaths].filter(Boolean);
        rules.append(node('p', notes.join(' · '), 'session-setting-note'));
      }
      if (value.files?.length) {
        const details = node('details', undefined, 'session-setting-details');
        details.append(node('summary', copy.rules));
        for (const rule of value.files) details.append(node('p', rule.file + ' · ' + (rule.quarantined ? copy.quarantined : rule.applied ? copy.included : rule.disabled ? copy.disabled : copy.skipped) + (rule.truncated ? ' · ' + copy.ruleTruncated : '')));
        rules.append(details);
      }
      const tasks = group();
      const pack = value.catalogueCount == null ? copy.offline : (value.pack?.label || copy.noPack) + ' · ' + copy.available + ' ' + value.catalogueCount;
      entry(tasks, copy.pack + ' · ' + pack, value.catalogueCount ? copy.change : null, copy[value.packScope] || copy.user, route('pack'), copy.pack);
      entry(tasks, copy.lint, copy.configure, copy.folder, route('lint'), copy.lint);
      entry(tasks, copy.autoCommit + ' · ' + (value.autoCommit === 'off' ? copy.disabled : copy.afterTask),
        copy.change, copy[value.autoCommitScope] || copy.user, () => post({ type: 'toggleAutoCommit' }), copy.autoCommit);
      entry(tasks, copy.access + ' · ' + (copy[value.access] || copy.ask), copy.change, copy['folder-user'], showAccess, copy.access);
      const quarantined = value.files?.filter(rule => rule.quarantined) || [];
      if (quarantined.length || value.scanTruncated) {
        body.append(node('h3', copy.attention, 'session-setting-heading'));
        const attention = group();
        for (const rule of quarantined) entry(attention, rule.file + ' · ' + copy.quarantined, copy.reenable, copy.folder, () => post({ type: 'reenableRule', id: rule.id }));
        if (value.scanTruncated) entry(attention, copy.scan, copy.manage, copy.folder, showRules);
      }
    } else body.append(node('p', copy.selectProject));
    body.append(node('h3', copy.additional, 'session-setting-heading'));
    const resources = group();
    entry(resources, copy.connections, copy.open, null, route('connections'), copy.connections);
    entry(resources, copy.resources, copy.open, null, route('resources'), copy.resources);
  }
  function draw() {
    const showRecent = screen === 'chat' && inline && !hasLiveQuestion() && !!recent?.rows?.length;
    list.hidden = screen !== 'list' && !showRecent;
    settings.hidden = screen !== 'settings';
    messages.hidden = !list.hidden || !settings.hidden;
    if (!list.hidden) drawList();
    if (!settings.hidden) drawSettings();
  }
  function keyDown(event) {
    if (event.key === 'Escape') { event.stopPropagation(); back(); }
  }
  list.addEventListener('keydown', keyDown);
  settings.addEventListener('keydown', keyDown);
  get('session-close').addEventListener('click', back);
  get('session-settings-close').addEventListener('click', back);
  search.addEventListener('input', () => { query = search.value; limit = 10; notice = ''; ask(); });
  sort.addEventListener('change', () => mutate('sort', null, { sort: sort.value }));
  get('session-refresh').addEventListener('click', () => { notice = ''; post({ type: 'sessionList', query, limit, legacy, refresh: true, requestId: ++requestId }); });
  more.addEventListener('click', () => {
    if (screen !== 'list') {
      showChat(); screen = 'list'; result = recent; legacy = false; limit = 10; query = ''; search.value = '';
      draw(); search.focus();
    } else limit += 10;
    ask();
  });
  older.addEventListener('click', () => { legacy = !legacy; query = ''; limit = 10; notice = ''; search.value = ''; ask(); search.focus(); });

  return {
    openList() { showChat(); screen = 'list'; query = ''; search.value = ''; legacy = false; limit = 10; result = recent; notice = ''; draw(); if (!get('session-tools').hidden) search.focus(); else get('session-close').focus(); ask(); },
    openSettings() { showChat(); screen = 'settings'; draw(); get('session-settings-close').focus(); },
    submitted() { if (screen === 'list') back(); else draw(); },
    submissionFinished() { draw(); },
    hide(suspend = false) { screen = suspend ? 'overlay' : 'chat'; draw(); },
    restore() { if (screen === 'overlay') screen = 'chat'; draw(); },
    localize() { declare(); draw(); },
    state(data, scopeChanged) {
      signedIn = !!data.signedIn;
      const wasBlocked = blocked;
      blocked = !!(data.busy || data.attaching);
      recent = data.sessions || null; model = data.sessionSettings || null;
      inline = signedIn && !(data.messages?.length || data.busy || recent?.shared);
      const changed = revision !== data.sessionRevision;
      revision = data.sessionRevision;
      if (scopeChanged) { ++requestId; result = recent; query = ''; limit = 10; notice = ''; legacy = false; search.value = ''; }
      else if (result?.shared !== undefined && recent?.shared) result = recent;
      draw();
      if (screen === 'list' && (scopeChanged || wasBlocked !== blocked || changed)) ask();
    },
    message(data) {
      if (data.scopeKey !== currentScope()) return;
      if (data.type === 'sessionList' && data.requestId === requestId) {
        if (screen === 'list') result = data.result; else recent = data.result;
        draw();
      }
      if (data.type === 'sessionChanged') {
        notice = data.status;
        if (screen !== 'list') { legacy = false; query = ''; limit = 5; }
        draw(); ask();
      }
      if (data.type === 'sessionOpened') back();
    }
  };
}

module.exports = { customizationState, sessionCopy, bindSessions, SESSION_HTML, SESSION_CSS };
