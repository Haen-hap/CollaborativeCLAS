import assert from "node:assert/strict";
import test from "node:test";
import { createExcelWorkbook } from "./excelExport.js";

function readStoredZipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const entries = new Map();
  let offset = 0;

  while (view.getUint32(offset, true) === 0x04034b50) {
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const contentStart = nameStart + nameLength + extraLength;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    entries.set(name, decoder.decode(bytes.subarray(contentStart, contentStart + size)));
    offset = contentStart + size;
  }

  return entries;
}

test("creates a stored XLSX archive with the three analytics worksheets", () => {
  const workbook = createExcelWorkbook({
    summaryRows: [["Sesiones totales", 12]],
    competencyRows: [["Competencia", "Comprensión & lectura"]],
    zoneRows: [["Zona", "Panamá"]],
  });
  const entries = readStoredZipEntries(workbook);

  assert.deepEqual([...workbook.subarray(0, 4)], [0x50, 0x4b, 0x03, 0x04]);
  assert.match(entries.get("xl/workbook.xml"), /name="Resumen"/);
  assert.match(entries.get("xl/workbook.xml"), /name="Competencias"/);
  assert.match(entries.get("xl/workbook.xml"), /name="Zonas"/);
  assert.match(entries.get("xl/worksheets/sheet1.xml"), /Sesiones totales/);
  assert.match(entries.get("xl/worksheets/sheet2.xml"), /Comprensión &amp; lectura/);
  assert.match(entries.get("xl/worksheets/sheet3.xml"), /Panamá/);
});
