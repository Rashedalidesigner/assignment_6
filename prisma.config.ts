import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'
console.log( env('DATABASE_URL')); // Log the DATABASE_URL to verify it's being read correctly

export default defineConfig({
    schema: 'prisma/schema',
    migrations: {
        path: 'prisma/migrations',
    },
    datasource: {
        url: env('DATABASE_URL'),
    },
})
