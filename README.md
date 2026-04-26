# Rent Route Data Project

This project now includes a Django API backend and a React frontend for looking up bus rent by route, source stop, and destination stop.

## Current status

The workspace currently includes:

- the original scanned PDF
- extracted page images from the PDF
- a Node.js script to extract embedded page images from the PDF
- one manually verified route dataset in JSON
- a Django backend API
- a React frontend

## Project structure

```text
rent/
├── backend/
│   ├── config/
│   ├── routes/
│   ├── manage.py
│   └── requirements.txt
├── data/
│   └── routes/
│       └── pallabi-sadarghat-a102.json
├── docs/
│   └── rent-data-plan.md
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── pages/
│   ├── page-01.jpg
│   └── ...
├── scripts/
│   └── extract-pdf-images.js
├── tessdata/
│   ├── ben.traineddata
│   └── eng.traineddata
├── fb94d969-9720-4dc6-9589-64d61937f43e.pdf
└── README.md
```

## Requirements

- Node.js 18+ recommended
- npm
- Python 3.12+ recommended
- Windows PowerShell

Optional:

- Tesseract OCR if you want to continue OCR experiments on scanned pages

## How to run locally

### 1. Open the project folder

```powershell
cd F:\rent
```

### 2. Start the Django backend

If Python is not installed yet, install it first. Then run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_routes
python manage.py runserver
```

The backend will run at:

`http://127.0.0.1:8000`

API examples:

- `http://127.0.0.1:8000/api/routes/`
- `http://127.0.0.1:8000/api/routes/1/`
- `http://127.0.0.1:8000/api/fares/?route_id=1&from_stop=1&to_stop=7`

### 3. Start the React frontend

Open a new terminal and run:

```powershell
cd F:\rent\frontend
Copy-Item .env.example .env -Force
npm install
npm run dev
```

The frontend will run at:

`http://localhost:5173`

### 4. Extract page images from the PDF

This project already contains extracted images in `pages/`, but you can regenerate them with:

```powershell
node scripts/extract-pdf-images.js fb94d969-9720-4dc6-9589-64d61937f43e.pdf pages
```

Expected result:

- `pages/page-01.jpg`
- `pages/page-02.jpg`
- ...
- `pages/page-28.jpg`

### 5. Open the route data

The current sample route dataset is:

```powershell
Get-Content .\data\routes\pallabi-sadarghat-a102.json
```

This file contains:

- route code
- route names
- ordered stops
- distance per stop
- fare mapping from source stop to destination stop

### 6. Create a JSON template for another page

If you want to transcribe another scanned page into JSON, generate a starter file first:

```powershell
node scripts/create-route-template.js 2 E-105 duaripara-to-chakrabarti "দুয়ারীপাড়া হতে চক্রবর্তী" "Duaripara to Chakrabarti"
```

That creates:

- `data/routes/duaripara-to-chakrabarti.json`

The script automatically fills:

- `source_pdf`
- `source_page_image`
- default fare rate and minimum fare
- starter `stops` and `fares` arrays for you to replace

Then open the matching page image and fill the JSON manually.

### 7. Create an OCR draft from a page image

If you want the script to create a draft JSON directly from a page image:

```powershell
node scripts/extract-route-draft.js pages/page-02.jpg
```

That creates:

- a draft route file in `data/routes/`
- the raw OCR text in `data/ocr/`

Important:

- this is a best-effort draft only
- route header fields usually extract well
- stop candidates may be incomplete or out of order
- fare cells are not extracted reliably from the triangular table, so `fares` must still be filled manually

## Example data format

The JSON file is structured like this:

```json
{
  "route_code": "A-102",
  "route_name_bn": "পল্লবী হতে সদরঘাট",
  "route_name_en": "Pallabi to Sadarghat",
  "stops": [],
  "fares": []
}
```

## Backend summary

The Django backend provides:

- route list API
- route detail API with stops
- fare lookup API for source and destination

Files:

- [settings.py](/f:/rent/backend/config/settings.py)
- [models.py](/f:/rent/backend/routes/models.py)
- [views.py](/f:/rent/backend/routes/views.py)
- [seed_routes.py](/f:/rent/backend/routes/management/commands/seed_routes.py)

## Frontend summary

The React frontend provides:

- route selection
- source stop selection
- destination stop selection
- fare result display

Files:

- [App.jsx](/f:/rent/frontend/src/App.jsx)
- [api.js](/f:/rent/frontend/src/api.js)
- [styles.css](/f:/rent/frontend/src/styles.css)

## Important note

The source PDF is scanned and image-based, so automatic OCR is not reliable enough for full production data extraction. The first route JSON was manually verified from the table image.

If you want full accuracy for all 28 pages, each route should be reviewed page by page before importing into the website database.
