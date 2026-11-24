import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

const powershell = async (code) => promisify(execFile)('powershell.exe', ['-NoProfile', '-Command', code]);

const psCode = `
Add-Type -AssemblyName UIAutomationClient
$ae = [Windows.Automation.AutomationElement]
$tree = [Windows.Automation.TreeScope]::Descendants
$dialogs = [Windows.Automation.PropertyCondition]::new($ae::ClassNameProperty, '#32770')
$all = $ae::RootElement.FindAll($tree, $dialogs)
foreach ($d in $all) {
  Write-Host "HWND:" $d.Current.NativeWindowHandle "PID:" $d.Current.ProcessId "Name:" $d.Current.Name
}
`;

const res = await powershell(psCode);
console.log(res.stdout);
