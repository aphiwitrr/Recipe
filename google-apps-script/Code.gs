const SHEET_ID = '1EJp_MZWGeQvZ0okpxRRu4DzGFwsQDlM8vgg812P0kEs';
const SHEET_NAME = 'Sheet1';

function doGet() {
  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return jsonOutput_([]);

  const headers = values[0];
  const rows = values.slice(1).map((row) => rowToRecipe_(headers, row));
  return jsonOutput_(rows.filter((row) => row.id));
}

function doPost(e) {
  const request = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  const action = String(request.action || 'create').toLowerCase();
  if (action === 'update') return updateRecipe_(request);
  if (action === 'delete') return deleteRecipe_(request);

  const payload = request.payload || request;
  const sheet = getSheet_();
  const now = new Date().toISOString();
  const id = Utilities.getUuid();

  sheet.appendRow([
    id,
    payload.recipeName || '',
    payload.category || '',
    JSON.stringify(payload.ingredients || []),
    payload.steps || '',
    payload.note || '',
    payload.imageUrl || '',
    now,
    now,
  ]);

  return jsonOutput_({ success: true, id });
}

function updateRecipe_(request) {
  const id = String(request.id || '').trim();
  if (!id) return jsonOutput_({ success: false, error: 'Missing id' }, 400);

  const payload = request.payload || {};
  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIndex = headers.indexOf('id');
  const updatedAtIndex = headers.indexOf('updatedAt');
  const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idIndex]) === id);

  if (rowIndex === -1) return jsonOutput_({ success: false, error: 'Recipe not found' }, 404);

  headers.forEach((header, colIndex) => {
    if (header === 'id' || header === 'createdAt' || header === 'updatedAt') return;
    if (Object.prototype.hasOwnProperty.call(payload, header)) {
      const value = header === 'ingredients' ? JSON.stringify(payload.ingredients || []) : payload[header] || '';
      sheet.getRange(rowIndex + 1, colIndex + 1).setValue(value);
    }
  });
  sheet.getRange(rowIndex + 1, updatedAtIndex + 1).setValue(new Date().toISOString());

  return jsonOutput_({ success: true });
}

function deleteRecipe_(request) {
  const id = String(request.id || '').trim();
  if (!id) return jsonOutput_({ success: false, error: 'Missing id' }, 400);

  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();
  const idIndex = values[0].indexOf('id');
  const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idIndex]) === id);
  if (rowIndex === -1) return jsonOutput_({ success: false, error: 'Recipe not found' }, 404);

  sheet.deleteRow(rowIndex + 1);
  return jsonOutput_({ success: true });
}

function getSheet_() {
  const spreadsheet = SpreadsheetApp.openById(SHEET_ID);
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);
  ensureHeader_(sheet);
  return sheet;
}

function ensureHeader_(sheet) {
  const expected = ['id', 'recipeName', 'category', 'ingredients', 'steps', 'note', 'imageUrl', 'createdAt', 'updatedAt'];
  const values = sheet.getDataRange().getValues();
  if (!values.length) {
    sheet.appendRow(expected);
    return;
  }
  const firstRow = values[0];
  const valid = expected.every((name, index) => firstRow[index] === name);
  if (!valid) {
    sheet.clear();
    sheet.appendRow(expected);
  }
}

function rowToRecipe_(headers, row) {
  const obj = {};
  headers.forEach((header, index) => {
    obj[header] = row[index];
  });
  try {
    obj.ingredients = JSON.parse(String(obj.ingredients || '[]'));
  } catch (error) {
    obj.ingredients = [];
  }
  obj.id = String(obj.id || '');
  obj.recipeName = String(obj.recipeName || '');
  obj.category = String(obj.category || '');
  obj.steps = String(obj.steps || '');
  obj.note = String(obj.note || '');
  obj.imageUrl = String(obj.imageUrl || '');
  obj.createdAt = String(obj.createdAt || '');
  obj.updatedAt = String(obj.updatedAt || '');
  return obj;
}

function jsonOutput_(data, statusCode) {
  const output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  if (statusCode && output.setStatusCode) output.setStatusCode(statusCode);
  return output;
}
