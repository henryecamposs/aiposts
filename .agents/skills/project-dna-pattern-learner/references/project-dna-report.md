# 🧬 Perfil Consolidado del ADN de Programación y Componentes Estándar (AIPOS)

> **Proyecto:** `AIPOS`  
> **Última consolidación:** 2026-10-31T07:53:12.089Z  
> **Carpeta de Componentes Compartidos:** `src/components/dashboard/shared`

---

## 🏛️ Los 6 Pilares del ADN Visual y Estructural

1. **Modales Principales y de Consulta/Edición (`EditDialog` + `EditDialogFooter`):**
   - Componente: `src/components/dashboard/shared/EditDialog.tsx`
   - Footer opcional con borde superior `border-t border-primary` y botones inyectados por propiedades (`footerProps`, `footerButtons` o `footer`).
2. **Formularios en Secciones Enumeradas (`FormEditDialog` / `FormSectionCard`):**
   - Componente: `src/components/dashboard/shared/FormEditDialog.tsx` (Ref: `src/components/dashboard/inventory/AddTransferForm.tsx`)
   - Contenedor tipo `Card` dividido en sub-cards numeradas (`1. ...`, `2. ...`) con cabecera `bg-muted` e ícono `text-primary`.
3. **Sistema de Pestañas (`FormTabsContainer`):**
   - Componente: `src/components/dashboard/shared/FormTabsContainer.tsx` (Ref: `src/components/dashboard/customers/AddCustomerForm.tsx`)
   - `TabsList` numerado (`1. Identificación`, `2. Contacto...`) donde el interior de cada `TabsContent` usa `FormEditContainer` (`FormEditDialog`).
4. **Tablas Pequeñas / Catálogos (`MasterDetailLayout`):**
   - Componente: `src/components/dashboard/shared/MasterDetailLayout.tsx` (Ref: `src/components/dashboard/config/currency/ManageCurrencies.tsx`)
   - Lista maestra izquierda con buscador/filtros y tarjetas `MasterDetailItemCard` + panel detalle derecho con secciones numeradas.
5. **Listas de Registros (`DataTable` + Paginación + Filtros + 3 Puntos):**
   - Componente: `src/components/ui/data-table.tsx`
   - Paginación obligatoria, barra de filtros superior y columna final de acciones con menú desplegable de 3 puntos (`MoreVertical` / `DropdownMenu`).
6. **Mensajería y Notificaciones de Solo Lectura (`StandardMessageDialog`):**
   - Componente: `src/components/dashboard/shared/StandardMessageDialog.tsx`
   - Uso obligatorio para notificaciones, avisos e información de modales que no modifican tablas.
