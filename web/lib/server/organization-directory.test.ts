import assert from 'node:assert/strict'
import test from 'node:test'
import postgres from 'postgres'
import { ORGANIZATION_DIRECTORY_QUERY, type DirectoryRow } from './organization-directory'

// Uses CTE fixtures in a read-only transaction: no tables, accounts or data are written.
test('directory includes teams with zero events, counts only future scheduled events, and excludes inactive teams',
  { skip: !process.env.CLUB_DIRECTORY_TEST_DATABASE_URL }, async () => {
    const db = postgres(process.env.CLUB_DIRECTORY_TEST_DATABASE_URL!, { max: 1, prepare: false })
    try {
      await db.begin('read only', async tx => {
        const fixture = `with organizations(id,slug,name,category,is_student_org,is_active) as (values
          (1,'zero','No events','project-team',true,true),
          (2,'past','Past events','project-team',true,true),
          (3,'cancelled','Cancelled events','project-team',true,true),
          (4,'future','Future events','project-team',true,true),
          (5,'inactive','Inactive team','project-team',true,false)),
          events(id,org_id,starts_at,status) as (values
          (1,2,now()-interval '1 day','scheduled'),
          (2,3,now()+interval '1 day','cancelled'),
          (3,4,now()+interval '1 day','scheduled'),
          (4,4,now()+interval '2 days','scheduled'),
          (5,5,now()+interval '1 day','scheduled')) `
        const rows = await tx.unsafe<DirectoryRow[]>(fixture + ORGANIZATION_DIRECTORY_QUERY)
        assert.equal(rows.length, 4)
        assert.deepEqual(Object.fromEntries(rows.map(row => [row.slug, row.upcoming])), {
          future: 2, cancelled: 0, zero: 0, past: 0,
        })
        assert.equal(rows[0].slug, 'future')
      })
    } finally { await db.end({ timeout: 2 }) }
  })
