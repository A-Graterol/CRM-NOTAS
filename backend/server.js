const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Servir archivos estáticos desde la carpeta frontend
app.use(express.static(path.join(__dirname, '../frontend')));

const DB_PATH = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error conectando a la base de datos:', err);
    return;
  }
  console.log('Conectado a la base de datos SQLite');

  db.run(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      important BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

const handleDatabaseError = (err, res) => {
  console.error('Error en la base de datos:', err);
  res.status(500).json({ error: 'Error en la base de datos' });
};

// Obtener todas las notas con filtros opcionales (categoría, importancia, búsqueda)
app.get('/api/notes', (req, res) => {
  const { category, important, q } = req.query;
  const conditions = [];
  const params = [];

  if (category && category !== 'all') {
    conditions.push('category = ?');
    params.push(category);
  }

  if (important === 'true') {
    conditions.push('important = 1');
  }

  if (q && q.trim()) {
    conditions.push('(LOWER(content) LIKE ? OR LOWER(category) LIKE ?)');
    const pattern = `%${q.trim().toLowerCase()}%`;
    params.push(pattern, pattern);
  }

  let query = 'SELECT * FROM notes';
  if (conditions.length) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY important DESC, created_at DESC, id DESC';

  db.all(query, params, (err, rows) => {
    if (err) return handleDatabaseError(err, res);
    res.json(rows);
  });
});

// Exportar notas en JSON o Markdown
app.get('/api/notes/export', (req, res) => {
  const format = (req.query.format || 'json').toLowerCase();
  db.all('SELECT * FROM notes ORDER BY important DESC, created_at DESC', [], (err, rows) => {
    if (err) return handleDatabaseError(err, res);

    if (format === 'md' || format === 'markdown') {
      const lines = ['# CRM-NOTAS — Exportación\n'];
      for (const n of rows) {
        const star = n.important ? '⭐ ' : '';
        lines.push(`## ${star}[${n.category}] (#${n.id})\n${n.content}\n\n_Creada: ${n.created_at}_\n`);
      }
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="crm-notas.md"');
      return res.send(lines.join('\n'));
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="crm-notas.json"');
    return res.send(JSON.stringify(rows, null, 2));
  });
});

// Guardar una nueva nota
app.post('/api/notes', (req, res) => {
  const content = (req.body?.content || '').trim();
  const category = (req.body?.category || '').trim();

  if (!content || !category) {
    return res.status(400).json({ error: 'Faltan campos obligatorios: content y category' });
  }

  const query = 'INSERT INTO notes (content, category) VALUES (?, ?)';
  db.run(query, [content, category], function (err) {
    if (err) return handleDatabaseError(err, res);
    res.status(201).json({ id: this.lastID, content, category, important: 0 });
  });
});

// Editar una nota existente
app.put('/api/notes/:id', (req, res) => {
  const id = Number(req.params.id);
  const content = (req.body?.content || '').trim();
  const category = (req.body?.category || '').trim();

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }
  if (!content || !category) {
    return res.status(400).json({ error: 'Faltan campos obligatorios: content y category' });
  }

  const query = 'UPDATE notes SET content = ?, category = ? WHERE id = ?';
  db.run(query, [content, category, id], function (err) {
    if (err) return handleDatabaseError(err, res);
    if (this.changes === 0) return res.status(404).json({ error: 'Nota no encontrada' });
    res.json({ id, content, category });
  });
});

// Eliminar una nota
app.delete('/api/notes/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }

  const query = 'DELETE FROM notes WHERE id = ?';
  db.run(query, [id], function (err) {
    if (err) return handleDatabaseError(err, res);
    if (this.changes === 0) return res.status(404).json({ error: 'Nota no encontrada' });
    res.json({ message: 'Nota eliminada correctamente' });
  });
});

// Actualizar el campo 'important' de una nota
app.patch('/api/notes/:id/important', (req, res) => {
  const id = Number(req.params.id);
  const { important } = req.body || {};

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID inválido' });
  }
  if (typeof important !== 'boolean') {
    return res.status(400).json({ error: 'El campo important debe ser un booleano' });
  }

  const query = 'UPDATE notes SET important = ? WHERE id = ?';
  db.run(query, [important ? 1 : 0, id], function (err) {
    if (err) return handleDatabaseError(err, res);
    if (this.changes === 0) return res.status(404).json({ error: 'Nota no encontrada' });
    res.json({ id, important });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`CRM-NOTAS corriendo en http://localhost:${PORT}`);
});
