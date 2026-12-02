import { parseArgs } from 'node:util';
import { openDb } from './db.js';
import { seedDemoDiagnostics } from './demo-diagnostics.js';
if(process.env.NODE_ENV==='production')throw new Error('Demo catalog seeding is disabled in production');
const {values}=parseArgs({options:{database:{type:'string'},clinic:{type:'string'}}});
if(!values.database||!values.clinic)throw new Error('Pass --database <demo SQLite path> --clinic <demo clinic ID> explicitly');
const db=openDb(values.database);
try{console.log(JSON.stringify(seedDemoDiagnostics(db,values.clinic)));}finally{db.close();}
