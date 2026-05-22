const vscode = require('vscode');
const path = require('path');

let targetTerminal;
let projectUri;
let promptEditorUri;

function getConfig() {
  return vscode.workspace.getConfiguration('jutsu');
}

function getWorkspaceFolder() {
  const folders = vscode.workspace.workspaceFolders;
  return folders && folders.length > 0 ? folders[0] : undefined;
}

function isSubPath(parentPath, childPath) {
  const relative = path.relative(parentPath, childPath);
  return relative === '' || Boolean(relative && !relative.startsWith('..') && !path.isAbsolute(relative));
}

async function getProjectUri() {
  const workspace = getWorkspaceFolder();
  if (workspace) {
    projectUri = workspace.uri;
    return projectUri;
  }

  if (projectUri) {
    return projectUri;
  }

  const picked = await vscode.window.showOpenDialog({
    canSelectFiles: false,
    canSelectFolders: true,
    canSelectMany: false,
    openLabel: 'Use this directory for Jutsu',
    title: 'Choose the directory where the AI agent should run'
  });

  if (!picked || picked.length === 0) {
    return undefined;
  }

  projectUri = picked[0];
  return projectUri;
}

async function getPromptUri() {
  const project = await getProjectUri();
  const workspace = getWorkspaceFolder();
  const config = getConfig();
  const promptDirectory = config.get('promptDirectory', '.jutsu/prompts');
  const defaultPromptFile = config.get('defaultPromptFile', 'default.md');

  if (!project && !workspace) {
    return undefined;
  }

  const root = project || workspace.uri;
  const promptUri = vscode.Uri.joinPath(root, promptDirectory, defaultPromptFile);

  if (root.scheme === 'file' && promptUri.scheme === 'file' && !isSubPath(root.fsPath, promptUri.fsPath)) {
    vscode.window.showErrorMessage('Jutsu prompt path must stay inside the selected project directory.');
    return undefined;
  }

  return promptUri;
}

async function ensurePromptFile(uri) {
  if (uri.scheme !== 'file') {
    return;
  }

  try {
    await vscode.workspace.fs.stat(uri);
  } catch {
    const template = [
      '# Jutsu Prompt',
      '',
      '## Goal',
      '',
      '',
      '## Context',
      '',
      '',
      '## Constraints',
      '',
      '',
      '## Input',
      '',
      '',
      '## Expected Output',
      '',
      ''
    ].join('\n');
    const bytes = Buffer.from(template, 'utf8');
    await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(uri, '..'));
    await vscode.workspace.fs.writeFile(uri, bytes);
  }
}

async function openPromptEditor() {
  const uri = await getPromptUri();
  if (!uri) {
    vscode.window.showWarningMessage('Jutsu needs a project directory before opening the prompt editor.');
    return undefined;
  }

  await ensurePromptFile(uri);
  promptEditorUri = uri;
  const document = await vscode.workspace.openTextDocument(uri);
  return vscode.window.showTextDocument(document, {
    viewColumn: vscode.ViewColumn.One,
    preserveFocus: false,
    preview: false
  });
}

function findNamedTerminal(name) {
  return vscode.window.terminals.find((terminal) => terminal.name === name);
}

function disposeNamedTerminals(name) {
  for (const terminal of vscode.window.terminals) {
    if (terminal.name === name) {
      terminal.dispose();
    }
  }
}

async function startTerminal(options = {}) {
  const config = getConfig();
  const name = config.get('terminalName', 'jutsu');
  const command = config.get('terminalCommand', 'codex').trim();
  const reuseExisting = options.reuseExisting ?? config.get('reuseExistingTerminal', false);
  const existing = reuseExisting ? findNamedTerminal(name) : undefined;
  const cwd = await getProjectUri();

  if (!cwd) {
    vscode.window.showWarningMessage('Jutsu needs a project directory before starting the chat terminal.');
    return undefined;
  }

  if (!reuseExisting) {
    disposeNamedTerminals(name);
  }

  targetTerminal = existing || vscode.window.createTerminal({
    name,
    cwd,
    location: {
      viewColumn: vscode.ViewColumn.Two,
      preserveFocus: true
    }
  });
  targetTerminal.show(true);

  if (!existing && command) {
    const shouldRunCommand = await confirmStartCommandIfNeeded(command, cwd);
    if (!shouldRunCommand) {
      return targetTerminal;
    }

    targetTerminal.sendText(command, true);
  }

  return targetTerminal;
}

async function confirmStartCommandIfNeeded(command, cwd) {
  const config = getConfig();
  if (!config.get('confirmBeforeStartTerminalCommand', true)) {
    return true;
  }

  const answer = await vscode.window.showWarningMessage(
    `Start Jutsu terminal command in ${cwd.fsPath}?\n\n${command}`,
    { modal: true },
    'Run'
  );
  return answer === 'Run';
}

async function moveTerminalToEditorSide() {
  try {
    await vscode.commands.executeCommand('workbench.action.closePanel');
  } catch {
    // Some VS Code versions or layouts do not have a panel to close.
  }
}

