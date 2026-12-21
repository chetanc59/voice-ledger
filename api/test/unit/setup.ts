// Unit tests never reach a database. Port 1 refuses connections immediately.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://nobody:nothing@127.0.0.1:1/unit_test';
process.env.JWT_ACCESS_SECRET = 'unit-test-secret-that-is-longer-than-32-chars';
process.env.LOG_LEVEL = 'silent';
