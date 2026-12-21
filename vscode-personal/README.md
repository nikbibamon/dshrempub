# TVIJO Personal

Install this independent VSIX for customer-funded questions and code reviews.
Choose **TVIJO Personal: Connect Provider** in the Command Palette, select OpenAI
or DeepSeek, then enter your model ID and provider API key. Use **Ask**, or
select text in an editor and choose **Review Selection**. Review the request
before sending. The provider bills your own account. Set spending limits there.
The extension requires workspace trust. It uses no managed service or fallback.

VS Code SecretStorage holds one key and model per provider. **Forget Provider Key**
removes the local entry. Revoke compromised credentials at the provider. The
extension sends the reviewed text directly to the chosen provider and opens
the reply as plain text in an unsaved editor. Editor backups can retain replies.
No agent tools, automatic file writes or automatic retries are enabled.