async function getTargetTerminal() {
  if (targetTerminal && vscode.window.terminals.includes(targetTerminal)) {
    return targetTerminal;
  }

  const config = getConfig();
  const name = config.get('terminalName', 'jutsu');
  const reuseExisting = config.get('reuseExistingTerminal', false);
  targetTerminal = reuseExisting ? findNamedTerminal(name) : undefined;

  if (targetTerminal) {
    return targetTerminal;
  }

  return startTerminal({ reuseExisting });
}

async function selectTerminal() {
  const terminals = vscode.window.terminals;
  if (terminals.length === 0) {
    targetTerminal = await startTerminal({ reuseExisting: true });
    return;
  }

  const picked = await vscode.window.showQuickPick(
    terminals.map((terminal) => ({
      label: terminal.name,
      terminal
    })),
    { placeHolder: 'Select the terminal Jutsu should send prompts to' }
  );

  if (picked) {
    targetTerminal = picked.terminal;
    vscode.window.showInformationMessage(`Jutsu target terminal: ${targetTerminal.name}`);
  }
}

function getSelectedText(editor) {
  const selections = editor.selections.filter((selection) => !selection.isEmpty);
  if (selections.length === 0) {
    return '';
  }

  return selections.map((selection) => editor.document.getText(selection)).join('\n');
}

function getCurrentMarkdownSection(editor) {
  const document = editor.document;
  const line = editor.selection.active.line;
  let start = 0;
  let end = document.lineCount - 1;

  for (let i = line; i >= 0; i -= 1) {
    if (/^#{1,6}\s+/.test(document.lineAt(i).text)) {
      start = i;
      break;
    }
  }

  for (let i = line + 1; i < document.lineCount; i += 1) {
    if (/^#{1,6}\s+/.test(document.lineAt(i).text)) {
      end = i - 1;
      break;
    }
  }

  const range = new vscode.Range(
    new vscode.Position(start, 0),
    document.lineAt(end).range.end
  );
  return document.getText(range);
}

function getPromptText(editor) {
  const config = getConfig();
  const scope = config.get('sendScope', 'selectionOrDocument');
  const selectedText = getSelectedText(editor);

  if (scope === 'document') {
    return editor.document.getText();
  }

  if (selectedText) {
    return selectedText;
  }

  if (scope === 'selectionOrSection') {
    return getCurrentMarkdownSection(editor);
  }

  return editor.document.getText();
}

async function confirmSendIfNeeded(text) {
  const config = getConfig();
  if (!config.get('confirmBeforeSend', false)) {
    return true;
  }

  const lineCount = text.split(/\r\n|\r|\n/).length;
  const answer = await vscode.window.showWarningMessage(
    `Send ${text.length} characters / ${lineCount} lines to the Jutsu terminal?`,
    { modal: true },
    'Send'
  );
  return answer === 'Send';
}

async function sendPrompt(forceInsertOnly = false) {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('Open a prompt editor before sending.');
    return;
  }

  const text = getPromptText(editor).trim();
  if (!text) {
    vscode.window.showWarningMessage('There is no prompt text to send.');
    return;
  }

  const shouldSend = await confirmSendIfNeeded(text);
  if (!shouldSend) {
    return;
  }

  const terminal = await getTargetTerminal();
  if (!terminal) {
    return;
  }
  terminal.show(true);

  const config = getConfig();
  const mode = forceInsertOnly ? 'insert' : config.get('sendMode', 'execute');
  terminal.sendText(text, mode === 'execute');
}

async function openWorkspace() {
  const editor = await openPromptEditor();
  if (!editor) {
    return;
  }

  const terminal = await startTerminal({ reuseExisting: false });
  if (!terminal) {
    return;
  }
  await moveTerminalToEditorSide();
  await focusPromptEditor();

  vscode.window.showInformationMessage('Jutsu is ready. Edit the Markdown prompt and press Shift+Enter to send.');
}

async function focusPromptEditor() {
  if (promptEditorUri) {
    const visibleEditor = vscode.window.visibleTextEditors.find(
      (editor) => editor.document.uri.toString() === promptEditorUri.toString()
    );

    if (visibleEditor) {
      await vscode.window.showTextDocument(visibleEditor.document, {
        viewColumn: vscode.ViewColumn.One,
        preserveFocus: false,
        preview: false
      });
      return;
    }
  }

  await openPromptEditor();
}

function activate(context) {
  context.subscriptions.push(
    vscode.window.onDidCloseTerminal((terminal) => {
      if (targetTerminal === terminal) {
        targetTerminal = undefined;
      }
    }),
    vscode.commands.registerCommand('jutsu.openWorkspace', openWorkspace),
    vscode.commands.registerCommand('jutsu.sendPrompt', () => sendPrompt(false)),
    vscode.commands.registerCommand('jutsu.sendPromptInsertOnly', () => sendPrompt(true)),
    vscode.commands.registerCommand('jutsu.focusPromptEditor', focusPromptEditor),
    vscode.commands.registerCommand('jutsu.selectTerminal', selectTerminal),
    vscode.commands.registerCommand('jutsu.startTerminal', startTerminal)
  );
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};
