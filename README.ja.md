# Jutsu

[English README](./README.md)

Jutsu は、Markdown で構造化したプロンプトを VS Code のエディタで書き、右側のターミナルで動く AI エージェントへ送信するための VS Code 拡張です。

Codex、Claude Code、Gemini CLI、Aider などの CLI チャットツール、または通常のターミナルに対して使うことを想定しています。左側に普段の VS Code エディタ、右側にエージェント用ターミナルを置き、ショートカットでプロンプトを送ります。

## 状態

Jutsu は現在、早期テスト用の未署名 VSIX として配布する想定です。

信頼できる配布元からのみインストールしてください。この拡張はターミナルへテキストを送信でき、設定されたターミナルコマンドで外部 CLI エージェントを起動できます。

## 機能

- VS Code 内に左右2ペインのプロンプト作業環境を開く
- 通常の VS Code エディタで Markdown プロンプトを編集する
- 右側に AI チャット CLI 用のターミナルを起動する
- `Shift+Enter` で選択範囲またはプロンプトを送信する
- ショートカットでターミナルからプロンプトエディタへ戻る
- 特定の AI ツールに限定せず、任意のターミナルコマンドを使える

## インストール

GitHub Releases から最新の `jutsu-*.vsix` をダウンロードし、次のコマンドでインストールします。

```sh
code --install-extension jutsu-0.0.1.vsix
```

VS Code からインストールする場合:

1. Extensions を開く
2. `...` メニューを開く
3. `Install from VSIX...` を選ぶ
4. ダウンロードした `.vsix` ファイルを選ぶ

## クイックスタート

1. Command Palette から `Jutsu: Open Prompt Workspace` を実行する
2. VS Code がフォルダ未指定で開かれている場合は、エージェントを動かすプロジェクトディレクトリを選ぶ
3. ターミナルコマンド実行の確認が出たら内容を確認して実行する
4. 左側の Markdown エディタでプロンプトを書く
5. `Shift+Enter` で右側のターミナルへ送信する

デフォルトのターミナルコマンドは `codex` です。`jutsu.terminalCommand` を変更すると、`claude`、`gemini`、`aider`、通常のシェルなどに切り替えられます。

## デフォルトショートカット

| 操作 | macOS | Windows/Linux |
| --- | --- | --- |
| プロンプト送信 | `Shift+Enter` | `Shift+Enter` |
| ターミナルからプロンプトエディタへ戻る | `Ctrl+X J` | `Ctrl+Alt+J` |

ショートカットは VS Code の Keyboard Shortcuts で変更できます。次のコマンド名で検索してください。

- `Jutsu: Send Prompt`
- `Jutsu: Focus Prompt Editor`

`keybindings.json` で直接設定する例:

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

## コマンド

- `Jutsu: Open Prompt Workspace`
- `Jutsu: Send Prompt`
- `Jutsu: Insert Prompt Without Sending`
- `Jutsu: Focus Prompt Editor`
- `Jutsu: Select Target Terminal`
- `Jutsu: Start Chat Terminal`

## 設定

| 設定 | デフォルト | 説明 |
| --- | --- | --- |
| `jutsu.terminalCommand` | `codex` | チャット用ターミナルを開始するときに実行するコマンド |
| `jutsu.terminalName` | `jutsu` | Jutsu が作成または選択するターミナル名 |
| `jutsu.reuseExistingTerminal` | `false` | 既存の `jutsu` ターミナルを再利用するか |
| `jutsu.confirmBeforeStartTerminalCommand` | `true` | 設定されたターミナルコマンドを実行する前に確認するか |
| `jutsu.sendMode` | `execute` | 送信時に Enter まで押すか、挿入だけにするか。値: `execute`, `insert` |
| `jutsu.sendScope` | `selectionOrDocument` | 送信対象。値: `selectionOrDocument`, `selectionOrSection`, `document` |
| `jutsu.promptDirectory` | `.jutsu/prompts` | プロンプト Markdown ファイルを置くワークスペース相対ディレクトリ |
| `jutsu.defaultPromptFile` | `default.md` | Jutsu が開くデフォルトのプロンプトファイル |
| `jutsu.confirmBeforeSend` | `false` | プロンプト送信前に確認するか |

## 安全寄りの設定

通常のシェルに誤って送信して実行されることを避けたい場合は、次の設定がおすすめです。

```json
{
  "jutsu.sendMode": "insert",
  "jutsu.confirmBeforeSend": true,
  "jutsu.confirmBeforeStartTerminalCommand": true
}
```

この設定では、Jutsu はプロンプトをターミナルへ挿入しますが、自動で Enter は押しません。

## セキュリティメモ

Jutsu は Webview、HTTP サーバー、データベース、Docker、バックグラウンドのネットワーク通信を使っていません。

主な境界はターミナルです。Jutsu は選択されたターミナルへテキストを送信できます。送信先が通常のシェルなら、プロンプト本文がシェルコマンドとして解釈される可能性があります。送信先が AI コーディングエージェントなら、読み書きやコマンド実行の範囲は、そのエージェント側の権限やサンドボックス設定に依存します。

信頼できないリポジトリで Jutsu を実行する前に、ワークスペース設定を確認してください。

## 開発

依存関係をローカルにインストール:

```sh
npm ci
```

構文チェック:

```sh
npm run check
```

VSIX の作成:

```sh
npm run package
```

VSIX に含まれるファイルの確認:

```sh
npx vsce ls
```

## リポジトリ

https://github.com/masaponto/jutsu
