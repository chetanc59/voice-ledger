/**
 * Vercel entry point. Vercel's Express preset detects src/index.ts (among app/index/server
 * at the root or under src/) and serves the default-exported Express app as one function.
 * https://vercel.com/docs/frameworks/backend/express
 */
import type { Express } from 'express';
import { app } from './app.js';

const handler: Express = app;
export default handler;
