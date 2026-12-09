import { Client } from 'pg';

async function main() {
  const client = new Client({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  });

  try {
    await client.connect();
    const result = await client.query(
      'SELECT NOW() as now, version() as version',
    );
    console.log('✅ Conexión exitosa a PostgreSQL');
    console.log('   Servidor:', result.rows[0].version.split(' ')[0]);
    console.log('   Base de datos:', process.env.DB_DATABASE);
    console.log('   Host:', process.env.DB_HOST);
    console.log('   Puerto:', process.env.DB_PORT);
    console.log('   Hora servidor:', result.rows[0].now);
    await client.end();
  } catch (error: unknown) {
    console.error('❌ Error conectando a la base de datos:');
    console.error(
      '   ',
      error instanceof Error ? error.message : String(error),
    );
    process.exit(1);
  }
}

main();
