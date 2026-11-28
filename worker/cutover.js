import { DurableObject } from 'cloudflare:workers';
import classroom from './index.js';

// For this deployment only, serialize the storage handoff through the existing instance.
// After verification, the Worker can route straight to D1 and retire the instance.
const columns = {
  accounts: ['id','name','email','salt','hash','role','course_id'],
  sessions: ['digest','account_id','expires'],
  resets: ['digest','account_id','expires'],
  class_sessions: ['course_id','starts','ended'],
  auth_attempts: ['source','count','expires']
};

export class Academy extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      if (await ctx.storage.get('verified-d1-import')) return;
      const tables = ctx.storage.sql.exec("SELECT name FROM sqlite_master WHERE type='table'").toArray();
      const statements = [];
      const snapshots = [];
      for (const [table, fields] of Object.entries(columns)) {
        if (!tables.some(t => t.name === table)) continue;
        const select = `SELECT ${fields.join(',')} FROM ${table} ORDER BY ${fields[0]}`;
        const rows = [...ctx.storage.sql.exec(select).raw()];
        const values = fields.map((_, index) => `json_extract(value,'$[${index}]')`).join(',');
        statements.push(env.DB.prepare(`INSERT INTO ${table}(${fields.join(',')}) SELECT ${values} FROM json_each(?) WHERE 1 ON CONFLICT(${fields[0]}) DO NOTHING`).bind(JSON.stringify(rows)));
        statements.push(env.DB.prepare(select));
        snapshots.push({ table, fields, rows });
      }
      if (statements.length) {
        const stored = await env.DB.batch(statements);
        snapshots.forEach(({ table, fields, rows }, index) => {
          const copy = stored[2 * index + 1].results.map(record => fields.map(field => record[field]));
          if (JSON.stringify(copy) !== JSON.stringify(rows)) throw new Error(`D1 import verification failed for ${table}`);
        });
      }
      await ctx.storage.put('verified-d1-import', true);
    });
  }
  fetch(request) { return classroom.fetch(request, this.env); }
}

export default {
  fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    return env.ACADEMY.getByName('meemtarbiya').fetch(request);
  }
};
