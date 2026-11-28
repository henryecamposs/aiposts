---
title: ⚡ Estrategias Avanzadas y Patrones
project: AIPosts
tags: [estrategias, zustand, react-query, rendimiento, animación, optimización]
type: optimización
---

# ⚡ Estrategias Avanzadas, Funciones Especiales y Rendimiento

## 📌 Gestión de Estado y Comportamiento (.brain/knowledge/state_and_behavior.md)
Gestión de estado e interacciones.

---

## 🚀 Estrategias Tecnológicas y Funciones Especiales

### 1. Gestión de Caché e Invalidation Strategies (TanStack React Query v5)
- **Invalidación Selectiva**: Las mutaciones de apuestas (`usePlaceBet`) y transacciones (`useCreateTransaction`) invocan la invalidación de claves de consulta (`wallet-balance`, `transactions-list`) para actualización instantánea sin recarga de página.
- **Stale Time Optimizado**: Se configuran tiempos de expiración diferenciados entre el catálogo de juegos (estático/duradero) y el saldo del usuario (dinámico/reactivo).

### 2. Actualizaciones Optimistas (Optimistic UI Updates)
- Cuando el usuario realiza una jugada o registro de transacción, el estado de Zustand refrena visualmente el saldo antes de confirmar el payload en la base de datos, eliminando la latencia percibida.

### 3. Rendimiento en Listado de Assets con FlashList
- Uso de `@shopify/flash-list` en lugar de `FlatList` estándar para renderizar catálogos de juegos y tablas transaccionales masivas sin caídas de framerate en dispositivos móviles ni en Web.

### 4. Animaciones de Alta Fidelidad y Micro-interacciones
- **React Native Reanimated 4**: Animaciones procesadas a nivel nativo en el UI Thread sin saturar el JS Bridge.
- **NativeWind v4 + Tailwind CSS**: Estilos compilados con utilidades CSS óptimas, garantizando una estética oscura premium sin sobrecarga de runtime.

### 5. Optimización Head & SEO Dinámico
- Integración de `react-helmet-async` para actualizar etiquetas OpenGraph, títulos y descripciones de meta dinámicamente según la vista activa.

---
## 🤖 Análisis de la IA: Patrones de Rendimiento
* **Evaluación de Fluidez**: La integración de FlashList y React Native Reanimated coloca la aplicación en el estándar de apps nativas de alta gama.
* **Sincronización Realtime**: Se recomienda estrechar la integración entre WebSockets de Supabase y las invalidaciones de React Query para asegurar consistencia del balance ante eventos concurrentes.

---
## 🔗 Referencias Relacionadas
[[000 - 🚀 AIPosts - Visión General|🚀 Visión General]]
