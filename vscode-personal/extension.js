'use strict';
const vscode = require('vscode');
const { providers, ask, validKey, validModel } = require('./provider');

function activate(context) {
  const ui = vscode.window;
  const choose = () => ui.showQuickPick(providers, {title:'Choose the provider that bills your account'});
  const slot = provider => 'tvijo.personal.' + provider;
  const register = (name, action) => context.subscriptions.push(
    vscode.commands.registerCommand('tvijoPersonal.' + name, async () => {
      if (!vscode.workspace.isTrusted) return;
      try { await action(); } catch { ui.showErrorMessage('Check the API key, model and provider balance.'); }
    })
  );
  async function connect(provider) {
    if (!provider) return;
    const model = await ui.showInputBox({title:provider + ' model ID',
      validateInput:value => validModel(value) ? undefined : 'Enter a model ID.'});
    if (!validModel(model)) return;
    const key = await ui.showInputBox({title:provider + ' API key · stored in VS Code SecretStorage',
      password:true, validateInput:value => validKey(value) ? undefined : 'Check the API key.'});
    if (!validKey(key)) return;
    await context.secrets.store(slot(provider), JSON.stringify({key,model}));
    ui.showInformationMessage(provider + ' saved. The key is checked on your next request.');
  }
  async function run(selection) {
    const editor = ui.activeTextEditor;
    const code = selection && editor && !editor.selection.isEmpty ? editor.document.getText(editor.selection) : '';
    if (selection && (!code || code.length > 15000)) return ui.showWarningMessage('Select 1–15000 characters.');
    const provider = await choose();
    if (!provider) return;
    const raw = await context.secrets.get(slot(provider));
    if (!raw) return connect(provider);
    const {key,model} = JSON.parse(raw);
    const prompt = await ui.showInputBox({title:provider + ' · ' + model, prompt:'Question or review instructions', value:selection ? 'Review this code for correctness.' : ''});
    if (!prompt?.trim()) return;
    const text = code ? prompt + '\n\nSelected code:\n' + code : prompt;
    if (text.length > 20000 || text.includes(key)) return ui.showWarningMessage('Remove the API key or shorten your request.');
    const consent = await ui.showWarningMessage('Send to ' + provider + ' · ' + model + ' on your account?', {
      modal:true, detail:'You pay the provider. Up to 1024 output tokens. Review for secrets before sending.\n\n' + text
    }, 'Send');
    if (consent !== 'Send' || !vscode.workspace.isTrusted || raw !== await context.secrets.get(slot(provider))) return;
    const answer = await ui.withProgress({location:vscode.ProgressLocation.Notification, title:'TVIJO · ' + provider, cancellable:true},
      async (_, cancellation) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 90000);
        const listener = cancellation.onCancellationRequested(() => ctrl.abort());
        try { return await ask({provider,key,model,text,signal:ctrl.signal}); }
        finally { clearTimeout(timer); listener.dispose(); }
      });
    const doc = await vscode.workspace.openTextDocument({content:answer,language:'plaintext'});
    await ui.showTextDocument(doc, vscode.ViewColumn.Beside);
  }
  register('connect', async () => connect(await choose()));
  register('ask', () => run(false));
  register('review', () => run(true));
  register('forget', async () => {
    const provider = await choose();
    if (provider) {
      await context.secrets.delete(slot(provider));
      ui.showInformationMessage(provider + ' key removed from this editor.');
    }
  });
}
module.exports = { activate };
