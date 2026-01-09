const vscode = require("vscode");
const path = require("path");

const PENDING_FILE_KEY = "autoOpenFolder.pendingFile";
let handling = false;

function activate(context) {
  const pendingFile = context.globalState.get(PENDING_FILE_KEY);
  if (pendingFile) {
    context.globalState.update(PENDING_FILE_KEY, undefined);

    vscode.commands.executeCommand(
      "vscode.open",
      vscode.Uri.file(pendingFile)
    );
  }

  async function maybeOpenFolderForEditor(editor) {
    if (!editor || handling) return;

    const config = vscode.workspace.getConfiguration("autoOpenFolder");
    if (!config.get("enabled", true)) return;

    const filePath = editor.document.fileName;
    if (!filePath || filePath === "Untitled") return;

    const fileFolder = path.dirname(filePath);
    const workspaceFolders = vscode.workspace.workspaceFolders;

    if (workspaceFolders?.some(folder =>
      filePath.startsWith(folder.uri.fsPath + path.sep)
    )) {
      return;
    }

    handling = true;

    
    await context.globalState.update(PENDING_FILE_KEY, filePath);


    await vscode.commands.executeCommand(
      "workbench.action.closeActiveEditor"
    );

    await vscode.commands.executeCommand(
      "vscode.openFolder",
      vscode.Uri.file(fileFolder),
      true
    );
  }

  // Fires for ALL file opens (regardless of editor reuse)
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(doc => {
      const editor = vscode.window.activeTextEditor;
      if (editor && editor.document === doc) {
        maybeOpenFolderForEditor(editor);
      }
    })
  );

  // Fires when editor focus changes
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(editor => {
      maybeOpenFolderForEditor(editor);
    })
  );

  if (vscode.window.activeTextEditor) {
    maybeOpenFolderForEditor(vscode.window.activeTextEditor);
  }
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};
