const { DatabaseSync } = require('node:sqlite');
const path = require('path');

// Initialize database in the backend folder
const dbPath = path.join(__dirname, 'productivity.db');
const db = new DatabaseSync(dbPath);

class Pool {
  constructor() {
    // Config ignored since we use SQLite
  }

  async query(sql, params = []) {
    // SQLite query compatibility mappings
    let translatedSql = sql
      .replace(/\$(\d+)/g, '?')
      .replace(/JSONB/gi, 'TEXT')
      .replace(/SERIAL PRIMARY KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
      .replace(/NOW\(\)/gi, "datetime('now')");

    // Detect if this is multiple table-creation/indexing scripts
    const isSetup = /CREATE\s+TABLE/i.test(translatedSql) && (translatedSql.match(/;/g) || []).length > 1;

    const safeParams = params.map(p => p === undefined ? null : p);

    try {
      if (isSetup) {
        db.exec(translatedSql);
        return { rows: [] };
      }

      const stmt = db.prepare(translatedSql);
      const isSelectOrReturning = /^\s*(select|with)/i.test(translatedSql) || /returning/i.test(translatedSql);

      if (isSelectOrReturning) {
        // Run and retrieve result rows
        const rows = stmt.all(...safeParams);
        return { rows };
      } else {
        // Just execute
        const result = stmt.run(...safeParams);
        return {
          rows: [],
          lastInsertRowid: result.lastInsertRowid,
          changes: result.changes
        };
      }
    } catch (err) {
      console.error('SQLite query error:', err);
      console.error('Original SQL:', sql);
      console.error('Translated SQL:', translatedSql);
      console.error('Params:', params);
      throw err;
    }
  }

  async connect() {
    return {
      query: this.query.bind(this),
      release: () => {}
    };
  }
}

module.exports = { Pool };
