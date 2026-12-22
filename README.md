# Tvijo DSHREM

Build with a clear task, visible limits and evidence you can review. Tvijo connects a browser workspace, VS Code and terminal workflows; each tool keeps its own execution permissions and account requirements.

[Open DSHREM](https://dsh.tvijo.com/) · [Open Builder](https://builder.tvijo.com/) · [Extension & terminal](https://dsh.tvijo.com/download) · [Settings explained](https://dsh.tvijo.com/knowledge/settings-explained) · [Agent teams & costs](https://dsh.tvijo.com/knowledge/agentroy-teams-and-costs) · [Recovery](https://dsh.tvijo.com/knowledge/durable-work-and-recovery)

## Read the introductory guide in your language

[English](docs/translations/README.en.md) · [Русский](docs/translations/README.ru.md) · [العربية](docs/translations/README.ar.md) · [Հայերեն](docs/translations/README.hy.md) · [বাংলা](docs/translations/README.bn.md) · [中文](docs/translations/README.zh.md) · [Dansk](docs/translations/README.da.md) · [فارسی](docs/translations/README.fa.md) · [Suomi](docs/translations/README.fi.md) · [Français](docs/translations/README.fr.md) · [Deutsch](docs/translations/README.de.md) · [עברית](docs/translations/README.he.md) · [हिंदी](docs/translations/README.hi.md) · [Magyar](docs/translations/README.hu.md) · [Bahasa Indonesia](docs/translations/README.id.md) · [Italiano](docs/translations/README.it.md) · [日本語](docs/translations/README.ja.md) · [한국어](docs/translations/README.ko.md) · [Bahasa Malaysia](docs/translations/README.ms.md) · [മലയാളം](docs/translations/README.ml.md) · [Nederlands](docs/translations/README.nl.md) · [Polski](docs/translations/README.pl.md) · [ଓଡ଼ିଆ](docs/translations/README.or.md) · [Português](docs/translations/README.pt.md) · [ਪੰਜਾਬੀ](docs/translations/README.pa.md) · [Română](docs/translations/README.ro.md) · [Español](docs/translations/README.es.md) · [Svenska](docs/translations/README.sv.md) · [தமிழ்](docs/translations/README.ta.md) · [తెలుగు](docs/translations/README.te.md) · [ไทย](docs/translations/README.th.md) · [Türkçe](docs/translations/README.tr.md) · [Українська](docs/translations/README.uk.md) · [اردو](docs/translations/README.ur.md) · [Tiếng Việt](docs/translations/README.vi.md)

These complete introductory guides cover setup, settings, agent teams, recovery, costs and privacy. They were translated through the metered DSHREM ds41f route and checked for preserved commands, links and structure. English is the reference; the Russian guide also received an editorial readability pass. The technical CLI reference below is preserved in English. Translation does not establish provider availability or change the package license.

---

# dshrempub

`dshrempub` is a Node.js command-line client for remote DSHREM research and chat. It uses Node 22 or newer and the built-in `fetch`; it has no runtime dependencies.

The client sends prompts to `https://finedg.com/api/dshrem/v1`. Each prompt obtains a separately budgeted remote task using the server's `coding` alias and a maximum budget of USD 1. The service remains responsible for enforcing the account's actual limits. Conversations are saved locally with owner-only file permissions.

This is a remote research/chat client. It does not execute generated code, modify local files, or run autonomous local tools. Suggested tool calls in a response are displayed but never executed.

## Install and use

```sh
npm install -g .
dsh --help
dsh login
dsh status
dsh models
dsh tasks
dsh task TASK_ID
dsh stop TASK_ID
dsh chat
dsh run "Explain this error message: ..." --json
dsh sessions
dsh resume SESSION_ID
dsh reconcile SESSION_ID --cancel
dsh kb add docs/notes.md
dsh kb search "deployment settings"
dsh kb map
dsh logout
```

The command is also available as `dshrem`. Run `dsh doctor` for a read-only service health check. Use `dsh reconcile SESSION_ID` to inspect an uncertain task or grant; append `--cancel` to request cancellation. This recovers grants with their saved idempotency key and never resends inference. For command details and local session behavior, see [docs/HELP.md](docs/HELP.md).

To point at a development endpoint, set `DSHREM_API_BASE`. HTTPS is required. Plain HTTP is accepted only for an explicit loopback URL such as `http://localhost:8080/api/dshrem/v1`, which must also be enabled with `DSHREM_ALLOW_LOCALHOST=1` in the current shell.

## VS Code

The prepared 0.10.39 extension saves Auto settings during active Agent work and reconnects with a still-valid saved session after a transport interruption. On a supported Linux x64 extension host, users can explicitly analyze one image through their ChatGPT subscription and attach the description to a local DS41F Chat, Agent or Plan turn. [Extension requirements and release notes](vscode/README.md).

Extension 0.10.29 further reduces Ask system and read-tool text without removing policy words or fenced code, reduces repeated Agent context, provides read-only Ask for short project questions, and records one separately budgeted retry only after a confirmed final failure. Unknown charges stop work. [Download and installation](https://dsh.tvijo.com/download#vscode). Existing permissions remain; reload the editor after updating.

Preview data flow is documented in [vscode/PRIVACY.md](vscode/PRIVACY.md).
For graph orchestration, see the two-node [LangGraph/LangChain adapter](integrations/LANGGRAPH.md).

The `vscode/` folder holds the editor client: device sign-in, questions about a selection,
explicit knowledge-base upload and account credit, over the same service and the same rules
(no API keys in the editor, one capped task per question, no automatic paid retries).
See [vscode/README.md](vscode/README.md).

## Local data and security

Login data and transcripts are stored below `~/.config/dshrempub/`; credential and transcript files are written atomically with mode `0600`, and containing directories with mode `0700`. Credentials are bound to the service URL used at login. Do not share session files if they contain sensitive prompts. The client never prints access tokens or raw HTTP error bodies. It does not make automatic paid retries. Uncertain tasks remain saved and block further paid turns until the service reports a terminal state with no held budget.

Knowledge base upload is explicit: `dsh kb add FILE` accepts one UTF-8 regular file inside the current working directory, up to 512 KiB. It rejects symlinks, common credential file names, binary content, and likely inline credentials. It does not scan or upload files automatically.

## License

The package metadata is `UNLICENSED`. A public licensing decision is pending. No license grant is made here. A possible future 1–2 year/$1M threshold and all other licensing terms remain undecided.

## VS Code extension 0.6.1

Assistant replies now render safe Markdown with code-copy controls and highlighted
links. The EN/RU Agent map shows the current request and actual task/agent/workflow
execution receipts in a live, keyboard-accessible horizontal tree. Missing metrics stay
**—**. See [the extension README](vscode/README.md) for controls and data limits.

## VS Code 0.7.0: Rewind

Use **… → Rewind…**, **Tvijo: Rewind**, or `/rewind` to choose a run and restore
its files to before a selected step. Checkpoints cover Agent write/replace, Quick Edit
and reviewed proposal Apply; disk bytes are restored exactly and changed files prompt
for Overwrite or Skip. Newly created files always ask before deletion. Local recovery
data stays in extension global storage (seven days, 50 MiB) and is excluded from
requests, exports and logs. Agent Map scrolls on both axes while keeping file details.
See [Rewind behavior and limits](vscode/README.md#rewind-local-checkpoints).

## VS Code extension 0.7.4: observed run chips

The chat header shows elapsed time from the host run timestamps and an observed
running-agent count. The count opens Agent Map; local commands appear in a separate
background-work list with bounded lifecycle evidence and no command output.


TVIJO extension0.8.1 adds separate native approval and revocation for exact folder rules.
Global context consent does not approve `.tvijo/rules.md`; changed rules need another review.
Rewind, command policy, provider credential custody and service budget limits are preserved.

TVIJO extension0.8.2 optionally checks unsaved Python/Node buffers with explicitly approved
Linux-host interpreters. Generic errors appear in Problems and Agent feedback. This is bounded
syntax checking; project linter configurations/plugins are not loaded. Use `/syntax` to configure.


TVIJO extension 0.8.3 adds bounded Plan inspection of open dirty buffers and
approximate line spans. Plan search is literal and reads disk without starting a
search process. Plan shell and writes stay disabled; buffer summaries are not Git
status. Existing reservation, context consent and Rewind controls are preserved.


Release data for the extension is maintained in [releases/tvijo-extension.json](releases/tvijo-extension.json).
The current published version is 0.10.52 (2026-12-22); the catalog is a byte-identical copy of the live site catalog in `nikbibamon/aios` (see `docs/RELEASING.md`).
[Changelog](CHANGELOG.md) describes the accepted changes. Windows/macOS editor bundles have
their own versions and do not update when the standalone extension changes.


The VS Code extension's optional DSH Harness host integration is documented in
[vscode/README.md](vscode/README.md#optional-dsh-harness-orchestration). It is an
explicit host-local mode; the remote research CLI described above is unchanged.


## Self-hosted Telegram pilot

A [self-hosted read-only bot preview](bot/README_EN.md) is available for local status checks. You can also prepare your own BotFather bot for a private Tvijo pilot. Customer bot tokens are **not** accepted by this repository or by a public form. Read the [English setup guide](docs/BOTFATHER_CONNECT_EN.md) or [русскую инструкцию](docs/BOTFATHER_CONNECT_RU.md). The current operator bot is not a shared customer service.
