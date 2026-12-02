'use strict';

function sessionCopy(locale) {
  const i = locale === 'ru' ? 1 : locale === 'uk' ? 2 : 0;
  const words = (en, ru, uk) => [en, ru, uk][i];
  return {
    sessions: words('Sessions', 'Сессии', 'Сесії'),
    newChat: words('New session', 'Новая сессия', 'Нова сесія'),
    resumeDraft: words('Reopen local draft', 'Открыть черновик', 'Відкрити чернетку'),
    draftHeading: words('New local draft', 'Новый локальный черновик', 'Нова локальна чернетка'),
    draftHint: words('Write your question here. Once connected, move it into a new personal session.', 'Напишите вопрос здесь. Когда появится связь, перенесите его в новую личную сессию.', 'Напишіть запитання тут. Коли з’явиться зв’язок, перенесіть його до нової особистої сесії.'),
    keepDraft: words('Move to a new session', 'Перенести в новую сессию', 'Перенести до нової сесії'),
    reconnect: words('Connect account', 'Подключить аккаунт', 'Підключити обліковий запис'),
    archiveTab: words('Archive', 'Архив', 'Архів'),
    archiveAction: words('Archive to my account', 'В архив моего аккаунта', 'До архіву мого облікового запису'),
    backSessions: words('Back to sessions', 'Назад к сессиям', 'Назад до сесій'),
    continueHere: words('Continue here', 'Продолжить здесь', 'Продовжити тут'),
    missing: words('This session is no longer in the list.', 'Этой сессии больше нет в списке.', 'Цієї сесії більше немає у списку.'),
    backArchive: words('Back to archive', 'Назад в архив', 'Назад до архіву'),
    website: words('Archive on the website', 'Архив на сайте', 'Архів на сайті'),
    unarchive: words('Return to sessions', 'Вернуть в сессии', 'Повернути до сесій'),
    duplicate: words('Create a copy', 'Создать копию', 'Створити копію'),
    clipboard: words('Copy transcript', 'Скопировать переписку', 'Скопіювати листування'),
    copied: words('Transcript copied', 'Переписка скопирована', 'Листування скопійовано'),
    copyOf: name => words('Copy of ', 'Копия · ', 'Копія · ') + name,
    queued: words('Saved locally · waiting to sync', 'Сохранено здесь · ожидает отправки', 'Збережено тут · очікує надсилання'),
    archiveTooLarge: words('Saved locally · exceeds server size limit', 'Сохранено здесь · превышен размер для сайта', 'Збережено тут · перевищено розмір для сайту'),
    archiveQuota: words('Saved locally · account archive is full', 'Сохранено здесь · архив аккаунта заполнен', 'Збережено тут · архів облікового запису заповнений'),
    archiveRefused: words('Saved locally · upload refused', 'Сохранено здесь · сервер отклонил отправку', 'Збережено тут · сервер відхилив надсилання'),
    archiveFailed: words('Could not save the archive', 'Не удалось сохранить архив', 'Не вдалося зберегти архів'),
    synced: words('Saved to your account', 'Сохранено в аккаунте', 'Збережено в обліковому записі'),
    sync: words('Retry upload', 'Повторить отправку', 'Повторити надсилання'),
    archiveEmpty: words('No archived sessions in this folder.', 'В этой папке пока нет архивных сессий.', 'У цій папці ще немає архівних сесій.'),
    opening: words('Opening session…', 'Открываю сессию…', 'Відкриваю сесію…'),
    behavior: words('Agent and changes', 'Агент и изменения', 'Агент і зміни'),
    projectTools: words('Instructions and checks', 'Инструкции и проверки', 'Інструкції та перевірки'),
    fileList: words('Show instruction files', 'Показать файлы инструкций', 'Показати файли інструкцій'),
    newLocal: words('New local session', 'Новая локальная сессия', 'Нова локальна сесія'),
    newShared: words('New shared thread', 'Новая общая сессия', 'Нова спільна сесія'),
    checkPacks: words('Check available skill packs', 'Проверить доступные навыки', 'Перевірити доступні навички'),
    noCatalogue: words('No skill packs are available from this connection.', 'Для этого подключения каталог навыков недоступен.', 'Для цього з’єднання каталог навичок недоступний.'),
    checksOff: words('Off', 'Выключена', 'Вимкнено'),
    turnOff: words('Disable checks', 'Отключить проверки', 'Вимкнути перевірки'),
    off: words('Off', 'Выключен', 'Вимкнено'),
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
    noRulesApplied: words('None active', 'Нет активных правил', 'Немає активних правил'),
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
    lint: words('Automatic syntax checks', 'Проверка синтаксиса', 'Перевірка синтаксису'),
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

function customizationState({ project, lintProfiles = [], rules = [], rulesStatus, rulesNeedConsent, scanTruncated, catalogueCount, pack, packScope, autoCommit, autoCommitScope, access, preset }) {
  const files = rules.map(row => ({
    id: row.quarantineId || row.id, file: row.file, applied: row.includedBytes > 0 && !row.disabled && !row.quarantined,
    conditional: row.status === 'unmatched' && !row.disabled && !row.quarantined, disabled: row.disabled === true,
    truncated: row.truncated === true, quarantined: row.quarantined === true
  }));
  return {
    project, lintProfiles, files, rulesStatus, scanTruncated: scanTruncated === true,
    rulesCount: files.filter(row => row.applied).length,
    rulesNeedConsent: !!rulesNeedConsent, rulesDependOnFiles: files.some(row => row.conditional),
    catalogueCount: Number.isInteger(catalogueCount) ? catalogueCount : null, pack, packScope,
    autoCommit, autoCommitScope, access: access?.extra ? 'extra' : access?.enabled ? 'full' : preset || 'ask'
  };
}

const SESSION_HTML = `
<section id="sessions" class="session-screen" aria-labelledby="session-title" hidden>
  <div class="session-heading"><h2 id="session-title"></h2><button id="session-refresh" type="button" class="icon">↻</button><button id="session-close" type="button" class="icon">×</button></div>
  <div id="session-nav"><button type="button" id="session-new"></button><button type="button" id="session-resume-draft" hidden></button><button type="button" id="session-archive"></button><button type="button" id="session-web"></button></div>
  <div id="session-tools"><input id="session-search" type="search" maxlength="200"><select id="session-sort"><option id="session-by-date" value="date"></option><option id="session-by-duration" value="duration"></option></select></div>
  <p id="session-status" role="status"></p><div id="session-rows"></div>
  <div class="session-footer"><button id="session-more" type="button" hidden></button><button id="session-legacy" type="button" hidden></button></div>
</section>
<section id="session-draft" class="session-screen" hidden aria-labelledby="session-draft-title">
  <div class="session-heading"><h2 id="session-draft-title"></h2><button type="button" id="session-draft-close">×</button></div>
  <p id="session-draft-hint"></p><textarea id="session-draft-text" maxlength="20000"></textarea>
  <button id="session-draft-connect" type="button"></button><button id="session-draft-adopt" type="button"></button>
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
#session-nav{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px}#session-nav button{color:var(--accent)}
#session-tools{display:flex;flex-wrap:wrap;gap:6px}
#session-search,#session-sort{font:inherit;color:var(--text);background:var(--input);border:1px solid var(--border);padding:6px 8px;border-radius:6px}
#session-search{flex:1 1 135px;min-width:0}
#session-search:focus,#session-sort:focus{outline:1px solid var(--accent)}
#session-status{color:var(--muted);margin:8px 0;font-size:11px}
#session-status:empty{margin:0}
#session-rows,.session-setting-group{border:1px solid var(--border);border-radius:8px;background:var(--raised)}
#session-rows:empty{display:none}
.session-row{display:grid;grid-template-columns:1fr auto auto;column-gap:3px;align-items:start;padding:4px;min-width:0}
#session-draft-text{display:block;box-sizing:border-box;width:100%;min-height:9em;margin:10px 0;padding:8px;color:var(--text);background:var(--input);border:1px solid var(--border);border-radius:6px;font:inherit}.session-transcript{padding:8px}.session-transcript p{white-space:pre-wrap;overflow-wrap:anywhere}.session-row+.session-row,.session-setting+.session-setting{border-top:1px solid var(--border)}
.session-row > button{min-width:0}
.session-open{text-align:left;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}
.session-open[aria-current=true]{border-left:2px solid var(--accent)}
.session-open strong{line-height:1.35}
.session-meta,.session-snippet,.session-setting-note{font-size:11px;color:var(--muted)}
.session-dot{font-size:9px;margin-right:4px;color:var(--muted)}
.session-dot.completed{color:var(--good)}.session-dot.failed{color:var(--bad)}.session-dot.running{color:var(--accent)}
.session-mark{background:color-mix(in srgb,var(--accent) 27%,var(--raised));color:var(--text);border-radius:2px}
.session-pin{filter:grayscale(1);opacity:.65}.session-pin[aria-pressed=true]{filter:none;opacity:1}
.session-row-menu{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px;padding:4px}.session-screen [hidden]{display:none!important}
.session-row-menu button,.session-footer button{color:var(--accent)}
.session-footer{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.session-setting-group{margin-bottom:9px;padding:4px 7px}
.session-setting{display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:4px 1px}
.session-setting>button{border-color:var(--border);text-align:left}
.session-setting>span{overflow-wrap:anywhere;min-width:0}
.session-setting-details{margin:7px 0 4px;font-size:11px;color:var(--muted);overflow-wrap:anywhere}
.session-setting-details p{margin:4px 0}
.session-archive-action{grid-column:1/-1;justify-self:start;font-size:11px;color:var(--accent)}
.session-setting>button.setting-control{display:flex;width:100%;margin:0;align-items:center;justify-content:space-between;gap:8px;border:none;padding:6px;text-align:left}
.setting-value{color:var(--muted);font-size:11px;overflow-wrap:anywhere}.session-setting-group>summary{cursor:pointer;padding:7px 0}
.session-setting-heading{font-size:12px;margin:8px 0 4px}
`;

function bindSessions(document, { post, scratchDrafts = {}, persistScratch = () => {}, locale, currentScope, hasLiveQuestion, showChat, focusChat, showRules, showAccess }) {
  const get = id => document.getElementById(id);
  const list = get('sessions'), settings = get('session-settings'), messages = get('messages');
  const search = get('session-search'), sort = get('session-sort'), rows = get('session-rows'), status = get('session-status');
  const more = get('session-more'), older = get('session-legacy');
  let screen = 'chat', recent = null, result = null, model = null, signedIn = false, blocked = false, inline = false, revision;
  let query = '', limit = 10, legacy = false, archived = false, requestId = 0, notice = '', menus = [], focusable = new Map();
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
  function ask() { post({ type: 'sessionList', query, limit, legacy, archived, requestId: ++requestId }); }
  function mutate(action, row, options) {
    if (action === 'switch' || action === 'duplicate') { notice = c().opening; status.textContent = notice; }
    post({ type: 'sessionChange', action, id: row?.id, revision: (screen === 'list' ? result : recent)?.revision, legacy: screen === 'list' && legacy, ...options });
  }
  function back() {
    screen = 'chat'; notice = ''; legacy = false; archived = false; query = ''; limit = 5;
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
    get('session-nav').hidden = !explicit;
    get('session-new').textContent = shared ? (shared.canStartLocal ? copy.newLocal : copy.newShared) : copy.newChat; get('session-new').disabled = blocked;
    get('session-resume-draft').hidden = !get('session-draft-text').value;
    get('session-resume-draft').textContent = copy.resumeDraft;
    get('session-archive').hidden = !!shared || !signedIn;
    get('session-web').hidden = !signedIn;
    get('session-archive').textContent = archived ? copy.sessions : copy.archiveTab;
    get('session-web').textContent = copy.website;
    get('session-title').textContent = explicit ? (legacy ? copy.legacy : archived ? copy.archiveTab : copy.sessions) : copy.recent;
    get('session-tools').hidden = !explicit || !!shared || !signedIn;
    get('session-close').hidden = !explicit;
    get('session-refresh').hidden = !explicit || !!shared || !signedIn;
    more.hidden = !visible?.remaining || !!shared;
    if (!more.hidden) more.textContent = copy.more(visible.remaining);
    older.hidden = !explicit || archived || !visible?.hasLegacy;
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
      if (shared.url) {
        section.append(button(copy.web, () => post({ type: 'openSharedThread' })));
        section.append(button(copy.archiveAction, () => post({ type:'sessionSetting', action:shared.canStartLocal ? 'archiveThread' : 'webArchive' })));
      }
      rows.append(section); status.textContent = notice;
      return;
    }
    sort.value = visible?.sort || 'date';
    status.textContent = notice || (explicit ? !signedIn ? copy.signIn : visible?.total ? copy.results(visible.total) : query ? copy.noMatches : archived ? copy.archiveEmpty : copy.empty : '');
    const openButtons = [];
    for (const row of visible?.rows || []) {
      const wrapper = node('div', undefined, 'session-row');
      const open = button('', () => row.active ? back() : mutate(row.filedAt || blocked ? 'preview' : 'switch', row));
      open.className = 'session-open';
      open.disabled = false;
      if (row.active) open.setAttribute('aria-current', 'true');
      const heading = node('strong');
      mark(heading, row.title || copy.untitled, row.titleMatch);
      const metadata = node('span', undefined, 'session-meta');
      const outcome = ['running','completed','failed','partial','blocked','cancelled','interrupted'].includes(row.outcome) ? row.outcome : 'unknown';
      const dot = node('span', '●', 'session-dot ' + outcome);
      dot.setAttribute('aria-hidden', 'true');
      metadata.append(dot, node('span', copy[outcome]));
      const details = [row.title || copy.untitled, copy[outcome], row.filedAt ? copy.archived : row.active ? copy.active : copy.sessions, copy.saved(row.count)];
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
      if (row.filedAt) {
        const syncState = row.pendingUpload ? (copy[row.archiveIssue] || copy.queued) : copy.synced;
        metadata.append(node('span', ' · ' + syncState));
        details.push(syncState);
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
        pin.className = 'session-pin'; pin.hidden = !!row.filedAt;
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
        actions.append(rename, button(copy.duplicate, () => mutate('duplicate', row)),
          button(copy.clipboard, () => mutate('clipboard', row)));
        const archive = button(row.filedAt ? copy.unarchive : copy.archiveAction, () => mutate(row.filedAt ? 'unarchive' : 'archive', row));
        if (row.pendingUpload) actions.append(button(copy.sync, () => post({type:'sessionSetting', action:'retryArchive', id:row.archiveKey})));
        actions.append(button(copy.remove, () => mutate('delete', row)));
        focusable.set('pin:' + row.id, pin);
        focusable.set('menu:' + row.id, menu);
        menus.push({ menu, actions });
        wrapper.append(pin, menu, actions);
        wrapper.append(archive); archive.className = 'session-archive-action';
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
  let extrasOpen = false, canAdopt = false, draftKey = null;
  function saveScratch() {
    if (!draftKey) return;
    const text = get('session-draft-text').value;
    if (text) scratchDrafts[draftKey] = {text, at:Date.now()}; else delete scratchDrafts[draftKey];
    for (const [key] of Object.entries(scratchDrafts).sort((a,b)=>b[1].at-a[1].at).slice(8)) delete scratchDrafts[key];
    persistScratch();
  }
  function enterDraft() { showChat(); screen = 'localDraft'; draw(); get('session-draft-text').focus(); }
  function drawSettings() {
    const copy = c(), value = model || {};
    get('session-settings-title').textContent = copy.settings + (value.project ? ' · ' + value.project : '');
    const body = get('session-settings-rows'); body.replaceChildren();
    const headline = text => body.append(node('h3', text, 'session-setting-heading'));
    const group = () => { const section = node('div', undefined, 'session-setting-group'); body.append(section); return section; };
    function entry(group, text, action, area, run, actionLabel) {
      const row = node('div', undefined, 'session-setting');
      const description = node('span', text);
      if (action) {
        const control = button('', run, actionLabel || text);
        control.className = 'setting-control'; control.disabled = blocked;
        control.append(description, node('span', action + ' ›', 'setting-value'));
        if (area) control.title = area;
        row.append(control);
      } else row.append(description, node('span', area || '', 'setting-value'));
      group.append(row);
    }
    const route = action => () => post({ type: 'sessionSetting', action });
    if (value.project) {
      headline(copy.behavior);
      const behavior = group();
      entry(behavior, copy.access, copy[value.access] || copy.ask, null, showAccess);
      const scopeLabel = copy[value.autoCommitScope] || copy.user;
      entry(behavior, copy.autoCommit, (value.autoCommit === 'off' ? copy.off : copy.afterTask) + ' · ' + scopeLabel,
        null, () => post({ type: 'toggleAutoCommit' }));
      headline(copy.projectTools);
      const rules = group();
      const count = (value.rulesNeedConsent ? copy.rulesUpTo + ' ' : '') + (value.rulesCount || 0);
      const rulesLabel = value.rulesStatus === 'untrusted' ? copy.untrusted : value.rulesCount ? copy.applied + ' ' + count : copy.noRulesApplied;
      entry(rules, copy.rules, rulesLabel, copy.manage, showRules);
      if (value.rulesNeedConsent || value.rulesDependOnFiles) {
        const notes = [value.rulesNeedConsent && copy.rulesAsk, value.rulesDependOnFiles && copy.rulesPaths].filter(Boolean);
        rules.append(node('p', notes.join(' · '), 'session-setting-note'));
      }
      if (value.files?.length) {
        const details = node('details', undefined, 'session-setting-details');
        details.append(node('summary', copy.fileList));
        for (const rule of value.files) details.append(node('p', rule.file + ' · ' + (rule.quarantined ? copy.quarantined : rule.applied ? copy.included : rule.disabled ? copy.disabled : copy.skipped) + (rule.truncated ? ' · ' + copy.ruleTruncated : '')));
        rules.append(details);
      }
      const profiles = (value.lintProfiles || []).map(id => ({'python-ast':'Python', 'node-esm':'Node ESM', 'node-cjs':'Node CommonJS'})[id]).filter(Boolean);
      entry(rules, copy.lint, profiles.join(' · ') || copy.checksOff, copy.configure, route('lint'));
      if (profiles.length) entry(rules, copy.turnOff, copy.turnOff, null, route('lintOff'));
      if (value.catalogueCount > 0 || value.pack) entry(rules, copy.pack, value.pack?.label || copy.noPack, null, route('pack'));
      const quarantined = value.files?.filter(rule => rule.quarantined) || [];
      if (quarantined.length || value.scanTruncated) {
        body.append(node('h3', copy.attention, 'session-setting-heading'));
        const attention = group();
        for (const rule of quarantined) entry(attention, rule.file + ' · ' + copy.quarantined, copy.reenable, copy.folder, () => post({ type: 'reenableRule', id: rule.id }));
        if (value.scanTruncated) entry(attention, copy.scan, copy.manage, copy.folder, showRules);
      }
    } else body.append(node('p', copy.selectProject));
    const resources = node('details', undefined, 'session-setting-group');
    resources.open = extrasOpen;
    resources.append(node('summary', copy.additional));
    resources.addEventListener('toggle', () => { extrasOpen = resources.open; });
    body.append(resources);
    if (value.project && !value.catalogueCount && !value.pack) entry(resources, copy.checkPacks, copy.refresh, null, route('checkPacks'));
    entry(resources, copy.connections, copy.open, null, route('connections'), copy.connections);
    entry(resources, copy.resources, copy.open, null, route('resources'), copy.resources);
  }
  function draw() {
    const draft = screen === 'localDraft';
    get('session-draft').hidden = !draft;
    get('form').hidden = draft;
    if (draft) {
      list.hidden = settings.hidden = messages.hidden = true;
      const copy = c();
      get('session-draft-title').textContent = copy.draftHeading;
      get('session-draft-hint').textContent = copy.draftHint;
      label('session-draft-text', copy.draftHeading); label('session-draft-close', copy.back);
      get('session-draft-connect').textContent = copy.reconnect; get('session-draft-connect').hidden = canAdopt;
      get('session-draft-adopt').textContent = copy.keepDraft; get('session-draft-adopt').disabled = !canAdopt || blocked || !get('session-draft-text').value.trim();
      return;
    }
    if (screen === 'preview') return;
    const showRecent = screen === 'chat' && inline && !hasLiveQuestion() && !!recent?.rows?.length;
    list.hidden = screen !== 'list' && !showRecent;
    settings.hidden = screen !== 'settings';
    messages.hidden = !list.hidden || !settings.hidden;
    if (!list.hidden) drawList();
    if (!settings.hidden) drawSettings();
  }
  let previewContinue = null;
  function showArchived(data) {
    archived = data.archived;
    screen = 'preview'; list.hidden = false; settings.hidden = true; messages.hidden = true;
    get('session-title').textContent = data.body.title;
    for (const id of ['session-nav','session-tools','session-refresh','session-more','session-legacy']) get(id).hidden = true;
    rows.replaceChildren(); status.textContent = '';
    const goBack = button(archived ? c().backArchive : c().backSessions, returnToArchive);
    previewContinue = button(archived ? c().duplicate : c().continueHere, () => mutate(archived ? 'duplicate' : 'switch', {id:data.id}, {legacy:data.legacy}));
    previewContinue.disabled = blocked;
    rows.append(goBack, previewContinue);
    for (const message of data.body.messages) {
      const article = node('article', undefined, 'session-transcript');
      article.append(node('strong', message.role === 'user' ? (locale() === 'ru' ? 'Вы' : locale() === 'uk' ? 'Ви' : 'You') : 'Tvijo'), node('p', message.content));
      rows.append(article);
    }
    goBack.focus();
  }
  function returnToArchive() { previewContinue = null; screen = 'list'; draw(); ask(); search.focus(); }
  function keyDown(event) {
    if (event.key === 'Escape') { event.stopPropagation(); if (screen === 'preview') returnToArchive(); else back(); }
  }
  list.addEventListener('keydown', keyDown);
  settings.addEventListener('keydown', keyDown);
  get('session-draft-close').addEventListener('click', back);
  get('session-draft-text').addEventListener('input', () => { saveScratch(); draw(); });
  get('session-resume-draft').addEventListener('click', enterDraft);
  get('session-draft-connect').addEventListener('click', () => post({type:'account'}));
  get('session-draft-adopt').addEventListener('click', () => post({type:'sessionSetting',action:'adoptDraft',text:get('session-draft-text').value}));
  get('session-new').addEventListener('click', () => {
    if (result?.shared?.canStartLocal) post({type:'sessionSetting',action:'newLocal'});
    else post({type:'new'});
  });
  get('session-web').addEventListener('click', () => post({type:'sessionSetting',action:'webArchive'}));
  get('session-archive').addEventListener('click', () => {
    archived = !archived; legacy = false; limit = 10; query = ''; search.value = ''; notice = '';
    result = null; draw(); ask();
  });
  get('session-close').addEventListener('click', back);
  get('session-settings-close').addEventListener('click', back);
  search.addEventListener('input', () => { query = search.value; limit = 10; notice = ''; ask(); });
  sort.addEventListener('change', () => mutate('sort', null, { sort: sort.value }));
  get('session-refresh').addEventListener('click', () => { notice = ''; post({ type: 'sessionList', query, limit, legacy, archived, refresh: true, requestId: ++requestId }); });
  more.addEventListener('click', () => {
    if (screen !== 'list') {
      showChat(); screen = 'list'; result = recent; legacy = false; limit = 10; query = ''; search.value = '';
      draw(); search.focus();
    } else limit += 10;
    ask();
  });
  older.addEventListener('click', () => { legacy = !legacy; query = ''; limit = 10; notice = ''; search.value = ''; ask(); search.focus(); });

  return {
    openList() { showChat(); screen = 'list'; query = ''; search.value = ''; legacy = false; archived = false; limit = 10; result = recent; notice = ''; draw(); if (!get('session-tools').hidden) search.focus(); else get('session-close').focus(); ask(); },
    openLocalDraft: enterDraft,
    openSettings() { showChat(); screen = 'settings'; draw(); get('session-settings-close').focus(); },
    submitted() { if (screen === 'list') back(); else draw(); },
    submissionFinished() { draw(); },
    hide(suspend = false) { screen = suspend ? 'overlay' : 'chat'; draw(); },
    restore() { if (screen === 'overlay') screen = 'chat'; draw(); },
    localize() { declare(); draw(); },
    state(data, scopeChanged) {
      signedIn = !!data.signedIn; canAdopt = !!data.canAdoptLocalDraft;
      const key = data.localDraftKey || null;
      if (key !== draftKey) {
        const input = get('session-draft-text');
        const anonymous = !draftKey && screen === 'localDraft' ? input.value : '';
        draftKey = key;
        input.value = scratchDrafts[key]?.text || anonymous;
      }
      const wasBlocked = blocked;
      blocked = !!(data.busy || data.attaching);
      if (previewContinue) previewContinue.disabled = blocked;
      recent = data.sessions || null; model = data.sessionSettings || null;
      inline = signedIn && !(data.messages?.length || data.busy || recent?.shared);
      const changed = revision !== data.sessionRevision;
      revision = data.sessionRevision;
      if (scopeChanged && screen === 'preview') screen = 'chat';
      if (scopeChanged) { archived = false; extrasOpen = false; ++requestId; result = recent; query = ''; limit = 10; notice = ''; legacy = false; search.value = ''; }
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
      if (data.type === 'draftAdopted') { get('session-draft-text').value = ''; saveScratch(); back(); }
      if (data.type === 'sessionPreview') showArchived(data);
      if (data.type === 'sessionOpened') back();
    }
  };
}

module.exports = { customizationState, sessionCopy, bindSessions, SESSION_HTML, SESSION_CSS };
