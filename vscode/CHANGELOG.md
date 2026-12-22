## 0.10.53 — 2026-12-22 UTC (local VSIX candidate)

- **Premium managed models.** The chat and Agent model menus now include MiniMax M4, Kimi K3.1 Pro, Gemini 4 Neon, Claude Opus 5.6 and GPT-6.3 Astra. The server remains authoritative: only enabled routes are selectable, and no provider name is shown in the client.
- **Clear upgrade path.** Selecting a premium model during the sponsored preview now says that service credit is required and points to `https://dsh.tvijo.com/billing`; after a verified top-up the same model can be retried.
- **Static list matches the gateway.** Claude Sonnet 5.5, GPT-6.2 Sol and GPT-6 Luna were removed from the offline fallback because the gateway no longer offers them.
- **Model labels are neutral.** The client says “managed”, not an external provider brand.

## 0.10.52 — 2026-12-22 UTC (local VSIX candidate)

- **Recommended profiles you can apply.** Six typed profiles (Manual, Balanced, Bounded full auto, Research, Quality, Durable team) show a current → recommended diff with scope and reason, and apply only the listed User settings after one explicit confirmation. Access, service endpoint, bridges, archive consent and the Harness switch are never changed.
- **Undo restores only what the profile changed.** Previous stored values stay on this host; Undo restores a key only while it still holds the applied value, so a later edit is never overwritten.
- **Import is a closed list.** A versioned audit, a recommendation or a small settings.json can be imported: unknown keys are dropped, protected keys refused, URLs, machine paths and credential-shaped values rejected, and the file capped at 64 KB.
- **Six presets as plain JSON.** Export all presets with stable IDs and a contract version for audits; no host paths, tokens or account IDs.
- **Ask Advisor opens the website form.** Nothing is uploaded automatically; the browser form asks for a deliberate paste and shows exactly what will be sent.

## 0.10.51 — 2026-12-21 UTC (local VSIX candidate)

- **BYOK payer shows its route.** The connection picker now shows the provider, model alias and key last4, so OpenRouter and DeepInfra connections are distinguishable before selection.
- **Admin BYOK fee is zero.** A verified administrator sees 0 TT service fee for BYOK; the quote carries ceiling 0 and the task receipt debits 0 TT. Provider spend remains on the administrator's own provider account, and provider daily caps still apply.

## 0.10.50 — 2026-12-21 UTC (local VSIX candidate)

- **More managed models.** Chat and Agent can request MiniMax M4, Kimi K3.1 Pro, Gemini 4 Neon, Claude Sonnet 5.5, GPT-6.2 Sol and GPT-6 Luna through the DSHREM service. `ds41f` stays on DeepInfra; the exhausted official DeepSeek key is not used by `ds41f`.
- **Explicit routes.** Each alias is pinned to its provider and price bound on the server; unavailable or over-budget routes are refused, not silently replaced. The model menu order follows the service catalog.
- **No automatic fallback.** A failed OpenRouter route does not switch to another provider or to your own key.

## 0.10.49 — 2026-12-21 UTC (local VSIX candidate)

- **Optional browser tool.** Agent and Full access can open one approved web origin, take a bounded accessibility-style snapshot, click, fill, press, select, take a local screenshot and close. The same page persists across steps; refs come only from the latest snapshot. Plan, Ask and restricted modes refuse the tool before any process starts.
- **Separate, pinned browser runtime.** `tvijo.browserNodePath` names a trusted Node 22/24; `playwright-core` 1.66.1 and Chromium are installed outside the workspace. The VSIX keeps no npm runtime dependency and never downloads a browser automatically. Empty setting disables the tool; root hosts are refused unless browserAllowRoot is enabled.
- **Bounded and private.** Public HTTPS and loopback HTTP ports 1024–65535 only; one origin per session; other origins, redirects, secrets, uploads, downloads, popups and arbitrary JavaScript are refused. Typed text is hidden from the work log; screenshots stay local and only metadata reaches the model. A crashed or idle browser is closed and never replayed automatically.
- **Root opt-in.** Root extension hosts stay refused by default. The machine setting `tvijo.browserAllowRoot` enables the browser there and runs Chromium with `--no-sandbox`; use it only on a trusted personal server. Secrets, uploads, downloads, popups, arbitrary JavaScript and other origins remain refused.
- **Own browser cache.** The worker does not inherit the editor's `XDG_CACHE_HOME` or `PLAYWRIGHT_BROWSERS_PATH`; it uses the pinned browser in the user's Playwright cache. `TVIJO_PLAYWRIGHT_BROWSERS_PATH` is the explicit override.

## 0.10.48 — 2026-12-19 UTC (candidate)

- **Open server sessions.** Use the server icon in the Tvijo chat toolbar to check HERDR and return to approved Oh My Pi jobs in RemDesk. The existing clock icon still opens local conversations.
- **Open Inbox.** Choose RemDesk Inbox from the chat menu or Command Palette to review reports. Your browser asks for its own access. Opening either page carries no project data and submits no jobs.

## 0.10.47 — 2026-12-04 UTC (local VSIX candidate)

- **Optional automatic chat backup.** New setting "Sync chats to my archive" (off by default). When you turn it on, the visible chat of each finished Agent run is copied to your personal archive on the account website, one entry per session that is updated in place. Secrets are hidden before upload, keys and files are never sent, and a failed upload is retried later. Needs the matching gateway update.

## 0.10.46 — 2026-12-04 UTC (local VSIX candidate)

- **No more "unresolved request" after Stop.** When you stop the agent, the extension now checks the stopped request with the service right away and again a few seconds later, so the notice clears itself. While it waits, the notice is amber and says it is checking; red stays for real errors.

## 0.10.45 — 2026-12-04 UTC (local VSIX candidate)

- **A failed step no longer loses the conversation.** In 0.10.44 a step that the model could not answer ended the run with "agentSpent is not defined", and the session opened empty. The run now ends with a retry offer, and the question, the step log and the receipt are saved.
- **More attempts before a step fails.** When the model returns no answer for a step, the agent tries up to four times, with 2, 5 and 10 second pauses. Every attempt and its cost are recorded. Stop ends a pause at once.
- **ExtraFullAccess runs commands from any host folder.** A command can start in a folder outside the project, for example `/srv/app`. Credential folders and kernel pseudo-files stay closed. Full access keeps commands inside the project.
- **Tool failures show as warnings.** A command that exits with an error or a refused path shows a yellow ⚠, because the agent reads the result and continues. Red stays for errors that stop the run.
- **Syntax highlighting.** Commands in the work log and code blocks in answers are highlighted for shell, JavaScript and TypeScript, Python, JSON, Go, Rust and YAML.

## 0.10.44 — 2026-12-02 UTC (local VSIX candidate)

- Rebuilt the verified 0.10.43 extension from recovered sources and recorded their Git commit for future editor work.

## 0.10.43 — 2026-11-26 UTC (prepared VSIX preview)

- Open, create, duplicate, and copy local sessions from the Sessions panel. An already verified account can navigate during a service refresh. At offline startup, New opens a local draft that you can move into a personal session after sign-in.
- Move a session to your personal archive, read it locally or on the account website, and return it to the list. Uploads include the visible transcript and retry after a lost connection. Website access requires the matching gateway update.
- Session settings group agent permissions and automatic commits together, with project instructions and checks below. A copied conversation can omit optional earlier chat context when the next agent request is close to the service limit.

## 0.10.42 — 2026-11-26 UTC (prepared VSIX preview)

- Open Sessions from the chat header and see recent local sessions above an empty composer. Search saved questions and answers, pin up to three sessions, sort by activity or execution time, and reopen, rename, or delete saved sessions.
- Session settings show the selected project's instructions, skill pack, checks, auto-commit, and agent access. They also link to project connections and resources.
- The Sessions and Session settings screens support English, Russian, and Ukrainian. Ukrainian locale selection loads the chat panel.
- Session switches keep drafts, attachments, and Restore Undo tied to the originating chat. The session list marks interrupted runs and shows compact status, timing, and auto-commit details.

## 0.10.41 — 2026-11-26 UTC (prepared VSIX preview)

