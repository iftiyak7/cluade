import { resolve } from 'node:path';
const env = process.env;
const bool = (v, d) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));

export const config = {
  port: Number(env.PORT || 3000),
  host: env.HOST || '0.0.0.0',
  dataDir: resolve(env.DATA_DIR || './data'),
  siteUrl: (env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  siteName: [env.SITE_NAME_BN || 'যশোর বাজার', env.SITE_NAME_EN || 'Jashore Bazar'],
  contactEmail: env.CONTACT_EMAIL || '',
  // Optional SMS gateway. {phone} and {message} are filled in, e.g.
  // https://bulksmsbd.net/api/smsapi?api_key=KEY&type=text&senderid=ID&number={phone}&message={message}
  smsUrl: env.SMS_URL || '',
  production: env.NODE_ENV === 'production',
  secureCookies: bool(env.SECURE_COOKIES, (env.SITE_URL || '').startsWith('https://')),
  logLevel: env.LOG_LEVEL || (env.NODE_ENV === 'test' ? 'silent' : 'warn'),
};
