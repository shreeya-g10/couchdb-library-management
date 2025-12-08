const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

// 1. IMPORT NANO (Use Uppercase 'Nano' here)
const Nano = require('nano'); 

// 2. CONNECT TO COUCHDB (Use lowercase 'nano' here)
// I have put in your password 'library123' based on your error log
const nano = Nano('http://admin:library123@127.0.0.1:5984'); 
const db = nano.db.use('library_db'); 

const app = express();
app.use(cors());
app.use(bodyParser.json());

// 3. SERVE STATIC FILES
app.use(express.static(path.join(__dirname, 'public')));

// --- API ROUTES ---

// GET BOOKS
app.get('/api/books', async (req, res) => {
  try {
    const response = await db.list({ include_docs: true });
    const books = response.rows.map(row => row.doc);
    res.json(books);
  } catch (err) {
    console.error("GET Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ADD BOOK
app.post('/api/books', async (req, res) => {
  try {
    const response = await db.insert(req.body);
    res.json(response);
  } catch (err) {
    console.error("ADD Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// UPDATE BOOK
app.put('/api/books/:id', async (req, res) => {
  try {
    const docToUpdate = { _id: req.params.id, ...req.body };
    const response = await db.insert(docToUpdate);
    res.json(response);
  } catch (err) {
    console.error("UPDATE Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE BOOK
app.delete('/api/books/:id', async (req, res) => {
  try {
    const response = await db.destroy(req.params.id, req.query.rev);
    res.json(response);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SERVE HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});