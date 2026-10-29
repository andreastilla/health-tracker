// Runs before any test file imports the DB client: never touch the real database.
process.env.DB_PATH = ':memory:'
