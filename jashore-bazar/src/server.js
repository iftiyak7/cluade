import { buildApp } from './app.js';
import { config } from './config.js';

const app = await buildApp(config);
await app.listen({ port: config.port, host: config.host });
console.log(`${config.siteName[1]} on http://${config.host}:${config.port}, data in ${config.dataDir}`);
app.jb.chores().catch((e) => app.log.error(e));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => app.close().then(() => process.exit(0)));
