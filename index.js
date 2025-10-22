const express = require("express");
const crypto = require("crypto");
const app = express();

app.use(express.json());

const stringStore = new Map();

function computeSHA256(str) {
  return crypto.createHash("sha256").update(str).digest("hex");
}

function countWords(str) {
  return str
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
}

function isPalindrome(str) {
  const cleaned = str.toLowerCase().replace(/\s/g, "");
  return cleaned === cleaned.split("").reverse().join("");
}

function countUniqueCharacters(str) {
  return new Set(str).size;
}

function createCharacterFrequencyMap(str) {
  const freqMap = {};
  for (const char of str) {
    freqMap[char] = (freqMap[char] || 0) + 1;
  }
  return freqMap;
}

function analyzeString(value) {
  const sha256Hash = computeSHA256(value);

  return {
    id: sha256Hash,
    value: value,
    properties: {
      length: value.length,
      is_palindrome: isPalindrome(value),
      unique_characters: countUniqueCharacters(value),
      word_count: countWords(value),
      sha256_hash: sha256Hash,
      character_frequency_map: createCharacterFrequencyMap(value),
    },
    created_at: new Date().toISOString(),
  };
}

// 1. POST
app.post("/strings", (req, res) => {
  // Validate request body
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({ error: "Invalid request body" });
  }

  if (!("value" in req.body)) {
    return res.status(400).json({ error: 'Missing "value" field' });
  }

  if (typeof req.body.value !== "string") {
    return res
      .status(422)
      .json({ error: 'Invalid data type for "value" (must be string)' });
  }

  const value = req.body.value;
  const sha256Hash = computeSHA256(value);

  // Check if string already exists
  if (stringStore.has(sha256Hash)) {
    return res
      .status(409)
      .json({ error: "String already exists in the system" });
  }

  const analyzedString = analyzeString(value);
  stringStore.set(sha256Hash, analyzedString);

  res.status(201).json(analyzedString);
});

// 2. GET
app.get("/strings/:string_value", (req, res) => {
  const value = req.params.string_value;
  const sha256Hash = computeSHA256(value);

  const storedString = stringStore.get(sha256Hash);

  if (!storedString) {
    return res
      .status(404)
      .json({ error: "String does not exist in the system" });
  }

  res.status(200).json(storedString);
});

// 4. GET
app.get("/strings/filter-by-natural-language", (req, res) => {
  const query = req.query.query;

  if (!query || typeof query !== "string") {
    return res
      .status(400)
      .json({ error: "Unable to parse natural language query" });
  }

  const parsedFilters = parseNaturalLanguageQuery(query);

  if (!parsedFilters) {
    return res
      .status(400)
      .json({ error: "Unable to parse natural language query" });
  }

  if (
    parsedFilters.min_length &&
    parsedFilters.max_length &&
    parsedFilters.min_length > parsedFilters.max_length
  ) {
    return res
      .status(422)
      .json({ error: "Query parsed but resulted in conflicting filters" });
  }

  let results = Array.from(stringStore.values());
  results = applyFilters(results, parsedFilters);

  res.status(200).json({
    data: results,
    count: results.length,
    interpreted_query: {
      original: query,
      parsed_filters: parsedFilters,
    },
  });
});

// 3. GET
app.get("/strings", (req, res) => {
  const filters = {};

  if (req.query.is_palindrome !== undefined) {
    if (req.query.is_palindrome === "true") {
      filters.is_palindrome = true;
    } else if (req.query.is_palindrome === "false") {
      filters.is_palindrome = false;
    } else {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
  }

  if (req.query.min_length !== undefined) {
    const minLength = parseInt(req.query.min_length);
    if (isNaN(minLength) || minLength < 0) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filters.min_length = minLength;
  }

  if (req.query.max_length !== undefined) {
    const maxLength = parseInt(req.query.max_length);
    if (isNaN(maxLength) || maxLength < 0) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filters.max_length = maxLength;
  }

  if (req.query.word_count !== undefined) {
    const wordCount = parseInt(req.query.word_count);
    if (isNaN(wordCount) || wordCount < 0) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filters.word_count = wordCount;
  }

  if (req.query.contains_character !== undefined) {
    if (
      typeof req.query.contains_character !== "string" ||
      req.query.contains_character.length !== 1
    ) {
      return res
        .status(400)
        .json({ error: "Invalid query parameter values or types" });
    }
    filters.contains_character = req.query.contains_character;
  }

  // Apply filters
  let results = Array.from(stringStore.values());
  results = applyFilters(results, filters);

  res.status(200).json({
    data: results,
    count: results.length,
    filters_applied: filters,
  });
});

// 5. DELETE
app.delete("/strings/:string_value", (req, res) => {
  const value = req.params.string_value;
  const sha256Hash = computeSHA256(value);

  if (!stringStore.has(sha256Hash)) {
    return res
      .status(404)
      .json({ error: "String does not exist in the system" });
  }

  stringStore.delete(sha256Hash);
  res.status(204).send();
});

function applyFilters(strings, filters) {
  return strings.filter((str) => {
    if (
      filters.is_palindrome !== undefined &&
      str.properties.is_palindrome !== filters.is_palindrome
    ) {
      return false;
    }
    if (
      filters.min_length !== undefined &&
      str.properties.length < filters.min_length
    ) {
      return false;
    }
    if (
      filters.max_length !== undefined &&
      str.properties.length > filters.max_length
    ) {
      return false;
    }
    if (
      filters.word_count !== undefined &&
      str.properties.word_count !== filters.word_count
    ) {
      return false;
    }
    if (
      filters.contains_character !== undefined &&
      !str.value.includes(filters.contains_character)
    ) {
      return false;
    }
    return true;
  });
}

function parseNaturalLanguageQuery(query) {
  const lowerQuery = query.toLowerCase();
  const filters = {};

  if (lowerQuery.includes("palindrom")) {
    filters.is_palindrome = true;
  }

  if (lowerQuery.includes("single word")) {
    filters.word_count = 1;
  }

  const longerThanMatch = lowerQuery.match(/longer than (\d+)/);
  if (longerThanMatch) {
    filters.min_length = parseInt(longerThanMatch[1]) + 1;
  }

  const shorterThanMatch = lowerQuery.match(/shorter than (\d+)/);
  if (shorterThanMatch) {
    filters.max_length = parseInt(shorterThanMatch[1]) - 1;
  }

  const containsLetterMatch = lowerQuery.match(
    /contain(?:ing|s)? (?:the )?letter ([a-z])/
  );
  if (containsLetterMatch) {
    filters.contains_character = containsLetterMatch[1];
  }

  if (lowerQuery.includes("first vowel")) {
    filters.contains_character = "a";
  }

  if (Object.keys(filters).length === 0) {
    return null;
  }

  return filters;
}

// Health check

app.get("/", (req, res) => {
  res.json({ message: "Stage one API is up and active" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`String Analyzer API running on port ${PORT}`);
});

module.exports = app;
