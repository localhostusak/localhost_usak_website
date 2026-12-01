import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "occupation" varchar;
    ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "avatar_url" varchar;
    ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "instagram" varchar;
    ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "website" varchar;
    ALTER TABLE "team_members" ALTER COLUMN "is_active" SET DEFAULT true;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "team_members" DROP COLUMN IF EXISTS "occupation";
    ALTER TABLE "team_members" DROP COLUMN IF EXISTS "avatar_url";
    ALTER TABLE "team_members" DROP COLUMN IF EXISTS "instagram";
    ALTER TABLE "team_members" DROP COLUMN IF EXISTS "website";
    ALTER TABLE "team_members" ALTER COLUMN "is_active" SET DEFAULT false;
  `)
}
