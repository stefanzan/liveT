"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
exports.__esModule = true;
var vscode = require("vscode");
var path = require("path");
var fs = require("fs");
var BiEval = require("bit2");
var operations = [];
function createWebviewPanel(context, editor) {
    var _this = this;
    var panel = vscode.window.createWebviewPanel("Output", "Output Editor", vscode.ViewColumn.Beside, {
        enableScripts: true,
        localResourceRoots: [
            vscode.Uri.file(path.join(context.extensionPath, "media")),
        ]
    });
    var htmlPath = path.join(context.extensionPath, "media", "webview.html");
    var htmlContent = fs.readFileSync(htmlPath, "utf8");
    panel.webview.html = htmlContent;
    // Send the content of the left editor to the webview
    var forwardEvaluation = function () {
        if (editor) {
            var content = editor.document.getText();
            var result = BiEval.forward(content);
            panel.webview.postMessage({
                command: "forwardText",
                content: result
            });
            // in case backward failed.
            operations = [];
        }
    };
    var backwardUpdate = function () {
        console.log("updateOps:", operations);
        var updateOp = { type: 'bulk', operations: operations };
        var content = editor.document.getText();
        console.log("content:\n", content);
        var resultList = BiEval.backward(content, updateOp).map(function (result) {
            return result;
        });
        var joinedResult = resultList.join("\n******************************\n");
        var document = editor.document;
        var entireRange = new vscode.Range(document.positionAt(0), document.positionAt(document.getText().length));
        editor.edit(function (editBuilder) {
            editBuilder.replace(entireRange, joinedResult);
        }).then(function (success) {
            if (success) {
                vscode.window.showInformationMessage('Template has been updated.');
            }
            else {
                vscode.window.showErrorMessage('Failed to update the template.');
            }
        });
        operations = [];
    };
    panel.webview.onDidReceiveMessage(function (message) { return __awaiter(_this, void 0, void 0, function () {
        var str, position, str, position, str1, str2, position;
        return __generator(this, function (_a) {
            switch (message.command) {
                case "forward":
                    forwardEvaluation();
                    break;
                case "backward":
                    backwardUpdate();
                    break;
                case "delete": {
                    str = message.str;
                    position = message.position;
                    operations.push({ type: "delete", str: str, position: position });
                    break;
                }
                case "insert": {
                    console.log("insert:", message);
                    str = message.str;
                    position = message.position;
                    operations.push({ type: "insert", str: str, position: position });
                    break;
                }
                case "replace": {
                    console.log("message: ", message);
                    str1 = message.str1;
                    str2 = message.str2;
                    position = message.position;
                    operations.push({
                        type: "replace",
                        str1: str1,
                        str2: str2,
                        position: position
                    });
                    break;
                }
            }
            return [2 /*return*/];
        });
    }); });
}
// Activation function
function activate(context) {
    console.log('Congratulations, your extension "liveT" is now active!');
    context.subscriptions.push(vscode.commands.registerCommand("extension.livet", function () {
        var leftEditor = vscode.window.activeTextEditor;
        if (leftEditor) {
            createWebviewPanel(context, leftEditor);
        }
        else {
            vscode.window.showErrorMessage("No active editor found");
        }
    }));
}
exports.activate = activate;
function deactivate() {
    console.log('Your extension "liveT" is now deactivated');
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map