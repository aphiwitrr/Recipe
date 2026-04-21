# Google Sheets Backend Setup

This project now uses Google Sheets instead of Firebase.

## 1) Prepare the target sheet

Use this spreadsheet:
- https://docs.google.com/spreadsheets/d/1EJp_MZWGeQvZ0okpxRRu4DzGFwsQDlM8vgg812P0kEs/edit?usp=sharing

The script will auto-create the header row in `Sheet1` if missing.

## 2) Deploy Apps Script as Web App

1. Open [Google Apps Script](https://script.new/)
2. Replace `Code.gs` with `google-apps-script/Code.gs` from this repo
3. Save project
4. Deploy -> New deployment
5. Type: **Web app**
6. Execute as: **Me**
7. Who has access: **Anyone** (or Anyone with link)
8. Copy the deployed Web App URL (ends with `/exec`)

## 3) Configure frontend

Create `.env` in project root:

```env
GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/your-script-id/exec
```

You can also set only the script id, and frontend will auto-convert it:

```env
GOOGLE_SCRIPT_URL=your-script-id
```

Then restart dev server.
