import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";

// Define types for operations
export type UpdateOperation =
  | { type: "insert"; str: string; position: number }
  | { type: "delete"; str: string; position: number }
  | { type: "replace"; str1: string; str2: string; position: number }
  | { type: "bulk"; operations: UpdateOperation[] }
  | { type: "id" };


let operations: UpdateOperation[] = [];

function createWebviewPanel(context: vscode.ExtensionContext, editor:vscode.TextEditor) {
  const panel = vscode.window.createWebviewPanel(
    "Output",
    "Output Editor",
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.file(path.join(context.extensionPath, "media")),
      ],
    }
  );

  const htmlPath = path.join(context.extensionPath, "media", "webview.html");
  const htmlContent = fs.readFileSync(htmlPath, "utf8");
  panel.webview.html = htmlContent;

  // Send the content of the left editor to the webview
  const sendContentToWebview = () => {
    if (editor) {
      const content = editor.document.getText();
      panel.webview.postMessage({
        command: "forwardText",
        content: content,
      });
    }
  };

  panel.webview.onDidReceiveMessage(async (message) => {
    switch (message.command) {
      case "forward": 
        sendContentToWebview();
        break;
      case "backward":
        // reset operations
        operations = [];
        break;
      case "delete": {
        let str = message.str;
        let position = message.position;
        operations.push({ type: "delete", str, position });
        break;
      }
      case "insert": {
        console.log("insert:", message);
        let str = message.str;
        let position = message.position;
        operations.push({ type: "insert", str, position });
        break;
      }
     case "replace": {
        const str1 = message.oldText;
        const str2 = message.newText;
        const position = message.position
        operations.push({
          type: "replace",
          str1,
          str2,
          position
        });
        break;
      }
    }

    // Apply the operations to the document (example logic)
    // const edit = new vscode.WorkspaceEdit();
    // operations.forEach((op) => {
    //   switch (op.type) {
    //     case "insert":
    //       edit.insert(
    //         document.uri,
    //         new vscode.Position(0, op.position),
    //         op.str
    //       );
    //       break;
    //     case "delete":
    //       const deleteRange = new vscode.Range(
    //         new vscode.Position(0, op.position),
    //         new vscode.Position(0, op.position + op.str.length)
    //       );
    //       edit.delete(document.uri, deleteRange);
    //       break;
    //     case "replace":
    //       const replaceRange = new vscode.Range(
    //         new vscode.Position(0, op.position),
    //         new vscode.Position(0, op.position + op.str1.length)
    //       );
    //       edit.replace(document.uri, replaceRange, op.str2);
    //       break;
    //   }
    // });

    // await vscode.workspace.applyEdit(edit);
  });
}

// Activation function
export function activate(context: vscode.ExtensionContext) {
  console.log('Congratulations, your extension "liveT" is now active!');

  context.subscriptions.push(
    vscode.commands.registerCommand("extension.livet", () => {
      const leftEditor = vscode.window.activeTextEditor;
      if (leftEditor) {
        createWebviewPanel(context, leftEditor);
      } else {
        vscode.window.showErrorMessage('No active editor found');
      }
    })
  );
}

export function deactivate() {
  console.log('Your extension "liveT" is now deactivated');
}
