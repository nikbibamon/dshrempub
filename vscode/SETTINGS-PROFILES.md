# TVIJO DSHREM: settings profiles, typed diff and safe JSON

Reference: extension 0.10.52 manifest (37 keys, contract version 1). The six
profiles, the preview/compare view, Apply, Undo, import and export described here
ship in this version. A previously installed VSIX does not have them until it is
updated. Nothing in this document grants access: applying a profile writes only
the listed User settings after one explicit confirmation.

## EN — choose a workflow, not a universal maximum

| Profile | Use | Local Agent limits (starting example) | Approval behavior |
|---|---|---|---|
| Manual | First use, unfamiliar repository | 30 steps / USD 1 | Review edits and commands |
| Balanced | Day-to-day work | 60 / USD 2 | Approved commands automatically, review edits |
| Bounded full auto | Repeated coding in a trusted repository | 100 / USD 2 | Approved commands and automatic edits; access confirmation stays |
| Research / audit | Investigations and architecture | 60 / USD 1 | Read-only Plan or Chat; evidence first, no writes, commands or commits, project context off |
| Quality | Complex refactors / review | 100 / USD 5 | Peer-review request; review changes, verify tests |
| Durable team | Long jobs on a project host | Harness's own original root limits | Check installed workers first, then enable Harness separately |

These are starting values, not measured quality, speed or cost guarantees. Model
routes must be available. Chat collaboration does not control the local Agent step
loop or start a persistent host team. A local Agent cap does not change a Harness
budget, account limits, prepaid shared-project quotes or subscription quotas.

### What a profile never changes

`apiBase` (endpoint), `agentDefaultAccess`, `allowRootExtraAccess`,
`browserAllowRoot` (rights), `bridge.enabled`, Telegram owner/enable/services
(connectors), `sessionArchive.autoSync` and `agentReview.claudeEnabled`
(consent), `orchestration.enabled` (Harness switch), controller/Python/state and
browser paths (host), `pack`, `service` (catalogs), `ocrLanguages` (host) and
`orchestration.profile` (fixed). Preview shows their current value for comparison
and marks them as protected. "Full auto" means bounded automation, not a
privilege bypass.

## RU — что выбрать для проекта

Используйте **Bounded full auto** для повторяемых задач в своём репозитории,
**Balanced** для обычной разработки, **Manual** для чужих проектов, **Research**
для исследований без записи, **Quality** для сложного рефакторинга и **Durable
team** для задач на хосте проекта. Для исследований выберите Chat или Plan;
профиль сам не меняет режим запуска.

Полный автомат — автоматические *уже разрешённые* команды, локальные правки и
Quick Edit, а не автоматическое получение Full/ExtraFullAccess. Agent по-прежнему
учитывает доверие папки, проверку правил, границы команды, лимит задачи и тесты.
Сохранённые разрешения папки могут отличаться от User/Remote settings.json; при
переносе в другой проект проверьте их заново. Автокоммит в Manual, Balanced,
Research, Quality и Durable team выключен; в Bounded full auto он локальный и
никогда не push.

### Как это работает в интерфейсе

1. Откройте Tvijo → Settings. В разделе «Рекомендуемые профили» выберите профиль
   и нажмите «Предпросмотр / сравнение».
2. Предпросмотр показывает для каждого ключа текущее и рекомендуемое значение,
   область (User/Remote/Workspace), причину и защищённые ключи. Пока предпросмотр
   не построен, кнопка применения выключена.
3. «Применить выбранные изменения» пишет только перечисленные ключи в User
   settings после одного подтверждения. Если рабочая область переопределяет
   ключ, запись не выполняется и это видно в статусе. Если значение изменилось
   после предпросмотра, применение отменяется целиком.
4. «Отменить последнее изменение» возвращает прежние сохранённые значения только
   для ключей, которые всё ещё равны применённым. Правки, сделанные после
   применения, не перезаписываются.
5. «Экспорт JSON» и «Копировать для обсуждения» дают аудит сохранённых
   эффективных значений на этом extension host, а не settings.json и не
   разрешение. `preferences` — переносимые значения из закрытого списка,
   `observedPermissionsAndBehavior` — наблюдаемое состояние (не переносите
   автоматически), `omitted` — исключённые ключи. Автоматической отправки нет.
