// Static fallback for pure-static hosts (Vercel, AWS S3/CloudFront, AWS Amplify, Vite dev).
// On container/Node hosts (Cloud Run, AWS App Runner/ECS), server.mjs overrides /config.js
// at runtime using the API_BASE_URL environment variable so backends can be swapped without rebuilding.
window.__APP_CONFIG__ = window.__APP_CONFIG__ || {};
