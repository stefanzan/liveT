import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";
import * as BiEval from "bit2";

// Define types for operations
export type UpdateOperation =
  | { type: "insert"; str: string; position: number }
  | { type: "delete"; str: string; position: number }
  | { type: "replace"; str1: string; str2: string; position: number }
  | { type: "bulk"; operations: UpdateOperation[] }
  | { type: "id" };

function toString(op: UpdateOperation): string {
  switch (op.type) {
    case "insert":
      return `{type:"insert", str:"${op.str}", position:${op.position}}`;
    case "delete":
      return `{type:"delete", str:"${op.str}", position:${op.position}}`;
    case "replace":
      return `{type:"replace", str1:"${op.str1}", str2:"${op.str2}", position:${op.position}}`;
    case "bulk":
      return `Bulk operation with ${op.operations.length} operations`;
    case "id":
      return "ID operation";
  }
}

let operations: UpdateOperation[] = [];

function createWebviewPanel(
  context: vscode.ExtensionContext,
  editor: vscode.TextEditor
) {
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
  const forwardEvaluation = () => {
    if (editor) {
      const content = editor.document.getText();
      const start = process.hrtime();
      const result = BiEval.forward(content);
      const end = process.hrtime(start);
      console.log(`Fwd: ${end[0]} 秒, ${end[1] / 1000000} 毫秒`);
      panel.webview.postMessage({
        command: "forwardText",
        content: result,
      });
      // in case backward failed.
      operations=[];
    }
  };

  const backwardUpdate = () => {
    console.log("updateOps:", operations);
    let updateOp = {type:'bulk', operations: operations} as UpdateOperation;
    const content = editor.document.getText();
    console.log("content:\n", content);
    const start = process.hrtime();
    let resultList = BiEval.backward(content, updateOp).map((result, index) => {
      return result;
    });
    const end = process.hrtime(start);
    console.log(`Bwd: ${end[0]} 秒, ${end[1] / 1000000} 毫秒`);
    let joinedResult = resultList.join("\n******************************\n");
    const document = editor.document;
    const entireRange = new vscode.Range(
        document.positionAt(0), 
        document.positionAt(document.getText().length)
    );

    editor.edit(editBuilder => {
        editBuilder.replace(entireRange, joinedResult);
    }).then(success => {
        if (success) {
            vscode.window.showInformationMessage('Template has been updated.');
        } else {
            vscode.window.showErrorMessage('Failed to update the template.');
        }
    });
    operations = [];
  };

  panel.webview.onDidReceiveMessage(async (message) => {
    switch (message.command) {
      case "forward":
        try {
          forwardEvaluation();
        } catch (error) {
          const typedError = error as Error;
          vscode.window.showErrorMessage(typedError.message);
        }
        break;
      case "backward":
        try {
          backwardUpdate();
        } catch (error) {
          const typedError = error as Error;
          vscode.window.showErrorMessage(typedError.message);
        }
        break;
      case "delete": {
        let str = message.str;
        let position = message.position;
        let op = { type: "delete", str, position } as UpdateOperation;
        operations.push(op);
        console.log(toString(op));
        break;
      }
      case "insert": {
        console.log("insert:", message);
        let str = message.str;
        let position = message.position;
        let op = { type: "insert", str, position } as UpdateOperation;
        operations.push(op);
        console.log(toString(op));
        break;
      }
      case "replace": {
        console.log("message: ",message);
        const str1 = message.str1;
        const str2 = message.str2;
        const position = message.position;
        const op = { type: "replace", str1, str2, position } as UpdateOperation;
        operations.push(op);
        console.log(toString(op));
        break;
      }
    }

  });
}

// Activation function
export function activate(context: vscode.ExtensionContext) {
  console.log('>>> Debug Start');
  try {
    console.log('execArgv:', JSON.stringify(process.execArgv));
  } catch (e) {
    console.log('Error printing execArgv:', e);
  }
  console.log('Congratulations, your extension "liveT" is now active!');

  context.subscriptions.push(
    vscode.commands.registerCommand("extension.livet", () => {
      const leftEditor = vscode.window.activeTextEditor;
      if (leftEditor) {
        createWebviewPanel(context, leftEditor);
      } else {
        vscode.window.showErrorMessage("No active editor found");
      }
    })
  );
}

export function deactivate() {
  console.log('Your extension "liveT" is now deactivated');
}