6. «Экспорт всех пресетов» сохраняет шесть профилей одним JSON со стабильными ID
   и версией контракта — для аудита. Путей хоста, токенов и ID аккаунта там нет.
7. «Импорт JSON» принимает версионированный аудит, рекомендацию сайта или
   небольшой settings.json: неизвестные ключи отбрасываются, защищённые
   отклоняются, URL, машинные пути и строки, похожие на ключи, отклоняются,
   файл ограничен 64 КБ.
8. «Спросить советника» открывает форму на сайте аккаунта. Расширение ничего не
   отправляет само: форма просит осознанно вставить аудит и показывает, что
   именно уйдёт на сервер.

### Полный список 37 ключей (префикс tvijo.)

| Настройка | Рекомендация |
|---|---|
| model, agentModel | ds41f — начальный маршрут. Chat и local Agent выбираются отдельно; дорогой/сильный маршрут только после проверки доступности и задачи. |
| reasoningMethod | plan-check для изменений; evidence-first для диагностики; peer-review для ревью. |
| agentMode | single для предсказуемого чата; auto для выбора сервисом; council для ограниченного чата-review. |
| workspaceContext, workspaceContextMaxBytes | ask + 200000; on только для доверенного проекта; до 1 MB локального сбора не увеличивает окно модели. |
| autoApply, agentAutoApply, agentAutoRun | Full auto: true/true/true в рамках существующей политики; Manual: false/false/false. |
| agentMaxSteps, agentBudgetUsd | 60/2 стандарт; 100/2 стартовый full-auto; менять по результатам задач, а не рассчитывать на безлимит. |
| pack, service | pack auto по проекту; реальный ID только из сервера. service standard для общего проекта, если доступен. |
| orchestration.enabled, orchestration.profile | Off для одиночного ds41f; DSH Harness включать отдельно после проверки хоста. |
| orchestration.workerPolicy, orchestration.agentCount | sol + 3 роли для старта после проверки. sol-claude — 3; sol-astra-claude — минимум 4 и проверка Claude/квоты. Это последовательные роли, не число одновременных исполнителей. |
| orchestration.reportFormat | both, или light/dark/rainbow по вкусу. |
| orchestration.controllerPath, orchestration.pythonPath, orchestration.statePath | Автоопределение; не импортировать чужие абсолютные пути. |
| ocrLanguages | Установленные eng+rus; добавьте ukr, если установлена. OCR передаёт текст, не визуальную композицию. |
| colorTheme, agentDetails | amber/blue или другая палитра; compact для длинных задач, expanded при расследовании. |
| commitIdentity, autoCommit | git + off при первом запуске; afterTask только для осознанного локального checkpoint. |
| agentReview.claudeEnabled | false; включать после отдельного разрешения и проверки подписки. |
| agentDefaultAccess, allowRootExtraAccess | ask/false. extra не ограничивает host shell как OS sandbox; на root не включайте как универсальный пресет. |
| browserNodePath, browserAllowRoot | Пустой путь отключает инструмент; допустимый доверенный Node 22/24 + Playwright. На root оставьте false. |
| bridge.enabled | false; включать на специально настроенном хосте. |
| telegram.enabled, telegram.ownerId, telegram.allowedServices | Настраивать отдельно, не импортировать владельца, токен и службы из общих файлов. |
| sessionArchive.autoSync | false до осознанного согласия на архивирование чатов. |
| apiBase | Оставить проверенный адрес сервиса; не копировать чужой endpoint. |

### Website advisor

The account website (Settings → Settings advisor) reuses the same contract: the
same 37 typed keys and the same six profile IDs. The deterministic recommender
needs no model call: it validates the pasted audit, applies schema/range checks,
detects conflicts and returns a typed diff with reasons, warnings and required
confirmations. A conversational explanation is optional, uses the existing
account chat and quote only after an explicit action, and never becomes a command.
The advisor result is an untrusted proposal: import it into the VSIX, review the
diff and approve it there.

Existing public guidance: https://dsh.tvijo.com/knowledge/settings-explained?lang=ru
and https://dsh.tvijo.com/knowledge/agentroy-teams-and-costs?lang=ru.
