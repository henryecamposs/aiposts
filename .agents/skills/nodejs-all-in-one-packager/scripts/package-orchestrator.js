#!/usr/bin/env node
/**
 * Node.js All-in-One Packager & Setup Orchestrator
 * Automatiza el ciclo completo de empaquetado, cifrado en bytecode V8 y compilación de instaladores .EXE.
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

export function runPackagingPipeline(options = {}) {
  const rootDir = options.rootDir || process.cwd();
  const appName = options.appName || 'app';
  const entryServer = options.entryServer || 'src/server/index.ts';
  const defaultInstallDir = options.defaultInstallDir || `C:\\${appName}`;
  const iconPath = options.iconPath || path.join(rootDir, 'app.ico');
  const targetPort = options.targetPort || 3850;
  const externalModules = options.externalModules || ['koffi', 'serialport', 'bytenode'];

  const distDir = path.join(rootDir, 'dist_app');
  const binDir = path.join(rootDir, 'bin');
  const tempBundleJs = path.join(rootDir, 'dist-temp-bundle.cjs');
  const tempZipPath = path.join(rootDir, 'dist-temp-payload.zip');
  const tempInstallerCs = path.join(rootDir, 'dist-temp-installer.cs');
  const outputSetupExe = path.join(rootDir, `${appName}-Setup.exe`);

  console.log(`======================================================================`);
  console.log(`   🚀 EMPAQUETADOR NODE.JS TODO-EN-UNO: ${appName.toUpperCase()}`);
  console.log(`======================================================================\n`);

  // 1. Bundle Backend con esbuild
  console.log('[1/5] Generando bundle CommonJS con esbuild...');
  const externalsArg = externalModules.map(m => `--external:${m}`).join(' ');
  execSync(
    `npx esbuild ${entryServer} --bundle --platform=node --target=node20 --format=cjs ${externalsArg} --outfile="${tempBundleJs}" --minify`,
    { cwd: rootDir, stdio: 'inherit' }
  );

  // 2. Compilar a Bytecode V8
  console.log('[2/5] Compilando JavaScript a Bytecode Binario V8 (.jsc)...');
  const localNode = path.join(binDir, 'node.exe');
  const nodeRunner = fs.existsSync(localNode) ? localNode : process.execPath;
  const destJsc = path.join(binDir, 'app.jsc');

  const tempCompileScript = path.join(rootDir, 'dist-temp-compile.cjs');
  fs.writeFileSync(tempCompileScript, `
    const bytenode = require('bytenode');
    bytenode.compileFile({
      filename: ${JSON.stringify(tempBundleJs)},
      output: ${JSON.stringify(destJsc)},
      compileAsModule: true
    });
  `);

  try {
    execSync(`"${nodeRunner}" "${tempCompileScript}"`, { cwd: rootDir, stdio: 'inherit' });
  } finally {
    if (fs.existsSync(tempCompileScript)) fs.unlinkSync(tempCompileScript);
    if (fs.existsSync(tempBundleJs)) fs.unlinkSync(tempBundleJs);
  }

  // 3. Crear micro-loader
  fs.writeFileSync(path.join(binDir, 'run.cjs'), `
const path = require('path');
try { process.chdir(path.join(__dirname, '..')); } catch (_) {}
require('bytenode');
require(path.join(__dirname, 'app.jsc'));
  `.trim());

  console.log('[3/5] Ensamblando dist_app...');
  // Estructurar dist_app
  if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });
  const distBin = path.join(distDir, 'bin');
  if (!fs.existsSync(distBin)) fs.mkdirSync(distBin, { recursive: true });

  fs.copyFileSync(localNode, path.join(distBin, 'node.exe'));
  fs.copyFileSync(destJsc, path.join(distBin, 'app.jsc'));
  fs.copyFileSync(path.join(binDir, 'run.cjs'), path.join(distBin, 'run.cjs'));

  // 4. Comprimir a Payload.zip
  console.log('[4/5] Creando archivo Payload.zip temporal...');
  if (fs.existsSync(tempZipPath)) fs.unlinkSync(tempZipPath);
  execSync(
    `powershell.exe -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${distDir}', '${tempZipPath}', [System.IO.Compression.CompressionLevel]::Fastest, $false)"`,
    { cwd: rootDir, stdio: 'inherit' }
  );

  // 5. Compilar Setup con csc.exe
  console.log('[5/5] Compilando instalador Setup .EXE con csc.exe...');
  const cscPath = 'C:\\Windows\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe';
  const netDir = path.dirname(cscPath);
  const compDll = path.join(netDir, 'System.IO.Compression.dll');
  const compFsDll = path.join(netDir, 'System.IO.Compression.FileSystem.dll');

  // Usar plantilla de instalador
  const templatePath = path.resolve(import.meta.dirname, '..', 'assets', 'template-installer.cs');
  let csSource = fs.readFileSync(templatePath, 'utf-8');
  csSource = csSource
    .replace('private const string AppName = "MyNodeApp";', `private const string AppName = "${appName}";`)
    .replace('private const string DefaultDir = @"C:\\app";', `private const string DefaultDir = @"${defaultInstallDir}";`)
    .replace('private const int AppPort = 3850;', `private const int AppPort = ${targetPort};`);

  fs.writeFileSync(tempInstallerCs, csSource, 'utf-8');

  try {
    let iconArg = fs.existsSync(iconPath) ? `/win32icon:"${iconPath}" ` : '';
    execSync(
      `"${cscPath}" /nologo /target:exe /platform:x86 /optimize+ ${iconArg}/resource:"${tempZipPath}",Payload.zip /reference:"${compDll}" /reference:"${compFsDll}" /out:"${outputSetupExe}" "${tempInstallerCs}"`,
      { cwd: rootDir, stdio: 'inherit' }
    );
    console.log(`\n🎉 Instalador generado exitosamente: ${outputSetupExe}`);
  } finally {
    if (fs.existsSync(tempInstallerCs)) fs.unlinkSync(tempInstallerCs);
    if (fs.existsSync(tempZipPath)) fs.unlinkSync(tempZipPath);
  }
}

