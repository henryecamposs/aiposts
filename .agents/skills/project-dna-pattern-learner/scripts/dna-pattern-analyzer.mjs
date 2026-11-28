#!/usr/bin/env node
/**
 * dna-pattern-analyzer.mjs
 * Analizador Estadístico del ADN de Programación y Estándares de Proyecto.
 * Consolida los 6 pilares de estandarización visual y estructural:
 * 1. EditDialog + EditDialogFooter (border-t border-primary, footer opcional, botones por props)
 * 2. FormEditDialog / FormSectionCard (contenedor Card dividido en secciones enumeradas, ref: AddTransferForm)
 * 3. FormTabsContainer (sistema de Tabs numerados, ref: AddCustomerForm, con interior tipo FormEditDialog)
 * 4. MasterDetailLayout + MasterDetailItemCard (para tablas con pocos registros, ref: ManageCurrencies)
 * 5. DataTable + Paginación + Barra de Filtros + Columna Acciones con 3 puntos (MoreVertical / DropdownMenu)
 * 6. StandardMessageDialog (mensajería y notificaciones para modales que no modifican tablas)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');
const REFERENCES_DIR = path.join(SKILL_ROOT, 'references');
const PROFILE_FILE = path.join(REFERENCES_DIR, 'project-dna-profile.json');
const REPORT_FILE = path.join(REFERENCES_DIR, 'project-dna-report.md');

const WORKSPACE_DIR = process.cwd();
const RULES_DIR = path.join(WORKSPACE_DIR, '.agents', 'rules');
const RULE_TARGET = path.join(RULES_DIR, 'project-dna-standards.md');

function findFiles(dir, filterRegex, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== '.next' && entry.name !== '.git') {
          findFiles(fullPath, filterRegex, fileList);
        }
      } else if (entry.isFile() && filterRegex.test(entry.name)) {
        fileList.push(fullPath);
      }
    }
  } catch {}
  return fileList;
}

export function scanProjectDna(threshold = 70) {
  const componentsDir = path.join(WORKSPACE_DIR, 'src', 'components');
  const tsxFiles = findFiles(componentsDir, /\.(tsx|jsx)$/);

  const listFiles = [];
  let listsWithPagination = 0;
  let listsWithFilterBar = 0;
  let listsWithActionsDropdown = 0;
  let listsWithDataTable = 0;

  const modalFiles = [];
  let modalsWithEditDialog = 0;
  let modalsWithNumberedSections = 0;
  let modalsWithMasterDetail = 0;
  let modalsWithTabs = 0;
  let modalsWithRhfZod = 0;

  for (const filePath of tsxFiles) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const relPath = path.relative(WORKSPACE_DIR, filePath).replace(/\\/g, '/');
    const baseName = path.basename(filePath);

    const isList = /table|list|datatable|grid/i.test(baseName) || content.includes('<Table') || content.includes('<DataTable');
    if (isList && !baseName.startsWith('ui-') && !filePath.includes('/ui/')) {
      listFiles.push(relPath);
      if (content.includes('DataTable')) listsWithDataTable++;
      if (/pagination|page|pagesize|totalpages|nextpage|prevpage|DataTable/i.test(content)) listsWithPagination++;
      if ((/search|filter|busc|filtro|filterColumn/i.test(content)) && (content.includes('<Input') || content.includes('DataTable'))) listsWithFilterBar++;
      if (/dropdownmenu|morevertical|morehorizontal|row-actions/i.test(content)) listsWithActionsDropdown++;
    }

    const isModal = /modal|dialog|form|manage/i.test(baseName) || content.includes('<DialogContent') || content.includes('<EditDialog');
    if (isModal && !filePath.includes('/ui/')) {
      modalFiles.push(relPath);
      if (content.includes('EditDialog') || content.includes('FormEditDialog')) modalsWithEditDialog++;
      if (/1\.\s+[A-ZÁÉÍÓÚ]|FormSectionCard|FormEditContainer/.test(content)) modalsWithNumberedSections++;
      if (content.includes('MasterDetailLayout')) modalsWithMasterDetail++;
      if (content.includes('<Tabs') || content.includes('FormTabsContainer')) modalsWithTabs++;
      if (/useForm|zodResolver|z\.object/i.test(content)) modalsWithRhfZod++;
    }
  }

  const totalLists = listFiles.length || 1;
  const totalModals = modalFiles.length || 1;

  const profile = {
    projectName: path.basename(WORKSPACE_DIR),
    lastAnalyzedAt: new Date().toISOString(),
    thresholdPercentage: threshold,
    codeOrganization: {
      framework: 'Next.js 15 / React 19',
      architecturePattern: '4-Layer Architecture (Types -> Services -> Hooks/Queries -> Components)',
      sharedComponentsRoot: 'src/components/dashboard/shared',
    },
    canonicalComponents: {
      editDialog: 'src/components/dashboard/shared/EditDialog.tsx',
      editDialogFooter: 'src/components/dashboard/shared/EditDialogFooter.tsx',
      formEditDialog: 'src/components/dashboard/shared/FormEditDialog.tsx',
      formTabsContainer: 'src/components/dashboard/shared/FormTabsContainer.tsx',
      masterDetailLayout: 'src/components/dashboard/shared/MasterDetailLayout.tsx',
      masterDetailItemCard: 'src/components/dashboard/shared/MasterDetailItemCard.tsx',
      standardMessageDialog: 'src/components/dashboard/shared/StandardMessageDialog.tsx',
      dataTable: 'src/components/ui/data-table.tsx',
    },
    goldenReferenceImplementations: {
      numberedSectionsForm: 'src/components/dashboard/inventory/AddTransferForm.tsx',
      tabsForm: 'src/components/dashboard/customers/AddCustomerForm.tsx',
      masterDetailSmallTable: 'src/components/dashboard/config/currency/ManageCurrencies.tsx',
      inlineErrorValidationModal: 'src/components/dashboard/config/users/UserConfigDialog.tsx',
      dataTableWith3DotsActions: [
        'src/components/dashboard/config/users/UserList.tsx',
        'src/components/dashboard/config/devices/InstalledDevicesList.tsx',
        'src/components/dashboard/inventory/WarehouseTransfers.tsx',
      ],
    },
    metrics: {
      totalComponentsScanned: tsxFiles.length,
      lists: {
        totalAnalyzed: listFiles.length,
        withDataTableCount: listsWithDataTable,
        withPaginationPct: Math.round((listsWithPagination / totalLists) * 100),
        withFilterBarPct: Math.round((listsWithFilterBar / totalLists) * 100),
        withActionsDropdownPct: Math.round((listsWithActionsDropdown / totalLists) * 100),
      },
      modalsAndForms: {
        totalAnalyzed: modalFiles.length,
        withEditDialogCount: modalsWithEditDialog,
        withNumberedSectionsCount: modalsWithNumberedSections,
        withMasterDetailCount: modalsWithMasterDetail,
        withTabsCount: modalsWithTabs,
        withRhfZodPct: Math.round((modalsWithRhfZod / totalModals) * 100),
      },
    },
  };

  if (!fs.existsSync(REFERENCES_DIR)) {
    fs.mkdirSync(REFERENCES_DIR, { recursive: true });
  }

  fs.writeFileSync(PROFILE_FILE, JSON.stringify(profile, null, 2), 'utf-8');
  generateReportMarkdown(profile);
  return profile;
}

function generateReportMarkdown(profile) {
  const lines = [
    '# 🧬 Perfil Consolidado del ADN de Programación y Componentes Estándar (AIPOS)',
    '',
    `> **Proyecto:** \`${profile.projectName}\`  `,
    `> **Última consolidación:** ${profile.lastAnalyzedAt}  `,
    `> **Carpeta de Componentes Compartidos:** \`${profile.codeOrganization.sharedComponentsRoot}\``,
    '',
    '---',
    '',
    '## 🏛️ Los 6 Pilares del ADN Visual y Estructural',
    '',
    '1. **Modales Principales y de Consulta/Edición (`EditDialog` + `EditDialogFooter`):**',
    `   - Componente: \`${profile.canonicalComponents.editDialog}\``,
    '   - Footer opcional con borde superior `border-t border-primary` y botones inyectados por propiedades (`footerProps`, `footerButtons` o `footer`).',
    '2. **Formularios en Secciones Enumeradas (`FormEditDialog` / `FormSectionCard`):**',
    `   - Componente: \`${profile.canonicalComponents.formEditDialog}\` (Ref: \`${profile.goldenReferenceImplementations.numberedSectionsForm}\`)`,
    '   - Contenedor tipo `Card` dividido en sub-cards numeradas (`1. ...`, `2. ...`) con cabecera `bg-muted` e ícono `text-primary`.',
    '3. **Sistema de Pestañas (`FormTabsContainer`):**',
    `   - Componente: \`${profile.canonicalComponents.formTabsContainer}\` (Ref: \`${profile.goldenReferenceImplementations.tabsForm}\`)`,
    '   - `TabsList` numerado (`1. Identificación`, `2. Contacto...`) donde el interior de cada `TabsContent` usa `FormEditContainer` (`FormEditDialog`).',
    '4. **Tablas Pequeñas / Catálogos (`MasterDetailLayout`):**',
    `   - Componente: \`${profile.canonicalComponents.masterDetailLayout}\` (Ref: \`${profile.goldenReferenceImplementations.masterDetailSmallTable}\`)`,
    '   - Lista maestra izquierda con buscador/filtros y tarjetas `MasterDetailItemCard` + panel detalle derecho con secciones numeradas.',
    '5. **Listas de Registros (`DataTable` + Paginación + Filtros + 3 Puntos):**',
    `   - Componente: \`${profile.canonicalComponents.dataTable}\``,
    '   - Paginación obligatoria, barra de filtros superior y columna final de acciones con menú desplegable de 3 puntos (`MoreVertical` / `DropdownMenu`).',
    '6. **Mensajería y Notificaciones de Solo Lectura (`StandardMessageDialog`):**',
    `   - Componente: \`${profile.canonicalComponents.standardMessageDialog}\``,
    '   - Uso obligatorio para notificaciones, avisos e información de modales que no modifican tablas.',
    '',
  ];

  fs.writeFileSync(REPORT_FILE, lines.join('\n'), 'utf-8');
}

export function lockStandards() {
  const profile = scanProjectDna();
  if (!fs.existsSync(RULES_DIR)) {
    fs.mkdirSync(RULES_DIR, { recursive: true });
  }

  const ruleContent = `# 🏛️ REGLA OFICIAL DEL PROYECTO: ESTÁNDARES DEL ADN Y SISTEMA DE COMPONENTES (AIPOS)

> **Regla Activa Generada y Consolidada por \`project-dna-pattern-learner\`**  
> **Fecha de Consolidación:** ${new Date().toISOString()}  
> **Ámbito:** Obligatorio para todos los agentes y sub-agentes (\`@Lider\`, \`@Analista_Specs\`, \`@Dev_React\`, \`@Dev_Node\`, \`@QA_Revisor\`).

---

## 📌 DIRECTIVA MANDATORIA ABSOLUTA
Todo modal, formulario, sistema de pestañas, tabla maestra-detalle, listado de registros o diálogo de notificación que se cree o modifique en el proyecto **DEBE utilizar obligatoriamente los componentes estandarizados de \`src/components/dashboard/shared/\` y \`src/components/ui/data-table.tsx\`**. Queda terminantemente prohibido construir modales o tablas improvisadas desde cero.

---

## 1. 🪟 MODALES DE IMPORTANCIA, CONSULTA A BD Y EDICIÓN (\`EditDialog\` + \`EditDialogFooter\`)
- **Componente Obligatorio:** \`src/components/dashboard/shared/EditDialog.tsx\` y \`EditDialogFooter.tsx\`.
- **Reglas de Implementación:**
  1. Todo modal de gran importancia, contenedor de información consultada en base de datos o edición/modificación de datos debe montarse sobre \`<EditDialog>\`.
  2. **Footer con Borde Primario:** Cuando el modal lleva pie de página (\`footer\`, \`footerProps\` o \`footerButtons\`), \`EditDialog\` aplica automáticamente \`border-t border-primary bg-muted/20\` (border top primary 1px).
  3. **Footer Opcional y Botones por Props:** En modales puramente de consulta donde no se requiera pie, se omite el footer o se pasa \`hideFooter={true}\`. Cuando se requieran botones, deben enviarse a través de las propiedades del componente (\`footerProps={{ formId, isPending, isEdit, onCancel }}\` o \`footerButtons={<>...</>}\`).

---

## 2. 📝 FORMULARIOS EN SECCIONES ENUMERADAS (\`FormEditDialog\` / \`FormEditContainer\` / \`FormSectionCard\`)
- **Componente Obligatorio:** \`src/components/dashboard/shared/FormEditDialog.tsx\`.
- **Referencia Canónica (Golden Reference):** Modal de *Nuevo Traslado de Almacenes* (\`src/components/dashboard/inventory/AddTransferForm.tsx\`).
- **Reglas de Implementación:**
  1. La mayoría de los formularios de creación o edición de datos deben implementarse usando \`<FormEditDialog>\` (o \`<FormEditContainer>\` con \`<FormSectionCard>\`).
  2. El formulario se estructura dentro de un contenedor tipo \`Card\` dividido en **sub-cards de secciones enumeradas** (\`1. Datos Generales\`, \`2. Configuración / Detalles\`, etc.).
  3. Cada sección lleva encabezado \`bg-muted border-b border-border/40\`, ícono con \`text-primary\` y numeración secuencial clara.
  4. Validación estricta con \`react-hook-form\` + \`zod\` y proyección de errores del servidor directo al input mediante \`form.setError(field, { type: 'server', message })\`.

---

## 3. 🗂️ SISTEMA DE PESTAÑAS ESTÁNDAR (\`FormTabsContainer\`)
- **Componente Obligatorio:** \`src/components/dashboard/shared/FormTabsContainer.tsx\`.
- **Referencia Canónica (Golden Reference):** Pestañas en *Crear / Editar Cliente* (\`src/components/dashboard/customers/AddCustomerForm.tsx\`).
- **Reglas de Implementación:**
  1. Cuando un formulario o módulo requiera dividirse en pestañas (Tabs), se debe utilizar \`<FormTabsContainer>\`.
  2. El \`TabsList\` mantiene el estilo \`grid w-full bg-muted p-1 rounded-none h-11 gap-1\` con triggers numerados e ícono (\`1. Identificación\`, \`2. Contacto\`, \`3. Crédito\`) y estado activo \`data-[state=active]:bg-primary data-[state=active]:text-primary-foreground\`.
  3. **Regla de Oro de Contenido de Pestaña:** El contenedor interno de cada pestaña (\`TabsContent\`) debe ser siempre un \`<FormEditContainer>\` con secciones enumeradas (\`<FormSectionCard>\`), manteniendo exactitud visual con \`FormEditDialog\`.

---

## 4. ⚖️ TABLAS CON POCOS REGISTROS / CATÁLOGOS (\`MasterDetailLayout\` + \`MasterDetailItemCard\`)
- **Componente Obligatorio:** \`src/components/dashboard/shared/MasterDetailLayout.tsx\` y \`MasterDetailItemCard.tsx\`.
- **Referencia Canónica (Golden Reference):** Modal de *Monedas y Divisas* (\`src/components/dashboard/config/currency/ManageCurrencies.tsx\`).
- **Reglas de Implementación:**
  1. Para tablas o catálogos de configuración con pocos registros (monedas, tasas de impuesto, unidades de medida, cajas, almacenes, etc.), usar siempre el patrón **Maestro-Detalle** (\`<MasterDetailLayout>\`).
  2. **Panel Izquierdo (Master):** Buscador rápido, fila de filtros contraíble, botón de agregar nuevo y lista de tarjetas \`<MasterDetailItemCard>\`.
  3. **Panel Derecho (Detail):** Formulario de edición estructurado en tarjetas de secciones enumeradas (\`1. Datos...\`, \`2. Configuración...\`).

---

## 5. 📋 LISTAS DE REGISTROS MASIVAS (\`DataTable\` + Paginación + Barra de Filtros + 3 Puntos)
- **Componente Obligatorio:** \`src/components/ui/data-table.tsx\` (\`DataTable\`).
- **Referencias Canónicas (Golden References):**
  - \`src/components/dashboard/config/users/UserList.tsx\`
  - \`src/components/dashboard/config/devices/InstalledDevicesList.tsx\`
  - \`src/components/dashboard/inventory/WarehouseTransfers.tsx\`
- **Reglas de Implementación (Estandarizado para TODO el sistema):**
  1. Toda lista de registros debe usar \`DataTable\` con **paginación** integrada y **barra superior de filtros/búsqueda**.
  2. **Columna de Acciones con 3 Puntos:** La última columna de la tabla debe agrupar las acciones del registro dentro de un menú desplegable vertical de 3 puntos (\`MoreVertical\` + \`DropdownMenu\` / \`DropdownMenuContent\` / \`DropdownMenuItem\`).

---

## 6. 🔔 MENSAJERÍA, NOTIFICACIONES E INFORMACIÓN DE SOLO LECTURA (\`StandardMessageDialog\`)
- **Componente Obligatorio:** \`src/components/dashboard/shared/StandardMessageDialog.tsx\`.
- **Reglas de Implementación:**
  1. Para notificaciones, avisos del sistema, confirmaciones informativas o modales que **NO realizan modificación de información de tablas**, se debe utilizar \`<StandardMessageDialog>\`.
  2. Soporta variantes semánticas (\`info\`, \`notification\`, \`success\`, \`warning\`, \`error\`), tarjeta interna destacada con ícono, cuerpo informativo y pie con \`border-t border-primary\` y botones configurables por propiedades (\`primaryAction\`, \`secondaryAction\`, \`footerButtons\`, \`hideFooter\`).
`;

  fs.writeFileSync(RULE_TARGET, ruleContent, 'utf-8');
  return { success: true, rulePath: RULE_TARGET };
}

const args = process.argv.slice(2);
if (args.includes('--scan')) {
  const prof = scanProjectDna();
  console.log(`✅ ADN escaneado: ${prof.metrics.totalComponentsScanned} componentes analizados.`);
} else if (args.includes('--lock-standards')) {
  const res = lockStandards();
  console.log(`✅ ADN consolidado y fijado en: ${res.rulePath}`);
}
