const request = require('supertest');
const app = require('./server');

describe('String Analyzer API', () => {
  
  describe('POST /strings', () => {
    it('should create and analyze a new string', async () => {
      const response = await request(app)
        .post('/strings')
        .send({ value: 'hello world' })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('value', 'hello world');
      expect(response.body).toHaveProperty('properties');
      expect(response.body.properties.length).toBe(11);
      expect(response.body.properties.word_count).toBe(2);
      expect(response.body.properties.is_palindrome).toBe(false);
    });

    it('should detect palindromes correctly', async () => {
      const response = await request(app)
        .post('/strings')
        .send({ value: 'racecar' })
        .expect(201);

      expect(response.body.properties.is_palindrome).toBe(true);
    });

    it('should return 409 if string already exists', async () => {
      await request(app)
        .post('/strings')
        .send({ value: 'test string' });

      await request(app)
        .post('/strings')
        .send({ value: 'test string' })
        .expect(409);
    });

    it('should return 400 if value field is missing', async () => {
      await request(app)
        .post('/strings')
        .send({})
        .expect(400);
    });

    it('should return 422 if value is not a string', async () => {
      await request(app)
        .post('/strings')
        .send({ value: 123 })
        .expect(422);
    });
  });

  describe('GET /strings/:string_value', () => {
    beforeEach(async () => {
      await request(app)
        .post('/strings')
        .send({ value: 'findme' });
    });

    it('should retrieve an existing string', async () => {
      const response = await request(app)
        .get('/strings/findme')
        .expect(200);

      expect(response.body.value).toBe('findme');
    });

    it('should return 404 for non-existent string', async () => {
      await request(app)
        .get('/strings/nonexistent')
        .expect(404);
    });
  });

  describe('GET /strings', () => {
    beforeEach(async () => {
      await request(app).post('/strings').send({ value: 'racecar' });
      await request(app).post('/strings').send({ value: 'hello world' });
      await request(app).post('/strings').send({ value: 'a' });
    });

    it('should return all strings without filters', async () => {
      const response = await request(app)
        .get('/strings')
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('count');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter by palindrome', async () => {
      const response = await request(app)
        .get('/strings?is_palindrome=true')
        .expect(200);

      expect(response.body.data.every(s => s.properties.is_palindrome)).toBe(true);
    });

    it('should filter by min_length', async () => {
      const response = await request(app)
        .get('/strings?min_length=5')
        .expect(200);

      expect(response.body.data.every(s => s.properties.length >= 5)).toBe(true);
    });

    it('should return 400 for invalid parameters', async () => {
      await request(app)
        .get('/strings?min_length=invalid')
        .expect(400);
    });
  });

  describe('GET /strings/filter-by-natural-language', () => {
    beforeEach(async () => {
      await request(app).post('/strings').send({ value: 'racecar' });
      await request(app).post('/strings').send({ value: 'hello world' });
    });

    it('should parse "single word palindromic strings"', async () => {
      const response = await request(app)
        .get('/strings/filter-by-natural-language?query=single word palindromic strings')
        .expect(200);

      expect(response.body.interpreted_query.parsed_filters).toEqual({
        word_count: 1,
        is_palindrome: true
      });
    });

    it('should parse "strings longer than 10 characters"', async () => {
      const response = await request(app)
        .get('/strings/filter-by-natural-language?query=strings longer than 10')
        .expect(200);

      expect(response.body.interpreted_query.parsed_filters.min_length).toBe(11);
    });

    it('should return 400 for invalid query', async () => {
      await request(app)
        .get('/strings/filter-by-natural-language')
        .expect(400);
    });
  });

  describe('DELETE /strings/:string_value', () => {
    beforeEach(async () => {
      await request(app)
        .post('/strings')
        .send({ value: 'deleteme' });
    });

    it('should delete an existing string', async () => {
      await request(app)
        .delete('/strings/deleteme')
        .expect(204);

      await request(app)
        .get('/strings/deleteme')
        .expect(404);
    });

    it('should return 404 for non-existent string', async () => {
      await request(app)
        .delete('/strings/nonexistent')
        .expect(404);
    });
  });
});