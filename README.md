# Jutsu

[日本語 README](./README.ja.md)

Jutsu is a VS Code extension for composing structured Markdown prompts in an editor and sending them to an AI agent running in a terminal.

It is designed for tools such as Codex, Claude Code, Gemini CLI, Aider, or any other terminal-based chat agent. The main idea is simple: keep a real editor on the left, keep the agent terminal on the right, and send the prompt with a shortcut.

## Status

Jutsu is currently distributed as an unsigned VSIX for early testing.

Install it only if you trust the source. This extension can send text to a terminal, and the configured terminal command may start an external CLI agent.

## Features

- Open a two-pane prompt workspace in VS Code.
- Edit prompts as Markdown using the normal VS Code editor.
- Start a right-side terminal for an AI chat CLI.
- Send the selected text or current prompt with `Shift+Enter`.
- Return from the terminal to the prompt editor with a shortcut.
- Use any terminal command, not only one specific AI tool.

## Install

Download the latest `jutsu-*.vsix` file from GitHub Releases, then install it with:

```sh
code --install-extension jutsu-0.0.1.vsix
```

You can also install it from VS Code:

1. Open Extensions.
2. Open the `...` menu.
3. Choose `Install from VSIX...`.
4. Select the downloaded `.vsix` file.

## Quick Start

1. Run `Jutsu: Open Prompt Workspace` from the Command Palette.
2. If VS Code was opened without a folder, choose the project directory where the agent should run.
3. Confirm the configured terminal command when prompted.
4. Edit the Markdown prompt on the left.
5. Press `Shift+Enter` to send it to the terminal on the right.

The default terminal command is `codex`. Change `jutsu.terminalCommand` to use another CLI such as `claude`, `gemini`, `aider`, or your shell.

## Default Shortcuts

| Action | macOS | Windows/Linux |
| --- | --- | --- |
| Send prompt | `Shift+Enter` | `Shift+Enter` |
| Focus prompt editor from terminal | `Ctrl+X J` | `Ctrl+Alt+J` |

You can change these in VS Code Keyboard Shortcuts by searching for:

- `Jutsu: Send Prompt`
- `Jutsu: Focus Prompt Editor`

Or edit `keybindings.json` directly:

```json
[
  {
    "key": "cmd+enter",
    "command": "jutsu.sendPrompt",
    "when": "editorTextFocus && editorLangId == markdown && !editorReadonly"
  },
  {
    "key": "ctrl+x j",
    "command": "jutsu.focusPromptEditor",
    "when": "terminalFocus"
  }
]
```

## Commands

- `Jutsu: Open Prompt Workspace`
- `Jutsu: Send Prompt`
- `Jutsu: Insert Prompt Without Sending`
- `Jutsu: Focus Prompt Editor`
- `Jutsu: Select Target Terminal`
- `Jutsu: Start Chat Terminal`

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `jutsu.terminalCommand` | `codex` | Command used to start the chat terminal. |
| `jutsu.terminalName` | `jutsu` | Name used for terminals created or selected by Jutsu. |
| `jutsu.reuseExistingTerminal` | `false` | Reuse an existing terminal with the Jutsu terminal name instead of creating a fresh right-side editor terminal. |
| `jutsu.confirmBeforeStartTerminalCommand` | `true` | Ask for confirmation before running the configured terminal command. |
| `jutsu.sendMode` | `execute` | Send immediately with Enter, or only insert text into the terminal. Values: `execute`, `insert`. |
| `jutsu.sendScope` | `selectionOrDocument` | Prompt text to send. Values: `selectionOrDocument`, `selectionOrSection`, `document`. |
| `jutsu.promptDirectory` | `.jutsu/prompts` | Workspace-relative directory for prompt Markdown files. |
| `jutsu.defaultPromptFile` | `default.md` | Prompt file opened by Jutsu. |
| `jutsu.confirmBeforeSend` | `false` | Ask for confirmation before sending prompt text. |

## Safer Settings

If you want to avoid accidentally executing text in a shell, use:

```json
{
  "jutsu.sendMode": "insert",
  "jutsu.confirmBeforeSend": true,
  "jutsu.confirmBeforeStartTerminalCommand": true
}
```

This makes Jutsu insert prompt text into the terminal instead of pressing Enter automatically.

## Security Notes

Jutsu does not use a Webview, HTTP server, database, Docker, or background network requests.

The main security boundary is the terminal. Jutsu can send text to the selected terminal. If the selected terminal is a normal shell, prompt text may be interpreted as shell commands. If the selected terminal is an AI coding agent, that agent's own permissions and sandbox settings determine what it can read, write, or execute.

Review workspace settings before running Jutsu in an untrusted repository.

## Development

Install dependencies locally:

```sh
npm ci
```

Run the syntax check:

```sh
npm run check
```

Build a VSIX:

```sh
npm run package
```

The package contents can be checked with:

```sh
npx vsce ls
```

## Repository

https://github.com/masaponto/jutsu