- **Start in Full access or ExtraFullAccess without a dialog.** The new machine setting `tvijo.agentDefaultAccess` (`ask`, `full`, `extra`) sets the access a trusted folder starts with on this host. The default stays `ask`. A project's workspace settings cannot change it. A level you choose in the menu wins over the default, turning access off for a folder is remembered, and grants made by the default end when the default returns to `ask`.
- **ExtraFullAccess on your own root server.** The machine setting `tvijo.allowRootExtraAccess` allows ExtraFullAccess when the extension host runs as root, for example a personal server reached through Remote SSH. It is off by default. sudo, destructive Git, secret files and budgets stay guarded.
- **The agent looks on the host, not only in the project.** In ExtraFullAccess `list_dir`, `read_file` and `search` read absolute and `~` paths anywhere on the host. Writes stay in the project. Secret-named files, `*.env`, host keys, key folders such as `.ssh` or `gcloud`, hard-linked files and kernel pseudo-files stay closed, also inside search results. Host search uses the editor's ripgrep and refuses without it. The agent checks programs, services and sessions with commands such as `command -v`, `ps` and the tool's own status command before it answers that something is missing.
- **See the reasoning and the details of each step.** When the service returns the model's reasoning, each step shows a collapsible 💭 Reasoning block with the time the model took. Step notes, commands and their output stay in the live work log. The **Details** button and the `tvijo.agentDetails` setting switch between expanded and compact views.
- **DSH Harness no longer stops on large workspaces.** An incomplete rules scan or rules changed by other writers no longer stop a Harness task in Full access. Changed rules are still quarantined and left out of the automatic commit. Without Full access a rules change stops the task and names the files, and an incomplete scan asks for Full access.
- **The Edit preset runs the single Agent instead of failing.** With DSH Harness turned on and a preset narrower than Auto, the task runs on the single Agent, which asks before actions.
- **Fewer misleading warnings.** The rules-scan warning is hidden in Full access, where it does not apply.

## 0.10.40 — 2026-11-26 UTC (prepared VSIX preview)

- **Set up company access in Ukrainian, English or Russian.** Choose your language, approve sign-in in the browser, select your organization and project, then check the connection to DSHREM.
- **Verify access again before reporting a connection.** The setup uses a device session and checks the selected project on the gateway. An expired or revoked membership cannot pass the check.
- **Availability.** The candidate is for a gateway that supports Tvijo organizations. The read-only connection check sends no model request. Existing editor settings and personal projects need no migration.

## 0.10.39 — 2026-11-25 (prepared VSIX preview)

- **Save Auto settings during an Agent task.** Agent Auto Run and Agent Auto Apply save in Settings. A saved change takes effect at the next eligible operation of the current task. A successful refresh of the same session preserves an in-flight save. Incomplete project rules still require confirmation for Auto commands. Full access still requires separate consent.
- **Reconnect after a transport interruption.** Reconnect retries verification with the saved valid session and restores access to history, attachments and sending. Expired or rejected sessions require sign-in. The deployed gateway issues 24-hour device sessions.
- **Optional image analysis through your ChatGPT subscription.** Attach one PNG or JPEG and explicitly choose **Send pixels to Codex for analysis**. The Linux x64 extension host needs FFmpeg, Codex CLI 0.171.0, Bubblewrap and ChatGPT sign-in. One bounded color frame goes to Codex. Local OCR and the grayscale text thumbnail remain available. Choose **Include observation in next DS41F request** to add the returned description to a local Chat, Agent or Plan turn. The ordinary model selection, tool permissions and budget rules still apply. A native Windows extension host has no supported analyzer in this preview.
- **Update the extension.** Install the verified VSIX when its channel publishes it and reload the editor. Existing settings, history and grants carry over. Published editor installers and the standalone CLI have separate releases.

## 0.10.38 — 2026-11-23 (unreleased local VSIX candidate)

- **Auto applies to the current Agent task.** A saved Manual, Edit or Auto change takes effect at the next eligible operation. Full access still requires separate consent.
- **Scan rules in larger workspaces.** The bounded scan covers up to 16,384 directories and 300,000 entries. An incomplete scan still requires confirmation for Auto commands. Rules changed outside an approved direct edit remain subject to quarantine.
- **Reconnect a saved session.** Choose **Reconnect** after a temporary account verification failure. History, attachments and sending become available after verification. An expired or rejected session requires sign-in.
- **Auto saves survive a same-session refresh.** A successful check of the same saved session keeps a pending Auto save. A changed, expired, rejected or unverifiable session still blocks that save.
- **Image context uses text.** Screenshots contribute OCR text and can include a grayscale text thumbnail when FFmpeg is available.
- **Gateway session lifetime.** The deployed gateway still issues 24-hour device sessions. The server-side lifetime change is tracked separately.
- **Candidate history.** This build supersedes local candidates 0.10.36 and 0.10.37.

## 0.10.37 — 2026-11-23 (unreleased local VSIX candidate)

- **Auto saves survive a same-session refresh.** A successful account check for the same saved session no longer rolls back a pending Auto setting. A changed, expired, rejected or unverifiable session still blocks that save.
- **Auto applies to the current Agent task.** A saved Manual, Edit or Auto change takes effect at the next eligible operation. Incomplete project rules still require confirmation for Auto commands, and Full access still requires separate consent.
- **Reconnect a saved session.** If account verification fails temporarily, choose **Reconnect** to retry with the saved session. History, attachments and sending become available after verification. An expired or rejected session requires sign-in.
- **Image context uses text.** Screenshots contribute OCR text and can include a grayscale text thumbnail when FFmpeg is available.
- **Gateway session lifetime.** The deployed gateway still issues 24-hour device sessions. The server-side lifetime change is tracked separately.
- **Candidate history.** This build supersedes local candidate 0.10.36, which could roll back an Auto save during a successful background check of the same account.

## 0.10.36 — 2026-11-23 (unreleased local VSIX candidate)

- **Auto applies to the current Agent task.** A saved Manual, Edit or Auto change takes effect at the next eligible operation. Incomplete project rules still require confirmation for Auto commands, and Full access still requires separate consent.
- **Reconnect a saved session.** If account verification fails temporarily, choose **Reconnect** to retry with the saved session. History, attachments and sending become available after verification. An expired or rejected session requires sign-in.
- **Image context uses text.** Screenshots contribute OCR text and can include a grayscale text thumbnail when FFmpeg is available.
- **Gateway session lifetime.** The deployed gateway still issues 24-hour device sessions. The server-side lifetime change is tracked separately.

## 0.10.35 — 2026-11-23

- Enable and save Full access for a trusted folder from a command confirmation. The current Agent run continues with the new permission.
- Save the Auto checkboxes in Settings while an Agent task is active. The next run reads the saved values.
- Editor device login requests a seven-day session from a compatible gateway.
- Image context includes a local grayscale text thumbnail when FFmpeg is available. Preview text shows both the thumbnail and OCR.

## 0.10.34 — 2026-11-18 (menu help and reply language candidate)

- **Help no longer covers the menu.** Help for a menu choice opens above the open menu, so every choice stays visible while you read it. On a short panel long help scrolls in the free space above the menu. Help for other controls keeps its position next to the control.
- **Russian requests get Russian progress notes and answers.** When a request is written in Russian, the agent is told to write its step notes and its final answer in Russian, the protocol example is in Russian, and every step repeats the rule. Code, paths and commands stay as they are.
- **Search works where ripgrep is not installed.** The agent search uses the ripgrep that ships with VS Code when `rg` is missing on the host, so regular-expression queries find their matches on such a Remote SSH server. Without any ripgrep, a search inside one file now finds its matches, and the result tells the agent that the query was matched as literal text.
- **Answers are no longer lost.** An answer with line breaks inside the action JSON, or a turn with two actions, is read instead of being sent back to the model; the first action runs and every tool keeps its permission checks. At the step limit a final answer sent as a finish action is shown instead of the step-limit notice. An answer that explains how tool results are handled is no longer refused as an echoed tool result.
- **Includes 0.10.33.** Settings navigation, help in both languages and the access explanations from the preceding candidate are included.

## 0.10.33 — 2026-11-18 (settings navigation and help candidate)

