# String Analyzer API

A RESTful API service that analyzes strings and stores their computed properties including length, palindrome detection, unique character count, word count, SHA-256 hash, and character frequency mapping.

## Features

- Analyze strings with multiple computed properties
- Store analyzed strings with SHA-256 hash as unique identifier
- Filter strings by various criteria (palindrome, length, word count, character)
- Natural language query support
- Full CRUD operations

## Tech Stack

- Node.js
- Express.js
- Native crypto module for SHA-256 hashing

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd string-analyzer-api
```

2. Install dependencies:
```bash
npm install
```

## Running Locally

### Development Mode (with auto-reload):
```bash
npm run dev
```

### Production Mode:
```bash
npm start
```

The server will start on `http://localhost:3000` by default.

## Environment Variables

Create a `.env` file in the root directory (optional):

```
PORT=3000
```

If not specified, the API will default to port 3000.

## API Endpoints

### 1. Create/Analyze String

**POST** `/strings`

**Request Body:**
```json
{
  "value": "hello world"
}
```

**Success Response (201 Created):**
```json
{
  "id": "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
  "value": "hello world",
  "properties": {
    "length": 11,
    "is_palindrome": false,
    "unique_characters": 8,
    "word_count": 2,
    "sha256_hash": "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
    "character_frequency_map": {
      "h": 1,
      "e": 1,
      "l": 3,
      "o": 2,
      " ": 1,
      "w": 1,
      "r": 1,
      "d": 1
    }
  },
  "created_at": "2025-10-21T10:00:00Z"
}
```

**Error Responses:**
- `400 Bad Request`: Invalid request body or missing "value" field
- `409 Conflict`: String already exists in the system
- `422 Unprocessable Entity`: Invalid data type for "value"

### 2. Get Specific String

**GET** `/strings/{string_value}`

**Success Response (200 OK):**
Returns the same structure as the create endpoint.

**Error Response:**
- `404 Not Found`: String does not exist in the system

### 3. Get All Strings with Filtering

**GET** `/strings`

**Query Parameters:**
- `is_palindrome` (boolean): Filter by palindrome status
- `min_length` (integer): Minimum string length
- `max_length` (integer): Maximum string length
- `word_count` (integer): Exact word count
- `contains_character` (string): Single character to search for

**Example:**
```
GET /strings?is_palindrome=true&min_length=5&max_length=20
```

**Success Response (200 OK):**
```json
{
  "data": [
    {
      "id": "hash1",
      "value": "racecar",
      "properties": { ... },
      "created_at": "2025-10-21T10:00:00Z"
    }
  ],
  "count": 1,
  "filters_applied": {
    "is_palindrome": true,
    "min_length": 5,
    "max_length": 20
  }
}
```

**Error Response:**
- `400 Bad Request`: Invalid query parameter values or types

### 4. Natural Language Filtering

**GET** `/strings/filter-by-natural-language?query={query}`

**Example Queries:**
- "all single word palindromic strings"
- "strings longer than 10 characters"
- "palindromic strings that contain the first vowel"
- "strings containing the letter z"

**Success Response (200 OK):**
```json
{
  "data": [ ... ],
  "count": 3,
  "interpreted_query": {
    "original": "all single word palindromic strings",
    "parsed_filters": {
      "word_count": 1,
      "is_palindrome": true
    }
  }
}
```

**Error Responses:**
- `400 Bad Request`: Unable to parse natural language query
- `422 Unprocessable Entity`: Query parsed but resulted in conflicting filters

### 5. Delete String

**DELETE** `/strings/{string_value}`

**Success Response (204 No Content)**

**Error Response:**
- `404 Not Found`: String does not exist in the system

## Testing

Test the endpoints using curl, Postman, or any HTTP client:

```bash
# Create a string
curl -X POST http://localhost:3000/strings \
  -H "Content-Type: application/json" \
  -d '{"value": "racecar"}'

# Get a specific string
curl http://localhost:3000/strings/racecar

# Get all palindromes
curl "http://localhost:3000/strings?is_palindrome=true"

# Natural language query
curl "http://localhost:3000/strings/filter-by-natural-language?query=all%20single%20word%20palindromic%20strings"

# Delete a string
curl -X DELETE http://localhost:3000/strings/racecar
```

## Deployment

### Railway
1. Create account at railway.app
2. Connect your GitHub repository
3. Deploy automatically

### Heroku
```bash
heroku create your-app-name
git push heroku main
```

### AWS/Other Platforms
Follow platform-specific Node.js deployment guides.

## Dependencies

- **express** (^4.18.2): Web framework for Node.js
- **nodemon** (^3.0.1): Development auto-reload (dev dependency)
- **jest** (^29.7.0): Testing framework (dev dependency)
- **supertest** (^6.3.3): HTTP testing (dev dependency)

## Project Structure

```
string-analyzer-api/
├── server.js          # Main application file
├── package.json       # Dependencies and scripts
├── README.md          # Documentation
└── .gitignore        # Git ignore file
```

## Notes

- The current implementation uses in-memory storage. For production, consider using a database (MongoDB, PostgreSQL, etc.)
- The SHA-256 hash serves as a unique identifier for each string
- Palindrome checking is case-insensitive and ignores spaces
- Word count splits on whitespace

## License

MIT