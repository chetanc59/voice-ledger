-- Runs once, when the Docker volume is first created.
-- A separate database for tests: the test suite truncates every table before each test.
CREATE DATABASE voice_ledger_test OWNER voice_ledger;
