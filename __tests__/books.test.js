const request = require("supertest");
const app = require("../app"); // Make sure app.js exports your Express app
const db = require("../db");
const Book = require("../models/book");

let testBook;

beforeEach(async () => {
  // Clean out test data
  await db.query("DELETE FROM books");

  // Insert a test book
  const result = await db.query(
    `INSERT INTO books
     (isbn, amazon_url, author, language, pages, publisher, title, year)
     VALUES
     ('1234567890', 'http://a.co/eobPtX2', 'Test Author', 'English', 300, 'Test Publisher', 'Test Title', 2021)
     RETURNING *`
  );

  testBook = result.rows[0];
});

afterAll(async () => {
  // Close DB connection after all tests
  await db.end();
});

describe("GET /books", () => {
  test("returns array of books", async () => {
    const resp = await request(app).get("/books");

    expect(resp.statusCode).toBe(200);
    expect(resp.body).toEqual({
      books: [
        {
          isbn: testBook.isbn,
          amazon_url: testBook.amazon_url,
          author: testBook.author,
          language: testBook.language,
          pages: testBook.pages,
          publisher: testBook.publisher,
          title: testBook.title,
          year: testBook.year
        }
      ]
    });
  });
});

describe("GET /books/:isbn", () => {
  test("returns a book by isbn", async () => {
    const resp = await request(app).get(`/books/${testBook.isbn}`);

    expect(resp.statusCode).toBe(200);
    expect(resp.body).toEqual({
      book: {
        isbn: testBook.isbn,
        amazon_url: testBook.amazon_url,
        author: testBook.author,
        language: testBook.language,
        pages: testBook.pages,
        publisher: testBook.publisher,
        title: testBook.title,
        year: testBook.year
      }
    });
  });

  test("returns error for nonexistent book", async () => {
    const resp = await request(app).get("/books/nobook");
    expect(resp.statusCode).toBe(404);
    expect(resp.body).toEqual({
      error: {
        message: "There is no book with an isbn 'nobook", 
        status: 404
      },
      message: "There is no book with an isbn 'nobook"
    })
  })
});

describe("POST /", () => {
  test("creating a new book", async () => {
     const resp = await request(app).post("/books").send({
      isbn: "1234",
      amazon_url: "https://www.test.com",
      author: "Test Author",
      language: "English",
      pages: 500,
      publisher:"Test Publisher",
      title: "I'm a test title",
      year: 2025
     });

     expect(resp.statusCode).toBe(201);
     expect(resp.body.book).toHaveProperty("isbn")
  });
  test("returns error for books without valid data", async () => {
    const resp = await request(app).post("/books").send({
      author: "Missing fields",
      pages: "not a number"
    });
    expect(resp.statusCode).toBe(400);
    expect(resp.body.error.error).toBeInstanceOf(Array);
  } )
});

describe("PUT /books/:isbn", () => {
  test("Successfully update one book", async () => {
    const resp = await request(app).put(`/books/${testBook.isbn}`).send({
      isbn: "1234567890",
      amazon_url: "http://a.co/eobPtX2",
      author: "Test Update",
      language: "English",
      pages: 300,
      publisher:"Test Publisher",
      title: "Test Title",
      year: 2021
    });

    expect(resp.body.book).toHaveProperty("isbn");
    expect(resp.body.book.author).toBe("Test Update");
  });

  test("Will not allow for a bad update", async () => {
    const resp = await request(app).put(`/books/${testBook.isbn}`).send({
      isbn: "1234567890",
      bad_field: "Don't belong",
      amazon_url: "http://a.co/eobPtX2",
      author: "Test Update",
      language: "English",
      pages: 300,
      publisher:"Test Publisher",
      title: "Test Title",
      year: 2021
    });

    expect(resp.statusCode).toBe(400);
    expect(resp.body.error.error).toBeInstanceOf(Array);
  });

  test("returns an error if a book is not found", async () => {
    const resp = await request(app).put("/books/1234").send({
      isbn: "1234",
      amazon_url: "http://a.co/fake",
      author: "Nobody",
      language: "Unknown",
      pages: 100,
      publisher: "Ghost Publisher",
      title: "Ghost Book",
      year: 1900
    });

    console.log(resp.body.error);

    expect(resp.statusCode).toBe(404);
    expect(resp.body).toEqual({
      error: {
        message: "There is no book with an isbn '1234", 
        status: 404
      },
      message: "There is no book with an isbn '1234"
    });
  });
});

describe("DELETE  /books/:isbn", () => {
  test("Successfully deletes a book", async () => {
    const resp = await request(app).delete(`/books/${testBook.isbn}`);

    expect(resp.body).toEqual({"message": "Book deleted"})
  })
});
