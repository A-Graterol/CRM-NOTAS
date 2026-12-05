# CRM Notas

Gestor de notas y seguimiento personal/técnico desarrollado con **Node.js, Express, SQLite** y **HTML5/CSS3/JS**, con soporte para **tema Cyber Dark / Claro**, búsqueda instantánea, prioridades y exportación en **JSON / Markdown**.

---

## Características

- **CRUD completo sobre SQLite** con creación automática de esquema (`notes`) y validaciones `404`/`400`.
- **Búsqueda en tiempo real (`?q=`)** por contenido o categoría y ordenamiento automático por notas importantes.
- **Exportación directa** a **JSON** (`/api/notes/export?format=json`) y **Markdown** (`/api/notes/export?format=md`).
- **Atajos de productividad:** `Ctrl + Enter` para guardar rápido y botón de copiado al portapapeles en cada tarjeta.
- **Tema dual persistente** (Oscuro / Claro) guardado en `localStorage`.

---

## Instalación y Uso

```bash
git clone https://github.com/A-Graterol/CRM-NOTAS.git
cd CRM-NOTAS/backend
npm install
npm start
```

Luego abre `http://localhost:5000` en tu navegador (Express sirve automáticamente el frontend estático).

---

## Licencia

MIT
