const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "..", "data");

function ensureTableFile(tableName) {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const filePath = path.join(dataDir, `${tableName}.json`);

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, "[]", "utf8");
  }

  return filePath;
}

function readTable(tableName) {
  const filePath = ensureTableFile(tableName);
  const content = fs.readFileSync(filePath, "utf8").trim();

  if (!content) {
    return [];
  }

  return JSON.parse(content);
}

function writeTable(tableName, rows) {
  const filePath = ensureTableFile(tableName);
  fs.writeFileSync(filePath, JSON.stringify(rows, null, 2), "utf8");
}

function createJsonTable(tableName) {
  return {
    findAll() {
      return readTable(tableName);
    },

    findOne(predicate) {
      return readTable(tableName).find(predicate);
    },

    insert(row) {
      const rows = readTable(tableName);
      rows.push(row);
      writeTable(tableName, rows);
      return row;
    },

    replaceAll(rows) {
      writeTable(tableName, rows);
    },
  };
}

module.exports = {
  createJsonTable,
};
