# AI Content Studio

AI Content Studio is a Django 5 application for generating and converting content with Google Gemini. It supports prompt-based creation, one-click format conversion, history tracking, copying, and TXT/PDF downloads.

## Tech Stack

- Django 5
- SQLite
- Django Templates
- Google Gemini API via `google-generativeai`
- HTML, CSS, Vanilla JavaScript

## Setup

1. Install dependencies:

```bash
pip install -r requirements.txt
```

2. Ensure your `.env` file contains a valid Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost
```

3. Run migrations:

```bash
python manage.py migrate
```

4. Start the development server:

```bash
python manage.py runserver
```

5. Open:

```text
http://127.0.0.1:8000/
```

## Features

- Prompt-based content generation
- Convert content into Blog, Instagram, Twitter/X, and LinkedIn formats
- Save every generated and converted item into SQLite
- Search history
- Reopen previous content from history
- Delete history items without page refresh
- Copy generated content
- Download TXT and PDF files
- Consistent JSON responses for AJAX endpoints

## API Responses

Successful responses:

```json
{
    "success": true,
    "content": "..."
}
```

Error responses:

```json
{
    "success": false,
    "error": "..."
}
```

## Notes

- The dashboard uses the entered prompt for generation.
- The convert buttons transform the current output without reloading the page.
- If Gemini configuration is missing, the backend returns a JSON error message instead of an HTML error page.
