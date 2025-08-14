import path from "node:path";
import { fileURLToPath } from "url";
import { DatabaseSync } from "node:sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.resolve(__dirname, "../db/contacts.db");

export function dbSetup(phoneNumber = "11912345678", name = "Alex Bispo") {
  // Initialize SQLite database
  const db = new DatabaseSync(DB_PATH);
  console.log(`Setting up database at: ${DB_PATH}`);

  db.exec(`CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone_number TEXT UNIQUE,
    name TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  db.exec(`CREATE TABLE IF NOT EXISTS bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contact_id INTEGER,
    description TEXT,
    amount REAL,
    due_date DATE,
    recurrent INTEGER DEFAULT 1, 
    paid INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (contact_id) REFERENCES contacts(id)
  )`);

  db.exec(`CREATE TABLE IF NOT EXISTS historico_chat (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);

  const insert = db.prepare(
    "INSERT OR IGNORE INTO contacts (phone_number, name) VALUES (?, ?)"
  );

  insert.run(phoneNumber, name);

  db.close();

  console.log("Database setup complete.");
}

export function saveContact(phonenumber, name) {
  const db = new DatabaseSync(DB_PATH);
  const insert = db.prepare(
    "INSERT INTO contacts (phone_number, name) VALUES (?, ?)"
  );

  insert.run(phonenumber, name);

  db.close();
}

export function findContactByPhoneNumber(phoneNumber) {
  const db = new DatabaseSync(DB_PATH);

  const sql = db.prepare("SELECT * FROM contacts WHERE phone_number = ?");

  return sql.get(phoneNumber);
}

export function saveBill(contactId, description, amount, dueDate) {
  const db = new DatabaseSync(DB_PATH);
  const insert = db.prepare(`
    INSERT INTO bills (
      contact_id,
      description,
      amount,
      due_date
    ) VALUES (?, ?, ?, ?)
  `);

  insert.run(contactId, description, amount, dueDate);

  db.close();
}

export function findAllBills() {
  const db = new DatabaseSync(DB_PATH);

  const sql = db.prepare("SELECT * FROM bills");

  return sql.all();
}

export function findPendingBills() {
  const db = new DatabaseSync(DB_PATH);

  const sql = db.prepare("SELECT * FROM bills WHERE paid = 0");

  return sql.all();
}

export function findBillById(id) {
  const db = new DatabaseSync(DB_PATH);

  const sql = db.prepare("SELECT * FROM bills WHERE id = ?");

  return sql.get(id);
}

export function findBillCurrentMonth() {
  const db = new DatabaseSync(DB_PATH);

  const sql = db.prepare(`
    SELECT 
      * 
    FROM bills WHERE strftime('%Y-%m', due_date) = strftime('%Y-%m', 'now')`);

  return sql.all();
}

export function markBillAsPaid(id) {
  const db = new DatabaseSync(DB_PATH);

  const sql = db.prepare("SELECT * FROM bills WHERE id = ?");
  const bill = sql.get(id);

  if (!bill) {
    return false;
  }

  const update = db.prepare("UPDATE bills SET paid = 1 WHERE id = ?");

  update.run(bill.id);

  db.close();
  return true;
}

// implementação simples (Sliding Window) memory

export function saveMessage(sessionId, role, content) {
  const db = new DatabaseSync(DB_PATH);

  const stmt = db.prepare(
    "INSERT INTO historico_chat (session_id, role, content) VALUES (?, ?, ?)"
  );
  stmt.run(sessionId, role, content);
  console.log(
    `[Memória]: Mensagem de '${role}' salva para a sessão ${sessionId}.`
  );

  db.close();
}

export function getHistory(sessionId) {
  const db = new DatabaseSync(DB_PATH);

  const WINDOW_SIZE = 10;
  console.log(
    `[Memória]: Buscando histórico para sessão ${sessionId} com janela de ${WINDOW_SIZE} mensagens.`
  );
  const stmt = db.prepare(
    "SELECT role, content FROM historico_chat WHERE session_id = ? ORDER BY timestamp DESC LIMIT ?"
  );

  const messages = stmt.all(sessionId, WINDOW_SIZE);
  db.close();

  // A query retorna as mensagens da mais nova para a mais antiga,
  // então precisamos inverter o array para manter a ordem cronológica correta para a API.

  return messages.reverse();
}

// module.exports = {
//   dbSetup,
//   saveContact,
//   findContactByPhoneNumber,
//   saveBill,
//   findPendingBills,
//   markBillAsPaid,
//   findBillById,
//   saveMessage,
//   getHistory
// };
