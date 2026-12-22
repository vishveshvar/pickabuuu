const fs = require('fs');

const schema = fs.readFileSync('./schema.sql', 'utf8');

// Remove comments and empty lines
const cleanSchema = schema
  .split('\n')
  .filter(line => !line.trim().startsWith('--'))
  .join('\n');

const queries = [];
const tableRegex = /CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\) ENGINE/g;

let match;
while ((match = tableRegex.exec(cleanSchema)) !== null) {
  const tableName = match[1];
  const tableBody = match[2];
  
  // Create table query
  const createTableQuery = `CREATE TABLE IF NOT EXISTS ${tableName} (${tableBody.trim()}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;
  // Clean up formatting
  queries.push(createTableQuery.replace(/\s+/g, ' '));
  
  // Extract columns
  const lines = tableBody.split('\n');
  for (let line of lines) {
    line = line.trim();
    if (!line) continue;
    if (line.startsWith('UNIQUE KEY') || line.startsWith('KEY') || line.startsWith('FOREIGN KEY') || line.startsWith('PRIMARY KEY')) continue;
    
    // Some lines have commas at the end
    if (line.endsWith(',')) line = line.slice(0, -1);
    
    // Example line: id CHAR(36) NOT NULL PRIMARY KEY
    const parts = line.split(/\s+/);
    if (parts.length >= 2) {
      const colName = parts[0];
      const colDef = parts.slice(1).join(' ');
      
      const alterQuery = `ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`;
      queries.push(alterQuery);
    }
  }
}

fs.writeFileSync('./full_migration_queries.json', JSON.stringify(queries, null, 2));
console.log(`Generated ${queries.length} queries.`);
