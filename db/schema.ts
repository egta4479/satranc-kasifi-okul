import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const schools=sqliteTable("schools",{id:text('id').primaryKey(),rev:integer('rev').notNull(),payload:text('payload').notNull()})
