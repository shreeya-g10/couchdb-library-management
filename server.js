const express = require("express");
const cors = require("cors");
const nano = require("nano");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const couch = nano("http://admin:library123@127.0.0.1:5984");
const db = couch.db.use("library_db");

// ================= TEST =================
app.get("/api", (req, res) => {
  res.json({ message: "Library API working" });
});

// ================= GET ALL BOOKS =================
app.get("/api/books", async (req, res) => {
  try {
    const result = await db.list({ include_docs: true });

    const books = result.rows
      .filter(row => row.doc && row.doc.type === "book")
      .map(row => ({
        ...row.doc,
        status: row.doc.status || "Available",
        issued_to: row.doc.issued_to || "-"
      }));

    res.json(books);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch books" });
  }
});

// ================= ADD BOOK =================
app.post("/api/books", async (req, res) => {
  try {
    const { book_id, title, author, category, status, issued_to } = req.body;

    // Prevent adding same Book ID if already exists and issued
    const existing = await db.list({ include_docs: true });
    const duplicate = existing.rows.find(r => r.doc.book_id === book_id);

    if (duplicate && duplicate.doc.status === "Issued") {
      return res.status(400).json({
        error: "This book is already issued to " + duplicate.doc.issued_to
      });
    }

    const doc = {
      type: "book",
      book_id,
      title,
      author,
      category,
      status: status || "Available",
      issued_to: status === "Issued" ? issued_to : null
    };

    const result = await db.insert(doc);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to add book" });
  }
});

// ================= UPDATE BOOK =================
app.put("/api/books/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const existing = await db.get(id);

    // BLOCK double issuing
    if (existing.status === "Issued" && req.body.status === "Issued") {
      return res.status(400).json({
        error: "Book already issued to: " + (existing.issued_to || "Unknown")
      });
    }

    const updated = {
      ...existing,
      book_id: req.body.book_id,
      title: req.body.title,
      author: req.body.author,
      category: req.body.category,
      status: req.body.status || "Available",
      issued_to: req.body.status === "Issued" ? req.body.issued_to : null
    };

    await db.insert(updated);
    res.json({ message: "Book updated" });
  } catch (err) {
    res.status(500).json({ error: "Update failed" });
  }
});

// ================= DELETE BOOK =================
app.delete("/api/books/:id", async (req, res) => {
  try {
    const doc = await db.get(req.params.id);
    await db.destroy(doc._id, doc._rev);
    res.json({ message: "Book deleted" });
  } catch (err) {
    res.status(500).json({ error: "Delete failed" });
  }
});

// ================= START =================
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
