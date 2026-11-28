# Compilación de Bytecode V8 con Bytenode y Bundling con esbuild

## 1. Fundamentos Técnicos del Bytecode V8
El motor V8 de Node.js compila el código fuente JavaScript a bytecode antes de su ejecución. `bytenode` permite precompilar funciones y módulos completos a este formato binario (`.jsc`), eliminando el texto plano y haciendo virtualmente inviable la ingeniería inversa convencional.

### Regla de Oro: Paridad Estricta de Versión V8
El bytecode generado por V8 contiene una firma de compatibilidad ligada a la versión exacta de Node.js y arquitectura (ia32 vs x64). Si un archivo `.jsc` es compilado con Node v24 y se intenta ejecutar con Node v20, fallará con `Invalid or incompatible bytecode`.

**Solución determinista:**
Invocar siempre el compilador `bytenode` utilizando el ejecutable `node.exe` que se incluirá en la distribución final:
```javascript
const localNode = path.join(rootDir, 'bin', 'node.exe');
const nodeRunner = fs.existsSync(localNode) ? localNode : process.execPath;
execSync(`"${nodeRunner}" -e "const bytenode=require('bytenode'); bytenode.compileFile('bundle.cjs', 'bin/app.jsc');"`);
```

---

## 2. Bundling Eficiente con esbuild

Antes de compilar a bytecode, el proyecto TypeScript/ESM debe empaquetarse en un único archivo CommonJS (`.cjs`) para resolver dependencias internas y empaquetar librerías que no tengan componentes C++ nativos.

### Configuración Recomendada de esbuild
```bash
npx esbuild src/server/index.ts \
  --bundle \
  --platform=node \
  --target=node20 \
  --format=cjs \
  --minify \
  --external:koffi \
  --external:serialport \
  --external:bytenode \
  --outfile=dist-temp-bundle.cjs
```

### Reglas para Declarar Módulos Externos
- Cualquier paquete que incluya binarios nativos (`.node`, `.dll`, bindings C++) **DEBE** marcarse con `--external:<paquete>`.
- `bytenode` debe ser externo para poder inicializar la máquina virtual.

---

## 3. Micro-Loader Autónomo (run.cjs)

Para iniciar el archivo binario `.jsc` sin exponer código, se crea un cargador mínimo:

```javascript
// bin/run.cjs
const path = require('path');

// Asegurar que el directorio de trabajo sea la raíz de la app
try {
  process.chdir(path.join(__dirname, '..'));
} catch (_) {}

require('bytenode');
require(path.join(__dirname, 'app.jsc'));
```

---

## 4. Embebido del Frontend en Memoria RAM

Para evitar distribuir archivos estáticos `.html`, `.js` o `.css`:
1. El frontend se construye con Vite hacia `dist/client`.
2. Un script procesa recursivamente los archivos y genera un módulo TypeScript (`embeddedClient.ts`) con los contenidos codificados.
3. Express despacha las rutas directamente desde la memoria RAM con sus tipos MIME correspondientes.
4. Al compilar el backend con `esbuild`, `embeddedClient.ts` se incluye dentro del bundle binario.

