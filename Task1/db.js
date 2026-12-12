// SQLite ke liye better-sqlite3 library (synchronous hai, await ki zaroorat nahi)
const database = require("better-sqlite3");

// DB file ka path .env se aata hai (DB_PATH). Nahi mila to default file use hogi.
// Tests mein DB_PATH = ":memory:" set hota hai, to temporary RAM database banta hai.
const db = new database(process.env.DB_PATH || "task_assignment.db");

// SQLite mein foreign key rules default OFF hote hain, isliye yahan ON kiye.
// Ab tasks.assignedTo mein sirf wahi user id aa sakti hai jo users table mein ho.
db.pragma("foreign_keys=ON");

// Dono tables ek hi string mein banaye. IF NOT EXISTS se dobara chalane par error nahi aata.
// tasks: assignedTo NULL ho to task free hai, warna users(id) se match karni chahiye.
// users: isassigned 1 ho to user ke paas task hai, 0 ho to free (CHECK se sirf 0/1 allowed).
db.exec(
    `CREATE TABLE IF NOT EXISTS tasks(
        id         INTEGER  PRIMARY KEY,
        title      TEXT     NOT NULL,
        priority   TEXT     NOT NULL,
        status     TEXT     NOT NULL    DEFAULT 'pending',
        assignedTo INTEGER  REFERENCES  users(id)
    );

    CREATE TABLE IF NOT EXISTS users (
        id         INTEGER  PRIMARY KEY,
        name       TEXT     NOT NULL,
        email      TEXT     NOT NULL,
        role       TEXT     NOT NULL,
        isassigned INTEGER  NOT NULL DEFAULT 0 CHECK (isassigned IN(0,1))
    );`
);

// db ko export kiya, taaki app.js, seed script aur tests use kar sakein
module.exports = db;