import https from 'https';

const allowInsecure = process.env.NEXT_PUBLIC_ALLOW_INSECURE === 'true';

export const insecureHttpsAgent = allowInsecure
  ? new https.Agent({ rejectUnauthorized: false })
  : undefined;