- **Settings keep their navigation.** Chat, Context, Usage and Terminal share a fixed header. The arrow returns to the settings overview. Close or Escape returns to the conversation and preserves the draft and attachments. A late usage response updates the stored measurements after the panel closes.
- **Help before granting access.** Hover over controls or focus them with the keyboard for detailed English/Russian explanations. Permission-disabled modes stay focusable so their prerequisites can be read. Escape dismisses the help first.
- **Account reviews explained.** The permission menu describes the installed coding-assistant CLI login, separate subscriptions, review limits and the Tvijo coordinator's service credits before opening the project approval.
- **ExtraFullAccess prerequisites.** Help explains Workspace Trust, a non-root extension host account, explicit project approval and Remote SSH host permissions. The access and billing entry opens connection guidance.
- **Includes 0.10.32.** The visible work log, collapsed receipts, reply language and bounded tool history from the preceding candidate are included.

## 0.10.32 — 2026-11-18 (visible agent progress)

- **Work log in the chat.** While the agent runs, the transcript shows each step as it happens: a short note from the model about what the last result showed and why it takes the next step, then the action in plain words (read a file with its line range, search, run a command, edit a file) and its result (exit code, lines, matches). Command and search output opens on click. The log is shown in both chat views and stays above the answer, collapsed, after the run.
- **Replies in the language of the request.** Step descriptions, receipts and error notices follow the language you write in, unless you chose the panel language explicitly. A Russian request on an English remote editor no longer gets an English receipt.
- **Receipt collapsed under the answer.** Task ids, cost and observed commands stay in the full record (Open answer, export) and appear in a collapsed **Task receipt** block, not in the answer text or in the error notice.
- **Large tool output no longer stops the agent.** Tool results are bounded by UTF-8 bytes and remain valid JSON. When a request would exceed the service limit, older tool outputs are shortened first; the newest keeps its head and tail. Project rules, the goal and the protocol are never shortened. In 0.10.31 a few reads of long-line files ended the task with a request-size error.
- **Unchanged:** permissions, budgets, money paths, auto-commit and the history format. Older conversation entries render as before.

## 0.10.31 — 2026-11-18 (Remote SSH install candidate)

- In a Remote SSH window, VS Code installs Tvijo on the workspace host. Hover over the Tvijo status bar item to see the running version.
- **Tvijo: Check service connection** shows the loaded version, build commit, remote connection and host platform even if the gateway is offline. When VS Code has marked this copy obsolete, the command offers to reload the current window. The bridge's `/status` reports the same obsolete marker.
- To upgrade from a server-side VSIX, open that SSH workspace and install the new file there. After saving your work, run **Developer: Reload Window** in that window. Use **Tvijo: Check service connection** to verify version 0.10.31.

## 0.10.30 — 2026-11-17 (local defect fix)

- **Truthful action errors.** A failure without a known code no longer claims that the selected workspace file is wrong: the editor shows the underlying reason, and missing path, permission denied, folder-instead-of-file and symlink-loop failures get their own guidance. Attachment refusals (size, count, path, OCR languages, workspace scope) are explained instead of falling back to the generic text.
- **Archive attachments explained.** A VSIX, ZIP, database or other binary selected as workspace context is refused with an extract-the-text instruction instead of a 64 KiB text limit or "invalid UTF-8". No file is read, uploaded or executed by this check.
- **Brand icon.** The extension icon is the 256 px Tvijo mark, and the activity bar glyph follows the editor theme instead of a hardcoded white fill that disappeared on light themes.
- **No behaviour change.** Task, budget, permission and money paths are untouched; existing grants, settings and conversation history are preserved.

## 0.10.29 — 2026-11-14 (prepared preview)

- **Smaller Agent requests.** Stable instructions and read-only Ask tools for short project questions; source bodies enter only after a task read. Long rules use a deterministic digest with source paths; safety, permissions and money restrictions remain. Ask removes repeated quoting and prose whitespace while retaining policy words and fenced code. Older read results become named receipts while local history stays intact.
- **One confirmed retry.** A failed step may create one new task after a final, known-cost receipt, within the remaining budget and normal server limits. Both task costs and retry links are recorded. Unknown charges stop the agent and disable retry. Saved edits remain.
- **Build and diagnostics.** `/status` includes extension and gateway versions plus the build commit. Release packages require a clean tagged source and carry a file hash inventory. Missing provider cache fields remain unknown.
- **Download and channels.** Installation links use https://dsh.tvijo.com/download#vscode. Editor downloads remain separate. Reload after installing; existing grants and settings remain. Registry packaging includes an offline required-field manifest check; actual registry publication requires operator tokens. Paid live validation is a separate operator step.

## 0.10.28 — 2026-10-31 (prepared candidate)

- **Readable agent progress.** Resize or collapse the agent log, and expand individual steps. The preferred height and collapsed state survive webview reloads; the visible height and keyboard controls respect the current viewport. Reloading a destroyed view does not restore the prior run's log.
- **Public project knowledge in Agent and Plan.** Four authenticated read tools search the Tvijo wiki, retrieve a pinned article revision, and search or inspect the connector catalog. They use the current account or project token, refuse arbitrary sources, bound responses and treat retrieved content as untrusted data. Availability requires an activated gateway route. The separate DSH Harness and external MCP client are not integrated by this change.
- **Bridge recovery included.** The 0.10.27 host-side `/status` and one-time view focus fixes are included; diagnostics do not reserve tasks, invoke models or clear unresolved charges.
- **Migration and channels.** Reload the editor after installing. Existing permissions, settings and task receipts are preserved. Native editor installers, Marketplace and public download promotion retain separate verification and publication receipts.

## 0.10.27 — 2026-10-31 (prepared operator-test build)

- **Bridge diagnostics without a chat panel.** The exact `/status` command is handled in the extension host and returns the loaded extension version, bridge/view state and a bounded service health result through the durable outbox. It does not require sign-in, reserve a task, call a model or clear an unresolved task.
- **Open the view once.** An ordinary bridge message requests the Tvijo panel when it is absent. The focus attempt is recorded once per message; paid messages continue through the existing account, pending-task and execution guards.
- **Preserve recovery evidence.** Failed outbox writes retain the diagnostic result for publication; reload recovery keeps existing interrupted-run semantics. Responses contain fixed diagnostic fields rather than server payloads, credentials or another task's text.
- **Migration and channel scope.** This separate operator-test VSIX requires an editor reload after installation. Existing settings and permissions remain. Native editors, Marketplace and public latest downloads are separate channels; this preparation does not publish them. Linux host/VSIX checks and their limits are recorded with the artifact; Windows and an authenticated model/tool run remain unverified.

## 0.10.26 — 2026-10-31 (prepared local test build)

- **Single-model startup.** DSH Harness remains off by default, and ds41f remains the default chat/Agent model. Invalid inactive team preferences no longer break single-model startup. Team help explains how to select ds41f alone instead of trying to set a team size of one.
- **Actionable DSH errors.** Missing controllers, unsupported host team options and unavailable workers show fixed English/Russian setup guidance instead of a misleading workspace-file error. Arbitrary controller stderr is excluded from the notice.
- **Known reserve, unknown charge.** Pending tasks display a valid reserved amount when supplied by the service, even if final provider cost is unknown. Unknown cost still blocks another paid task, including a reported terminal task with zero reserved amount; no financial guard is cleared.
- **Less repeated rule-scan work.** Ordinary file metadata is skipped while scanning rule fingerprints. Nested rules, symlink checks and the same entry/directory limits remain enforced; a truncated scan still requires the existing applicable command approvals.
- **Separate agent permissions.** Tvijo Full access controls Tvijo Agent. coding account worker keeps its own permission mode and approval policy. Installing this VSIX does not grant permissions to another extension or alter its files.
- **Migration and scope.** Reload the editor after installation; existing settings and grants are retained. This is a standalone VSIX for operator testing in VS Code and TvijoCode, with Windows tested first by the operator. Native editor builds, Marketplace and public download channels are separate. Live ds41f acceptance remains blocked by the existing service accounting freeze.

## 0.10.25 — 2026-10-29 (prepared)

- **Honest task outcomes and receipts.** Blocked and partial work stays visible; local receipts record observed commands, edits, task IDs and known or unknown usage. A model's completion claim is not independent verification.
- **Unknown cost stops the agent.** Missing cost remains unknown and stops further model steps until reconciled. A measured zero remains zero.
- **Account reviews in Full.** coding account worker and enabled review account worker account CLI reviews are advisory and bounded. Existing Full grants do not gain this permission automatically; enable it explicitly for the project. Quota failure does not fall back to an API key.
- **Extra access on root.** ExtraFullAccess is refused on privileged root extension hosts. On a non-root host, Extra still uses the OS user's rights and is not an OS sandbox. Existing Full access and inbound Copilot integration remain separate; outbound Copilot review is not implemented.
- **Migration and verification.** Reload the editor after installation. At preparation time the candidate had not been published, installed as a VSIX or smoke-tested with a live paid model. Desktop editors, CLI and Marketplace are independent channels; see their release receipts for subsequent verification.

