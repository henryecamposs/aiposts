---
name: project-dna-pattern-learner
description: Analiza y aprende automáticamente el modo de programación, convenciones, arquitectura y estándares visuales del usuario en el proyecto. Detecta patrones recurrentes (>= 70%) en modales de referencia (EditDialog, FormEditDialog, FormTabsContainer, MasterDetailLayout, StandardMessageDialog), tablas/listas con DataTable, paginación, filtros y menú de 3 puntos, y genera reglas oficiales vinculantes (.agents/rules/project-dna-standards.md) para garantizar coherencia estética y estructural.
---

# 🧬 Project DNA Pattern Learner

Este skill opera como el **Auditor y Guardián del ADN de Desarrollo** de Antigravity.
Aprende continuamente de la forma en que el usuario estructura sus componentes, modales, formularios en secciones enumeradas, pestañas (tabs), tablas maestro-detalle, listas con `DataTable` y modales de mensajería para fijarlos como estándares obligatorios del proyecto.

---

## 🏛️ Los 6 Pilares Estandarizados del ADN (AIPOS)

1. **Modales Principales y de Consulta/Edición (`EditDialog` + `EditDialogFooter`):**
   - Componente: `src/components/dashboard/shared/EditDialog.tsx`.
   - Footer con borde superior primario (`border-t border-primary`), opcional (`hideFooter`) y soporte de botones enviados por propiedades (`footerProps`, `footerButtons`, `footer`).
2. **Formularios en Secciones Enumeradas (`FormEditDialog` / `FormEditContainer` / `FormSectionCard`):**
   - Componente: `src/components/dashboard/shared/FormEditDialog.tsx`.
   - Referencia Golden: *Nuevo Traslado de Almacenes* (`src/components/dashboard/inventory/AddTransferForm.tsx`).
   - Contenedor tipo `Card` dividido en sub-cards de secciones enumeradas (`1. Datos...`, `2. Selección...`) con cabecera `bg-muted border-b border-border/40` e icono `text-primary`.
3. **Sistema de Pestañas (`FormTabsContainer`):**
   - Componente: `src/components/dashboard/shared/FormTabsContainer.tsx`.
   - Referencia Golden: *Crear Cliente* (`src/components/dashboard/customers/AddCustomerForm.tsx`).
   - `TabsList` numerado donde el contenedor interno de cada pestaña (`TabsContent`) es un `FormEditContainer` con secciones enumeradas como `FormEditDialog`.
4. **Tablas con Pocos Registros / Catálogos (`MasterDetailLayout` + `MasterDetailItemCard`):**
   - Componente: `src/components/dashboard/shared/MasterDetailLayout.tsx`.
   - Referencia Golden: *Monedas y Divisas* (`src/components/dashboard/config/currency/ManageCurrencies.tsx`).
5. **Listas de Registros (`DataTable`):**
   - Componente: `src/components/ui/data-table.tsx`.
   - Uso obligatorio de `DataTable` con paginación, barra superior de filtros y columna final de acciones con menú desplegable de 3 puntos (`MoreVertical` / `DropdownMenu`).
6. **Mensajería y Notificaciones de Solo Lectura (`StandardMessageDialog`):**
   - Componente: `src/components/dashboard/shared/StandardMessageDialog.tsx`.
   - Uso obligatorio para notificaciones, avisos e información de modales que no modifican información de tablas.

---

## 🛠️ Comandos CLI Disponibles

```bash
# 1. Escanear el ADN del proyecto actual y medir porcentajes de adopción
node .agents/skills/project-dna-pattern-learner/scripts/dna-pattern-analyzer.mjs --scan

# 2. Fijar y consolidar los patrones detectados como Regla Oficial del Proyecto (.agents/rules/project-dna-standards.md)
node .agents/skills/project-dna-pattern-learner/scripts/dna-pattern-analyzer.mjs --lock-standards
```
