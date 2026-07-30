# Book Catalog API

A full-stack **Book Catalog** application built with **FastAPI**, **SQLAlchemy ORM**, **SQLite**, and a modern responsive web UI.

---

## Project Structure

```
project/
├── main.py           # FastAPI application & REST endpoints
├── database.py       # SQLAlchemy engine, session & Base
├── models.py         # Book ORM model
├── schemas.py        # Pydantic request/response schemas
├── requirements.txt  # Python dependencies
├── books.db          # SQLite database (auto-created on startup)
└── static/
    ├── index.html    # Web UI
    ├── styles.css    # Premium dark-theme styles
    └── app.js        # Frontend CRUD logic
```

---

## Setup & Run

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Start the server

```bash
uvicorn main:app --reload
```

### 3. Access the application

| Interface      | URL                                     |
|----------------|-----------------------------------------|
| **Web UI**     | http://127.0.0.1:8000/                 |
| **Swagger UI** | http://127.0.0.1:8000/docs             |
| **ReDoc**      | http://127.0.0.1:8000/redoc            |

---

## API Endpoints

| Method   | Endpoint         | Description                |
|----------|------------------|----------------------------|
| `POST`   | `/books`         | Create a new book          |
| `GET`    | `/books`         | List all books             |
| `GET`    | `/books/{id}`    | Get a book by ID           |
| `PUT`    | `/books/{id}`    | Update a book by ID        |
| `DELETE` | `/books/{id}`    | Delete a book by ID        |

---

## Book Schema

| Field      | Type     | Required | Default       |
|------------|----------|----------|---------------|
| `title`    | string   | ✅ Yes   | —             |
| `author`   | string   | ✅ Yes   | —             |
| `genre`    | string   | ❌ No    | null          |
| `status`   | string   | ❌ No    | `"available"` |
| `id`       | integer  | auto     | auto-increment|
| `added_at` | datetime | auto     | UTC now       |

Status values: `"available"` or `"borrowed"`.