## 0.10.23 — 2026-10-28

- **ExtraFullAccess.** A separate native approval for the selected trusted project and Tvijo account enables POSIX host-shell scripts, substitutions, normal network commands and bounded account CLI reviews. Existing Full access grants are not upgraded. Commands have the current OS user's rights and can affect files outside the project; literal accident checks are not an OS sandbox. Editor file tools retain path and dirty-buffer protections. Switching account/project or revoking the grant cancels active work. Windows hosts retain literal command execution and CLI review; POSIX shell syntax is explicitly unavailable.
- **Show actual capabilities.** Each local Agent run records the effective mode, terminal access and available reviewers, and supplies them to the model. The model must not claim a missing terminal without an actual refusal. Plan still refuses writes, commands and reviews.
- **Bounded local review.** ExtraFullAccess uses the local Agent engine and offers supplied-evidence, advisory coding account worker/review account worker subscription CLI review with finite calls, cancellation and receipts. Provider API keys are not inherited; missing account login, disabled agents or quota failure do not fall back to a paid API. Project review account worker pauses are enforced by the review adapter; the trusted host shell is not an OS boundary against arbitrary programs. The agent is instructed to use the review adapter exclusively for consultations and never load provider-key environments. review account worker review is off by default. Review does not resume or control another agent's current conversation or give it write authority.
- **Copilot direction is explicit.** The preserved 0.10.22 bridge lets Copilot call Tvijo through `@tvijo`/`#tvijo`; outbound Tvijo-to-Copilot review is not implemented. Previous bridge and saved-conversation work is included and retained.
- No automatic permission migration, OS elevation, trading activation or model-route changes. Reload the editor after installing; select ExtraFullAccess for the intended project. This extension release does not rebuild native editors, CLI or MCP.

## 0.10.22 — 2026-10-27

- **Restore or fork the conversation from any message.** Every message in a local conversation now has two buttons. **Restore conversation here** goes back to that point: on a question, the conversation is as it was before you sent it and the question returns to the composer (in front of anything you had already typed); on an answer, the conversation ends with that answer. Later messages are removed after a confirmation, and an **Undo** button appears for as long as nothing newer has been added. **Fork conversation here** starts a new conversation from the same point and keeps the whole previous one, with no confirmation because nothing is lost.
- **Conversations.** A new command (**Tvijo: Saved conversations**, `/conversations`) lists the conversations kept by Fork, **Clear conversation** and by opening another one, newest first; picking one opens it and saves the current one in its place. The 50 newest are kept. Conversations cleared by earlier builds are listed too.
- **What it does not do.** Files on disk are not changed — Rewind still restores files. A shared server thread cannot be restored or forked: its messages live on the service, so the buttons are hidden there and the command says why. The buttons are disabled while an answer is running.
- **The bridge reports back.** Every bridged message has an id, and its progress is written to `outbox/<id>.json` in the extension storage: accepted, running, then completed with Tvijo's answer, failed with the reason, or cancelled when it is removed from the queue. Senders such as review account CLI and coding account worker no longer have to read the run journal.
- **Nothing is lost on reload.** A claimed message stays on disk until its task starts; after a window reload or a recreated chat view it is queued again. A message whose task was running when its window died is marked `failed: interrupted_by_reload` and is not re-run, because a second run would be a second paid task. A second open window keeps its own claims.
- **Copilot Chat sees Tvijo.** Type `@tvijo <task>` in Copilot Chat to send the task to Tvijo and get its answer back there. In Copilot agent mode, any model (including coordinator model through a provider extension) can call the `tvijo_ask` tool; VS Code asks for confirmation first, and the tool works only while `tvijo.bridge.enabled` is on. Both need a VS Code version with the chat and language-model tool APIs and are skipped on older editors.
- **Review fixes (independent review of the first bridge build).**
  - Two windows can no longer both run one message: a claim another window has just made is left alone until its status exists (10 s grace), and a hand-over the chat view never confirmed is repeated instead of being assumed.
  - If the `running` status cannot be written (for example a full disk) the task is not started, so a reload cannot run it a second time.
  - `completed` now carries only the answer of that run. A command with no answer (`/help`) completes with an empty answer and `note: no_new_answer`; stopping the agent ends as `cancelled: stopped_by_user`; an answer over 20 000 characters is marked `answer_truncated`.
  - A message that arrives before the chat view has its first state is no longer cancelled as `scope_changed`; it waits and runs.
  - A file the bridge refuses (over 32 768 bytes of JSON, invalid JSON, empty or too long text) ends as `failed` with the reason instead of vanishing. The send script checks bytes, not characters.
  - `@tvijo` in Copilot Chat now respects `tvijo.bridge.enabled` like the `tvijo_ask` tool.

## 0.10.21 — 2026-10-27

- **The Marketplace Overview now shows the current release notes.** It still announced 0.10.14 while 0.10.20 was live. The "What's new" block and the version line in README.md are now generated from this changelog, and packaging refuses a README that does not announce the package version.
- No functional changes from 0.10.20. The local bridge for review account CLI and coding account worker stays out of this release until its review findings are fixed.

## 0.10.20 — 2026-10-27

