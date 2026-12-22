# TVIJO DSHREM: settings profiles and JSON review

Version reference: extension 0.10.51 manifest (37 keys). The export and preset picker below are proposed in the settings-profiles change; they are not available in a previously installed VSIX until a tested release is installed.

## EN — choose a workflow, not a universal maximum

| Profile | Use | Local Agent limits (starting example) | Approval behavior |
|---|---|---|---|
| Manual | First use, unfamiliar repository | 30 steps / USD 1 | Review edits and commands |
| Balanced | Day-to-day work | 60 / USD 2 | Approved commands automatically, review edits |
| Bounded full auto | Repeated coding in a trusted repository | 100 / USD 2 | Approved commands and automatic edits; keep access confirmation |
| Research / audit | Investigations and architecture | 60 / USD 2 | Select Chat or read-only Plan; evidence first, no automatic edits |
| Quality | Complex refactors / review | 100 / USD 5 | Peer-review request; review changes, verify tests |
| Durable team | Long jobs on a Remote SSH host | Harness's own original root limits | Prepare Sol policy, check installed workers and explicitly enable Harness |

These are starting values, not measured quality, speed or cost guarantees. Model routes must be available. Chat collaboration does not control the local Agent step loop or start a persistent host team. A local Agent cap does not change a Harness budget, account limits, prepaid shared-project quotes or subscription quotas.

## RU — что выбрать для проекта

Используйте **Bounded full auto** для повторяемых задач в своём репозитории, **Balanced** для обычной разработки, **Manual** для чужих проектов, **Research** для исследований, **Quality** для сложного рефакторинга и **Durable team** для многозадачного SSH-хоста. Для исследований вручную выберите Chat или Plan; пресет сам не меняет режим запуска.

Полный автомат — автоматические *уже разрешённые* команды, локальные правки и Quick Edit, а не автоматическое получение Full/ExtraFullAccess. Agent по-прежнему учитывает доверие папки, проверку правил, границы команды, ограничения бюджета и тесты. Остальное требует отдельного подтверждения. Сохранённые разрешения папки могут отличаться от значений User/Remote settings.json. При переносе в другой проект заново проверьте их. Автокоммит по умолчанию выключен в пресетах; его можно явно включить как локальную точку восстановления (не push).

### Как экспортировать, обсудить с сервером и применить

1. Откройте Tvijo → Settings. В версии с этой функцией нажмите «Экспорт JSON» или «Копировать для обсуждения». Это аудит сохранённых эффективных значений на текущем extension host, не настоящий settings.json и не разрешение. Сначала дождитесь окончания сохранения настроек.
2. Проверьте файл: `preferences` — переносимые значения из закрытого списка; `observedPermissionsAndBehavior` — наблюдаемое состояние, **не переносите его автоматически**; `omitted` — исключённые ключи (пути, endpoint, владелец Telegram, сервисы, произвольные ID, языки OCR и другие свободные строки). Нет автоматической отправки.
3. По желанию вставьте отчёт в чат TVIJO/Platform с задачей: «Мой проект: [стек, тип задач, ограничения, тесты, допустимые действия]. Проверь ограничения и предложи только изменения известных ключей manifest. Отдельно опиши, что требуют подтверждения и что не работает на моём хосте. Покажи причину, diff и способ отката. Не применяй и не отправляй данные автоматически».
4. «Рекомендуемые пресеты» открывает JSON на просмотр. Сравните с текущим User или Remote settings.json и перенесите только нужные ключи; не заменяйте весь файл. Для Remote SSH значения Machine относятся к удалённому extension host. Не добавляйте машинные настройки в общий Git-репозиторий.
5. Откат: перед применением сохраните локальную копию settings.json в закрытом месте. Верните только изменённые ключи; проверьте фактические разрешения папки в меню доступа, состояние бота, Harness и следующий запуск. Не переносите секреты через настройки.

### Полный список 37 ключей (префикс tvijo.)

| Настройка | Рекомендация |
|---|---|
| model, agentModel | ds41f — начальный маршрут. Chat и local Agent выбираются отдельно; дорогой/сильный маршрут только после проверки доступности/задачи. |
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

### Next step — personalization

The audit is a read-only data format. A later server-side advisor can validate it, combine it with a user-provided project brief and capability checks, and return a typed, explained diff. Import should validate schema versions, reject unknown keys and host/permission changes, show the diff, get explicit consent and support rollback. No settings or rights are silently applied by the current implementation. Presets are static starting points; no automatic upload or server endpoint is added.

Existing public guidance: https://dsh.tvijo.com/knowledge/settings-explained?lang=ru and https://dsh.tvijo.com/knowledge/agentroy-teams-and-costs?lang=ru.
