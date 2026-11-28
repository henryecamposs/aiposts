# Guía de Referencia y Patrones de Clasificación para Gmail Maintenance

## 1. Patrones de Detección

### A. Facturas y Suscripciones (Bajo Riesgo de Eliminación Falsa)
- **Términos Clave:** `invoice`, `receipt`, `factura`, `recibo`, `payment`, `pago`, `pagos`, `billing`, `subscription`, `suscripción`, `renovación`, `renew`, `purchase confirmed`, `your order`, `pedido`, `estado de cuenta`.
- **Acción:** Etiquetar con `Facturas y Suscripciones` y retirar de `INBOX` (archivar).
- **Exclusión obligatoria:** Nunca enviar a Papelera correos que contengan estos términos aunque provengan de remitentes catalogados como promocionales (ej. compras en tiendas, recibos de Google Play o avisos de pago de Cloudflare).

### B. Bonos, Créditos y Beneficios
- **Términos Clave:** `bono`, `beneficio`, `cashback`, `reward`, `credits`, `crédito`, `créditos`, `free tier`, `gift`, `regalo`, `cupón`, `coupon`, `perks`, `código promocional`, `giveaway`, `sorteo`.
- **Acción:** Etiquetar con `Bonos y Beneficios` y archivar.

### C. Trabajo y Negocios Demostrados
- **Términos Clave:** `cotización`, `presupuesto`, `fiscal`, `software`, `sistema`, `visor`, `instalación`, `impresora`, `printer`, `equipos`, `licencia`, `soporte`, `cliente`, `precio`, `catálogo`, `memoria`, `cuenta #`.
- **Acción:** Etiquetar con `Trabajo` y archivar.

### D. Seguridad y Cuentas (Alta Prioridad)
- **Remitentes:** `no-reply@accounts.google.com`, `security@facebookmail.com`, `account-security-noreply@accountprotection.microsoft.com`, `noreply@github.com`, `support@railway.app`, etc.
- **Acción:** Etiquetar con `Seguridad y Cuentas` y **MANTENER en Recibidos** para atención inmediata del usuario.

### E. Listas Rápidas de Vaciar (Limpieza Fácil)
- `Limpieza Facil/Ofertas y Tiendas`: Tiendas de ropa, viajes, apuestas, cursos y marketing general.
- `Limpieza Facil/IA y Newsletters`: Novedades de SaaS, LLMs, blogs de tecnología, tips de programación.
- `Limpieza Facil/Ofertas de Trabajo`: Alertas masivas de Computrabajo, newsletters de empleo de LinkedIn.

---

## 2. Paleta Oficial de Colores para Etiquetas Gmail
Gmail solo acepta combinaciones específicas de colores hex para `backgroundColor` y `textColor`:
- Verde: `bg: #16a765, text: #ffffff`
- Naranja: `bg: #ffad46, text: #000000`
- Azul Principal: `bg: #4986e7, text: #ffffff`
- Azul Secundario: `bg: #4a86e8, text: #ffffff`
- Celeste/Pastel: `bg: #a4c2f4, text: #000000`
- Púrpura/Lavanda: `bg: #b99aff, text: #000000`
- Rojo Alerta: `bg: #fb4c2f, text: #ffffff`
- Gris Neutro: `bg: #cccccc, text: #000000`
- Gris Claro: `bg: #efefef, text: #000000`

---

## 3. Estructura Estándar de Grupos
```
├── Facturas y Suscripciones (Verde)
├── Bonos y Beneficios (Naranja)
├── Trabajo (Azul)
├── DevOps e Infra (Azul Claro)
│   └── /GitHub CI (Celeste)
├── Compras y Negocios (Púrpura)
├── Seguridad y Cuentas (Rojo)
├── Redes y Empleo
└── Limpieza Facil (Gris)
    ├── /Ofertas y Tiendas
    ├── /IA y Newsletters
    └── /Ofertas de Trabajo
```