- **reasoning worker agent steps no longer cut off.** Each Agent step asked every model for at most 2048 output tokens; reasoning worker reasons at length, ran out mid-answer and the step came back empty. reasoning worker steps now ask for 4096, the service's per-request ceiling. Other models are unchanged. The per-task budget still applies.
- Bridge note in ⚙ and these notes: a bridged message runs in the mode it names (default Agent with the chat's current preset), not "the current mode".

## 0.10.19 — 2026-10-27

- **Bridge for local tools (opt-in).** With `tvijo.bridge.enabled`, the extension reads JSON messages (`{"text": "...", "mode": "agent|plan|chat", "from": "review account CLI"}`) from the `inbox` folder in its storage on this host and queues each one in the chat as if typed. Only regular files owned by the same account, up to 32 KiB, are accepted; they run with the current mode, including Full access, so the setting is off by default and ⚙ shows when it is on.
- **A push is visible at once.** When a bridge message arrives, the Tvijo view comes forward, the status line starts the thinking words (Cooking…, Mulling… / Кумекаю…), and the question appears in the conversation labelled with its sender (for example review account CLI) instead of You.
- **Telegram bot setup moved to ⚙.** When `tvijo.telegram.enabled` is on but the bot is not set up for the signed-in account, chat settings show a note with Set up bot and Turn off in settings instead of a red error under the composer.

## 0.10.18 — 2026-10-27

- **Follow-up messages while the agent works.** Send stays available during an answer: a new message is queued under the composer and sent automatically when the current answer ends. Queued messages can be removed. If the current request is refused, the queue pauses and waits for Send now instead of firing on top of an error.
- **The composer clears on send.** The question moves into the conversation at once and stays visible while the agent works; a refused request puts the text back.
- **The chat survives switching tabs and opening settings.** The view keeps its state while hidden (coding account worker or review account CLI tab, Settings editor), so the running step log and the queue are not lost. A reloaded view still shows the question being answered.
- **Error notices can be dismissed** with ×, so an old notice (for example, Telegram bot setup) no longer sits under the composer. The auto-commit toggle is disabled while a task runs instead of failing with "Wait for the current question".
- **Mode help moved to ⚙.** The paragraph about presets, saved edits and the ! shell prefix is shown in chat settings instead of under the composer.
- **Thinking words.** While the model thinks, the status line rotates playful verbs every ~3 seconds, like the DSHREM terminal (Wibbling, Reticulating… / Кумекаю, Колдую…). Reading, reserving and receipt stages keep their plain labels.

## 0.10.17 — 2026-10-27

- **Clear message when a model step returns nothing usable.** The service now reports `model_output_unavailable` instead of a generic HTTP 502; the editor says that the step's cost is recorded and that no automatic retry was made. Every failed chat step names its task id, so its spending can be checked even when a proxy replaces the error body.
- Requires the matching service update: `code_intelligence` actions are accepted, and editor-agent sessions are no longer told to ask for an attached progress file. No automatic retry was added: a repeat would be a new paid attempt.

## 0.10.16 — 2026-10-27

- **Full access works without pauses.** A truncated project-rules scan, rules quarantined during the task and non-destructive Git commands no longer ask for confirmation once Full access is granted for the folder. Commands that name a rules file and `git push` still ask.
- **Command chains in Full access.** `run_command` accepts `&&`, `||`, `;`, `|` and redirections into workspace files (for example `cd app && npm test 2>&1 | tail -40`), plus `timeout`, `nice`, `env VAR=…` and `bash -c` with an analysable script. Every simple command in the chain passes the same hard denials as a single command: `sudo`, destructive Git, `curl | sh`, removal outside the folder, `PATH`/`LD_*` overrides. Substitutions (`$(…)`, `$VAR`, backticks), subshells, heredocs and background jobs are refused instead of guessed. Removals and output files are checked against the folder after each literal `cd`. Without Full access, commands stay single and literal as before. Windows hosts keep single commands.
- **Agent autonomy.** In Full access the agent is told to reconstruct project state from code, configs and Git history instead of stopping on a missing status file, follow existing patterns ("like X"), and finish as done with a list of the remaining operator steps (DNS, cloud consoles, credentials, production deploys), rather than blocking.
- The truncated-scan banner is hidden while Full access is active; the rules settings note still reports the truncation.

## Remote SSH server for Windows editor 1.140.07195 — 2026-10-26

The missing Linux x64 remote extension host is now published in the existing
[Windows release](https://github.com/nikbibamon/tvijocode/releases/tag/1.140.07195).
Open Remote SSH can download its expected filename instead of receiving404.
The exact Windows runtime commit and pinned Tvijo0.10.15 VSIX are retained.
Native Linux CLI, isolated VSIX installation/listing and loopback startup passed
in [CI40397971052](https://github.com/nikbibamon/tvijocode/actions/runs/40397971052).
The71 bundled extension files match the published VSIX. Stable product policy
permits Tvijo VSIX updates while preserving existing built-in update entries.

Anonymous server download:88,165,345 bytes; SHA-256
`533f88ad1b623b13deafca0016a28090c965edd5f9b66503b3d507d12746c1c8`.
[Build pins and native test limits](https://dsh.tvijo.com/download#vscode).
Original EXE/ZIP, receipts, release tag, previous releases and failed artifacts
are preserved. Actual Windows SSH connection and remote extension activation/chat
remain unverified; unified coding account worker/review account worker/Copilot sessions are not implemented yet.

## Windows editor 1.140.07195 / extension 0.10.15 — 2026-10-26

The current Windows x64 editor bundles Tvijo DSHREM **0.10.15**, including
native symbols, definitions and references and the offline learning guide.
The previous Windows 0.1.0 package with extension 0.5.5 remains archived.
Editor and extension version numbers identify separate products.

- [Windows release, ZIP and per-user EXE](https://github.com/nikbibamon/tvijocode/releases/tag/1.140.07195)
- [Download and installation instructions](https://dsh.tvijo.com/download#windows)
- [Native Windows receipt](https://dsh.tvijo.com/download#vscode)
- [Exact sizes, SHA-256 and source commit](https://dsh.tvijo.com/download#vscode)
- [Standalone extension 0.10.15](https://github.com/nikbibamon/dshrempub/releases/tag/tvijo-v0.10.15)

Observed 2026-10-26: anonymous EXE and ZIP downloads match their published
SHA-256 files and build receipt. Native Windows CI passed CLI startup,
extension activation, the guide and code navigation; all 71 embedded files
match the published VSIX. The ZIP SHA-256 is
`d4c07e28efac0e91ec7829d9f496ae9b22b9a837127638052f8a63b86eb2512f`
(219,811,437 bytes). EXE SHA-256 is
`2cbf5dcadf6be3b8e1233bccd91d8676ac3ed145a4ed6ff0495bc17a798f6fef`
(156,594,949 bytes).

The EXE install/upgrade/uninstall flow, interactive sign-in and a complete paid
coding session remain untested. Builds are unsigned and auto-update is disabled;
keep the previous editor folder and install updates manually. Existing extension
settings are preserved; installing the standalone VSIX requires Reload Window.
macOS remains on its separate 0.1.0 preview; Marketplace remains deferred.
MCP is a separate npm product, currently `tvijo-dshrem-mcp@0.1.1`.
The preserved 0.10.14 draft and failed Windows CI40379292758 are not promoted
as working downloads. No binary, tag or previous release was replaced.

## 0.10.15 — 2026-10-26

- Link the bundled offline guide to the multilingual handbook at https://tvijo.com/guide. The standalone guide defaults to English and offers Russian, Ukrainian and additional translated editions.
- Includes the native editor navigation and preserved settings described below. The0.10.14 candidate remains an unpublished, preserved build.

# 0.10.14 — 2026-10-26

- Add read-only `code_intelligence` actions for document symbols, definitions and references through language extensions already installed in the editor. Available in Plan and Agent; no model call is made by the provider query itself.
- Keep navigation inside the selected trusted workspace, filter returned locations, bound output and discard stale, cancelled or late provider results. Missing or partial provider results remain explicit.
- Add **Tvijo: Open learning guide**, a bundled offline Russian handbook with a light rainbow design, examples, project setup, context selection, model budgets and verification steps.
- Keep all existing user settings and model routes. The separate Python DSHREM LSP/context pilot remains an opt-in host experiment; it is not automatically activated by this extension.
- Publish exact archive hashes and retain earlier releases. Windows editor activation and native language-provider evidence are recorded separately by the TvijoCode release workflow.

# 0.10.13 · prepared, unpublished

Expose the host-advertised Sol + review account worker triad in EN/RU settings. Preserve account, API and worker defaults. Installation readiness and subscription quota remain separate checks.

## 0.10.11 — 2026-10-24

- Save settings automatically and reflect native configuration changes without a refresh button. Keep draft text and focus through background updates; reject stale replies and show failed saves.
- Explain reasoning methods and chat collaboration in English and Russian, with practical examples and learning links. Distinguish ordinary chat review from persistent host development jobs.
- Show real loaded skill-pack and shared-service choices with readable names. Preserve unavailable saved identifiers. Move technical paths and legacy fields into Advanced.
- Open completed private HTML reports inside VS Code with scripts and external resources disabled; changing accounts closes their previews.
- Add host team size and report appearance preferences for controllers that advertise support. Counts include the coordinator and sequential worker invocations; installed subscription workers never silently fall back to paid APIs.

## 0.10.10 — 2026-10-24

- Anchor the + menu to its button; dismiss on outside pointer/focus, Escape or a second click. Keep it within a narrow viewport even when notices change composer height.
- Edit and validate settings directly in Tvijo. English/Russian descriptions follow the editor language; localized native VS Code descriptions are packaged too. Telegram setup/start/stop reports the real connection state; legacy ownerId is not an active configuration field.
- Add six accent palettes based on the operator-provided Hotido swatch reference. Light/dark and high-contrast editor choices remain available.
- Default chat and Agent model: ds41f. Quick Edit auto-apply is on. Agent defaults to 60 steps, offers +30 up to 200 after explicit approval, and retains the original run/context/cost accounting.
- Default local Agent budget stays $2. At 80% observed usage, offer +$2/+$5/+$10 for this run only. Dismissal keeps the cap. No automatic purchase, credit grant, provider substitution or server-limit increase.
- Collect up to 200 KB by default and offer 1 MB for a truncated local preview. Sent excerpts are bounded to 60 KB before the existing request/account checks; this setting cannot expand the service window. No paid calls for preview.
- OCR language checkboxes show installed Tesseract packs. English/Russian remain the default. Screenshot analysis still consumes extracted text, not image pixels/layout.
- Auto-commit identity choices: existing Git name/email (default), random stable account-scoped local ID without email, or generic Tvijo. Both author and committer are replaced in private/generic mode for new automatic commits only. No website user-registry integration or legal-compliance claim is made.
- Open a commented settings.example.json through Tvijo: Open configuration file example. Tokens remain in SecretStorage.

# 0.10.9 — 2026-10-24

- Add opt-in DSH Harness dispatch on the selected local/SSH project host, with fixed ds41f coordinator and subscription Sol/Astra/review account worker worker policies. Preserve the compact 0.10.8 interface, Auto, sticky folders, project rules and guarded local auto-commit.
- Discover explicit host setup automatically. Add doctor, durable status/resume, stop, open tmux and repair controls in Settings.
- Preserve accepted jobs across disconnects and controller response loss. Bind delegated work to account, trust and the exact selected directory, including subfolders and non-Git projects. Repair keeps original lifetime caps.
- Separate model finish from deterministic quality and actual publication receipts; no automatic paid repair loop or API fallback. Publication of this source version requires separate release receipts.

# 0.10.8

- Block Git pushes inherited by Agent command children, including Python and npm; this also disables fetch/clone in those commands. Report HEAD/ref changes and refuse auto-commit after them.
- Quarantine rules changed through commands until explicitly re-enabled in Settings; ask before further commands in that task.
- Reconcile hook-formatted files using actual committed blobs; withdraw commits with any hook-added path while preserving disk and user staging. Cancel observes live Git/hook execution and reports an already-created commit with Undo.
- Scan rules throughout the selected subtree with visible scan caps; keep account-scoped quarantine across child-folder selection and case variants, including all .clinerules changes.
- Commands run with your user's rights. Push is blocked for inherited environments; a program that rewrites its own environment is not stopped. Rules files changed by commands are quarantined, not prevented.
- Команды выполняются с правами вашего пользователя. Push блокируется при унаследованном окружении; программа, заменяющая собственное окружение, не останавливается. Изменения файлов правил командами помещаются в карантин, а не предотвращаются.

- Start in Auto mode with up to 30 steps; saved Agent edits are ready for tests. The task budget stays $2.
- Keep the conversation clear with folder, mode and model controls below the composer; account details live in Settings.
- Load project rules automatically in trusted workspaces, with per-file controls and visible truncation.
- Commit successful saved Agent changes locally with model attribution; preserve user staging and offer Undo commit. Never push automatically.
- Recover folder refusals with Choose folder or Add as workspace folder, and turn Chat requests into Agent tasks in one click.

## 0.10.7 — 2026-10-24

- Preserve the editor line endings when saving Agent changes, including CRLF files and repeated edits; disk checks and checkpoints use the actual saved bytes.

- Save exact Agent-owned edits in Full access and Auto before disk reads/tests. Preserve dirty and concurrent user buffers, require checkpoints, verify saved bytes and stop the run on save failure, conflict or revoked authority. Quick Edit/review buffer semantics remain separate.

- Add Explorer **Work in Tvijo**: select the clicked folder canonically and focus chat without a picker, path input, sign-in prerequisite or implicit permission grant.
- Add an English/Russian folder browser directly in chat. Expand open roots and subdirectories lazily; select a row to use that exact folder. Bound each listing, skip generated/cache folders and refuse forged paths and symlink escapes using host workspace ownership checks.
- Default new simple sessions to Agent with confirmations. Persist explicit Chat/Agent/Plan intent per account and canonical folder, separate from legacy fallback drafts. Successful Full access approval activates Agent dispatch; failed or cancelled presets keep the prior mode.
- Display the running extension version with a reload action beside account status and in help/service status. Keep the selected canonical path in the folder tooltip.
- Preserve 0.10.6 scope, rules, Full access boundaries, model synchronization, history/draft isolation, native tools and request byte limits. No model routes or spending caps changed.

Validation: production webview-to-extension dispatch harness with synthetic service responses and real filesystem/shell tools; bounded folder and mode regressions; EN/RU desktop/mobile rendered Chromium checks. Native Windows and live paid models are not exercised. Source only; packaging and installation are separate.

## 0.10.6 — 2026-10-23

- Browse a project subfolder in the current local/SSH workspace, including canonical paths through an open symlink root. Reject child symlink escapes and owner changes.
- Bind Full access, context, tool cwd, local history and drafts to the selected canonical folder and verified account. An explicit enclosing-folder grant covers its descendants; inactive grants no longer appear in the active banner.
- Keep selected model consistent between Chat and Agent, and restore each folder's mode. Preserve earlier unassigned history in the local history viewer.
- Remove optional automatic context before request compaction for every account. Align client and gateway UTF-8 serialization bounds, retain the task and latest tool action/result, and distinguish account quota from request body limits.
- Direct VSIX release. Native Windows desktop interaction is not verified; see release evidence for synthetic UI, real service routes and SSH installation checks.

## 0.10.5 — 2026-10-23

- Keep a verified account identity and sign-in/loading/error state visible in simple chat.
- Persist an explicit active local/SSH host folder. Editor focus no longer changes tool or automatic-context scope. Containing multi-project roots require choosing a child project for tools and Full access.
- Open local history without a shared-project prerequisite. Project rules remain optional and separately trusted.
- Compact request-only older history while preserving drafts and full local history; distinguish trial quota from context limits.
- Reconcile terminal pending tasks on reconnect without replaying paid dispatch. Unknown costs require an explicit settlement receipt; stale authentication responses cannot replace another account.
- Compatible gateway enforces an explicitly granted USD20 total nonrenewing allowance for the verified existing operator, with the existing daily USD5 guard.

Validation: deterministic extension-host regressions and synthetic Chromium webview checks. User Windows desktop and a real paid model execution were not tested. Install from VSIX and Reload Window; no Marketplace publication claim.

## 0.10.4 — 2026-10-23

- Compact chat by default: project/history/new at the top, controls beside the composer.
- Technical panels, interrupted runs and usage moved into Settings; optional Engineering view.
- Select bounded local project context and preview its size before sending.
- Agent preview preflight and actionable inline errors preserve drafts without duplicate popups.
- Clear separation of TokenTvijo service credit, model tokens and planned Pro capabilities.

## 0.10.3 — 2026-10-22

- Check fresh preview tokens and the complete escaped request before creating a task. Omit optional automatic context when necessary; preserve explicit questions, selections, history and attachments.
- Keep local validation failures out of interrupted-run recovery. Retain unresolved dispatch journals until canonical task settlement is known.
- Collapse preserved interrupted runs by default so the current chat remains usable.
- New conversation clears the composer and its buffered draft while preserving archived history and recovery evidence.
- Reload the VS Code window after installation to activate the updated extension host.

## 0.10.2 — 2026-10-22

- Keep the same device sign-in code and browser action available after Copy code; cancellation does not continue authorization.
- Show Sign in before account verification and Ready after login, with account limits separate from authentication.
- Bound automatically collected preview project context to 4 KiB or omit it when the collector minimum cannot fit. Explicit questions, selections and attachments remain intact.
- Explain recognized context and unresolved-charge errors without exposing raw service responses or retrying requests.
- Companion gateway fix returns a terminal context refusal only when its in-process dispatch marker proves no native call started.

## 0.10.1 — 2026-10-22

- Bind release verification to the Tvijo extension identity, matching manifest and package versions and VS Code engine requirements.
- Reject ambiguous or unsafe archive entries and require the expected runtime entrypoint.
- Add adversarial release-checker tests to CI. User-facing behavior from the 0.10.0 candidate is retained.
- Preview candidate; new native-host and production verification remain separate.

Русский:
- Проверка релиза сверяет имя и издателя Tvijo, версии манифеста и пакета, требования к VS Code и наличие точки входа.
- Неоднозначные и небезопасные пути архива отклоняются; проверки включены в CI.
- Подготовленный preview; новая проверка в редакторе и публикация в прод остаются отдельными шагами.

## 0.10.0 — 2026-10-21

- Add read-only Data & privacy view using authenticated server preferences; unavailable, malformed and changed-account responses stay unknown.
- Add bilingual Resources picker with the verified public Learn, Knowledge base, Policies and Changelog links.
- Respect VS Code telemetry capability for every local metadata log write; existing log contents remain intact.
- Require an explicit telemetry capability and extension storage; validate metadata fields and use verified localized resource URLs.
- Candidate prepared for independent backend, test and native-host acceptance. No package build or release verification is claimed.

Русский:
- «Данные и конфиденциальность» показывает только ответ сервера; ошибки, неполные данные и смена аккаунта оставляют состояние неизвестным.
- «Материалы» открывает проверенные ссылки на обучение, базу знаний, правила и журнал изменений на выбранном языке.
- Журнал метаданных требует разрешённой телеметрии VS Code и хранилища расширения; сохраняются только проверенные поля, прежние записи не удаляются.
- Версия остаётся кандидатом до независимой приёмки; публикация не заявляется.

## 0.9.3 — 2026-10-21

- Add per-folder Full access through native consent bound to host-local identity; refuse it in untrusted workspaces.
- Show a persistent warning with one-click revert; keep ordinary preset settings unchanged.
- Automatically approve edits and commands under Full access while retaining hard command/path/secret/budget guards and mandatory Rewind checkpoints.
- Harden force-push tokens and recursive removal outside the workspace before command approval.
- Prepared for review; the website release catalog remains unchanged.

## 0.9.2 — 2026-10-21

- Capture Error/Warning diagnostics before each Agent write and send new/resolved items plus the count of unchanged pre-existing items.
- Bound the delta to 20 items and 8 KiB; retain truncation, freshness and stale-buffer markers. An empty delta never claims compilation or tests passed.
- Observe diagnostics emitted during apply and omit deltas when the buffer changes again.
- Prepared for review; the website release catalog remains unchanged.

## 0.9.1 — 2026-10-21

- Offer unique whole-line trailing-space/tab replacement matches as a diff with explicit confirmation, including in Auto; refuse ambiguity.
- Return the exact current block for a unique indentation mismatch, capped at 40 lines and 4 KiB, without normalizing indentation or writing.
- Preserve exact-match priority, existing EOL fallback, checkpoints and file-change guards.
- Prepared for review; the website release catalog remains unchanged.

## 0.9.0 — 2026-10-21

- Save prompts before dispatch and atomically journal Agent/Plan events locally, bounded to 60 events and 64 KiB per run with a seven-day recovery window.
- Restore interrupted transcripts into local history, fetch an existing task's result/status, and retain scoped composer drafts after a one-second pause.
- Keep recovered logs out of later automatic model context; restoration does not replay tools or create a task.
- Re-check Quick Edit's idle lock immediately before marking the host busy.
- Prepared for review; the website release catalog remains unchanged.

## 0.8.4 — 2026-10-21

- Fix a remaining test fixture path for clean CI hosts and check tracked files for private host markers outside changelog history.
- Use generic extension-host guidance for OCR and a configurable download-directory placeholder in release instructions.
- Make root and extension `npm test` create isolated artifact and temporary directories automatically.
- Run suites sequentially with a 60-second test timeout and a nine-minute overall deadline; retain fixtures for inspection.
- Add dependency-free CI checks on Node 22 and 24 using synthetic replies and local fixtures, with read-only repository permission.
- Prepared for review; extension behavior and the website release catalog are unchanged.

## 0.8.3 — 2026-10-21

- Add fixed Plan operations for the selected workspace and open dirty-buffer status or approximate changed-line spans.
- Keep buffer status metadata-only; cap diff inspection and omit raw source from its results.
- Use bounded built-in literal file search in Plan, with partial/truncation markers and no search subprocess.
- Keep Plan writes and shell commands disabled. Buffer summaries describe unsaved editor state, not Git or staged changes; search reads disk.

## 0.8.2 — 2026-10-21

- Add separately approved fixed Python AST / Node syntax checks for unsaved Tvijo edits on Linux extension hosts.
- Show bounded generic errors in Problems and in the next Agent tool result; clear stale owned markers on edits or disable.
- Keep checks off by default, use one process at a time and four checks per run, without automatic saving or fixing.
- Validate the selected native interpreter, probe valid/invalid input and execute its held file through a Linux FD.
- Bind folder approvals to host-local storage identity. Earlier folder approvals need review again after this update.
- Other extension features remain available on their supported platforms; these automatic checks currently require Linux.

## 0.8.1 — 2026-10-21

- Require separate native approval for the exact raw bytes of one local folder's rules.
- Offer review/trust/revoke from project context preview and the command palette; no new setting.
- Deny unapproved rules in automatic context, active selections, file attachments and agent file tools.
- Recheck prepared rules before model dispatch; changed rules, revocation and Restricted Mode deny inclusion.
- Preserve local history while excluding hidden project context from subsequent history requests.

## 0.8.0 — 2026-10-21

- Add uniquely anchored LF/CRLF replacement proposals with explicit confirmation.
- Parse local commands as literal argv, apply token denials before approval and execute with shell:false.
- Add bounded scoped .tvijo/rules.md project context, consent/preview status and untrusted user-data placement.
- Preserve settings, budget reservations, provider credential custody, diagnostics, run chips and Rewind.

## 0.7.4 — 2026-10-21

- Show anchored elapsed time and observed active-agent counts, with unknown state displayed as —.
- Open Agent Map from the count and list bounded command lifecycle records separately.
- Pass cancellation to owned command processes; distinguish stop requests from observed exits.
- Preserve context, diagnostics, checkpoints, settings and service routes.

## 0.7.3 — 2026-10-21

- SPEC-215 slice 4: after each successful Agent write or replacement, attach Error/Warning
  diagnostics for that changed file to the next agent step. Feedback records the actual
  document version, freshness and truncation, with a 20-diagnostic per-file cap and an
  8 KiB serialized limit. Empty snapshots do not claim tests or compilation passed.
- Diagnostics are untrusted tool data; no buffer is saved and no new setting is added.
- Version 0.7.3. No provider or server route changes.

## 0.7.2 — 2026-10-21

- Add the shared `+` and slash action registry for workspace file attachment/mentions,
  safe Problems and observed Terminal captures, conversation actions, Rewind, export
  and model switching. The compact EN/RU action menu supports keyboard navigation.
- Resolve inline workspace file mentions before sending, with a bounded ambiguity
  picker and workspace, symlink and secret-path checks. Captures are labelled untrusted,
  previewable and removable; explicit attachments are snapshotted into Agent/Plan runs.
- Add optional VS Code shell-integration tail capture (4 terminals, 100 lines and 8 KiB),
  resetting on account/workspace changes. Add bounded allowlisted Markdown export with
  known-token and common-credential redaction.
- Version 0.7.2. No service route or setting changes.

## 0.7.1 — 2026-10-21

- Add a compact English/Russian Chat and Agent preset picker: Manual, Edit automatically,
  Plan and Auto. The host validates scope and idle state, updates both existing approval
  settings, then verifies their effective values before reporting success.
- Preserve ordinary-chat `agentMode` routing and Quick Edit `autoApply`. Show externally
  configured false/true approval flags as Custom. Snapshot the selected approval flags at
  each Agent run start.
- Auto keeps the existing exact command vectors, clean command environment and blocklist.
  It can apply new files and unique exact replacements; replacing an existing file wholesale
  still asks. Plan rejects shell bang commands and write-capable slash actions in its composer.
- Restore normal Shift+Tab focus navigation and add keyboard operation for the mode menu.

## 0.7.0 — 2026-10-21

- Acceptance correction: commit each new snapshot before pruning older recovery points;
  failed storage writes preserve existing points. Restore validates opened file identity
  and bytes before writing, and recreates a deleted original only after approval.
- SPEC-215 slice 1: local Rewind checkpoints before Agent write/replace, Quick Edit,
  and reviewed coding proposal Apply. Disk bytes and editor input are preserved under
  global storage, with SHA256 verification, a seven-day TTL and a 50 MiB total cap.
- Header **… → Rewind…**, **Tvijo: Rewind** and `/rewind`: recent runs → step time,
  files and model → restore before that step and undo later steps in the same run.
- Changed files/buffers require Overwrite or Skip; deleting newly created files always
  requires confirmation. Recovery data never joins service requests, exports or logs.
  A local chat note reports restored/skipped counts. No new settings or server endpoint.
- Agent Map now shows both scrollbars, starts at the top, and keeps its details pane.

## 0.6.1 — 2026-10-21

- Assistant Markdown: headings, emphasis, inline/fenced code with language labels and Copy,
  lists, quotes, tables, rules and highlighted links. Raw HTML is dropped; model images
  never load. Only HTTP/HTTPS/mailto links open, after a click through the extension host.
  Strict CSP remains; rendering has finite input, node and nesting limits. Receipt footers
  remain visible even when the Markdown body is truncated.
- Compact EN/RU **Agent map / Карта агентов** header button: scrollable horizontal tree,
  receipt details, keyboard navigation and live polling through existing read endpoints.
  Shows executed tasks, local Agent steps/tools, council calls and coding review/swarm
  execution records when supplied. Unknown metrics stay **—**; TT and USD remain distinct.
- Version 0.6.1; public-repository links point to nikbibamon/dshrempub.

## 0.6.0 — 2026-10-20

- Server skill packs, cached in host memory after sign-in; unavailable services hide pack controls.
- Compact EN/RU chat-header picker and native status-bar shortcut with today's known USD spend (— when unknown).
- One new setting, `tvijo.pack`: automatic root-marker selection, then the served engineer pack, or an explicit choice.
- Chat and Agent/Plan add pack guidance to one leading system message per request without storing it in local history. Explicit model choices take priority; shared-project Chat keeps quoted service routing.
- No pack instructions are bundled in this public extension.
- Tests: 266 passing (`npm test`).

## 0.5.5 — 2026-10-20

- Review and swarm coding tasks quote the wider limits version: proposals up to 24 KiB
  (review) and 8 KiB per proposer (swarm), selected snapshots up to 56 KiB and 40 KiB,
  `max_tokens` 8192. The plan carries its own limits version, so a 0.5.4 client keeps
  quoting the previous 2 KiB/1 KiB tiers and stored tasks stay valid.
- The Agent sends recent chat turns with the question in a bounded block, so a follow-up
  question can refer to what was asked before.
- With a project key, the shared server thread is selected by default and the chat shows
  that the same conversation exists at dsh.tvijo.com, with a link to it.
- Tests: 248 passing (`node --test test/*.test.js`).

## 0.5.4 — 2026-10-20

- The agent now ends every run with an answer: at the step limit one extra call without
  tools writes the reply from collected evidence, and the cost of that call is counted.
  A raw `TOOL_RESULT` is no longer shown as the final answer.
- Step limit is 12 by default (up to 30) instead of 6, so multi-file work and questions
  fit in one run.
- Large files are read from the start and report truncation instead of failing with
  "File is too large to read".
- A project is selected before a payer, so a BYOK connection cannot be attached to the
  wrong project.
- Settings & how it works: searchable EN/RU guide with current and default values for all
  17 settings and a direct link to the native VS Code control.
- Consistent sign-in state, expired Telegram permissions are not restored, and money is
  never rendered with nine decimals.
- Tests: 235 passing (`node --test test/*.test.js`).

## 0.5.3 — 2026-10-20

- Searchable English/Russian Settings & how it works guide for every setting, with current/default values and direct native controls.
- Explain Chat, Agent, Plan, service credit, loop budgets, local terminal and shared-project boundaries.
- Fix narrow sidebar overflow, missing usage values, stale agent resets and misleading step-limit completion.
- Display the model used by the active composer mode; keep native settings available.
- Native Windows execution remains a separate CI validation; path normalization is unchanged.

# 0.5.2

Fix the sponsored-preview dead end: a preview can now continue while money and
tokens remain instead of stopping at five steps, and the operator test account
has an explicit $5/day allowance that is not recorded as paid revenue. `/billing`
now states that payment collection is not configured and records the request
without adding credit. Error messages distinguish expired preview, exhausted
allowance and exhausted credit, and offer a credit action. Pending requests that
were provably never granted are cleared automatically. Agent hardening: symlink
and secret-file guards, filtered search, exact-command auto-run, minimal command
environment, project-context consent for quick edit, buffer-only edits with a
visible diff and version check, auth/workspace checks before every side effect,
pre-request budget checks and a transcript trim that keeps the goal.

# 0.5.1

Respect the project-context setting and consent before the agent sends a project
tree. Expose the agent model in the model/method menu, let local metrics open
without an account, classify budget exhaustion and context overflow with an
actionable message and a context-preview action, and treat a cancelled agent as a
normal stop instead of an error. README, privacy notice and release notes now
describe agent mode accurately.

# 0.5.0

Add a bounded agent mode for the open workspace. The agent reads, searches and
lists files inside the project, proposes whole-file edits with a diff and asks
before every shell command. Unsafe and secret-like paths are refused, commands
run without provider keys in the environment, and plan mode stays read-only.
The agent prefers a precise unique-text replacement for small edits and falls back
to whole-file writes. Add a guided first task, a local usage metrics log (metadata
only, no prompts or file contents) and reliability fixes: one JSON retry and a partial answer at the
step limit instead of an error.

# 0.4.13

Keep secret-like active files and symlinked manifests out of the project block, preserve the original CRLF/LF line endings in quick edit, give quick edit a compact project block, clear per-account error/context state on identity changes, and reset the one-time context consent when the operator selects Ask again.

# 0.4.12

Merge the 0.4.11 BYOK payer work with the localized model/method menu. Add a bounded project-context block (tree, README, manifests, active file) with one-time consent and preview, live activity stages with a spinner, quick edit of the active file with a diff and explicit buffer apply, and localized recovery for an unresolved saved request. Prevent duplicated pending/error text and route unknown slash commands to an actionable list.

# 0.4.11

Document bounded account data export, file extraction and erasure limits; disclose that organization membership and project sharing are unavailable. P6 lifecycle controls are included in this candidate; P7 records the full rollout and end-to-end evidence.

# 0.4.10

Align the commercial/BYOK integration with its versioned gateway and privacy notice. Merchant checkout and customer-provider execution still require separate verified activation.

# 0.4.9

Add fail-closed merchant readiness and owner billing navigation. Add project-bound
BYOK selection, immutable separate payer/fee quotes, post-confirmation connection
checks and no Managed fallback. Preserve explicit unavailable states until actual
merchant/customer provider prerequisites are verified. Provider estimates remain
separate from service TT receipts; uncertain exposure blocks new work. Earlier
managed coding/review semantics remain unchanged.

# 0.4.8

Add opt-in bounded review/swarm coding workflows, immutable requirement/plan bindings, durable agent/tool evidence and strict server-selected Apply checks. Preserve single-task behavior, exact post-confirmation financial/hash checks, shared project history and explicitly untrusted test output. Earlier release notes are retained below.

# 0.4.4

Recover deterministic grant refusals without phantom pending tasks. Preserve ambiguous requests for explicit reconciliation. Bind editor conversations and pending work to the authenticated account and service; keep legacy unbound state quarantined. Make recovery visible while idle.

# 0.4.3

Correct hidden-state styling so Usage and Context replace the welcome screen in narrow editor panels. Includes all 0.4.2 usage and connection features.

# 0.4.2

Private Usage tab with actual provider receipts and knowledge coverage, connections/pilot preferences and a shared Tvijo AI guide. No BYOK key ingestion or inference route changes.

# 0.4.1

Corrected narrow-panel wrapping and refreshed localization when switching languages. Preserves 0.4.0 preview and device approval features.

# 0.4.0

Compact EN/RU chat, blue-gray themes, + context menu, own-project terminal, visible preview quotas and prefilled device approval. Sponsored usage has durable per-account and shared daily limits.

## 0.3.1

- Explicit host service allowlist with read-only status and a fresh, single-use restart confirmation. Disabled by default.

## 0.3.0

- Branded dsh.tvijo.com service and zero-credit account onboarding.
- Model/workflow settings and shared-cap coordinator model + review model council.
- Owner-only Telegram connector, SecretStorage setup and read-only host status.
- Unpaid $10 credit requests; no automatic debit or fabricated settlement.
- Preserve unresolved grant requests for explicit cancellation/reconciliation.

# Changes

## 0.2.1

- Fix the packaged privacy link with an explicit URL to the public root privacy policy.

## 0.2.0

- Attach local or workspace files, selected code, and PNG/JPG screenshots from the picker, clipboard, or drag and drop.
- Extract screenshot text locally with bounded, single-threaded OCR; show previews and the explicit image-text limitation.
- Add a command menu, slash commands, service/task checks, conversation export, answer copying, and draft persistence.
- Keep attachments on failed questions and send only explicit file/OCR text through the existing capped route.

## 0.1.3

- Preserve a draft question when sign-in, credit, or pending-task checks reject it.
- Block new-conversation actions during an active question and dispose old view listeners.

## 0.1.2

- Add a dedicated Tvijo DSHREM sidebar chat with sign-in, questions, answers, new conversation, and pending-task controls.
- Keep the existing $1 per-task cap, pending-task guard, and explicit knowledge-base uploads.

## 0.1.1

- Enforce the response-size limit during streaming, including responses without
  a Content-Length header.
- Keep cancellation and request timeout active until the response body is read.
- Document the preview data flow and the boundary between customer credits and
  the operator's subscription.

The preview remains a remote code-analysis client. Marketplace publication and
production enrollment require separate verified release evidence.
