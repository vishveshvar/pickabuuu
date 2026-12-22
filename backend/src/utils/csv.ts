export function jsonToCsv(data: Record<string, any>[]): string {
  if (!data || data.length === 0) return "";
  
  // Extract headers
  const headers = Object.keys(data[0]);
  
  // Escape a string for CSV
  const escapeCsvValue = (value: any): string => {
    if (value === null || value === undefined) return "";
    let str = String(value);
    // If string contains comma, newline, or double quote, wrap in double quotes and escape inner quotes
    if (str.includes(',') || str.includes('\n') || str.includes('\r') || str.includes('"')) {
      str = `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerRow = headers.map(escapeCsvValue).join(",");
  
  const dataRows = data.map(row => {
    return headers.map(header => escapeCsvValue(row[header])).join(",");
  });
  
  return [headerRow, ...dataRows].join("\n");
}
