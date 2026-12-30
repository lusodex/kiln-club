// The Node adapter needs the external origin to validate form submissions.
process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '3000';
process.env.ORIGIN ??= 'http://127.0.0.1:' + process.env.PORT;
await import('./build/index.js');
