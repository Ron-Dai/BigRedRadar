export type DirectoryRow = {
  slug: string; name: string; category: string | null; is_student_org: boolean; upcoming: number
}

// A directory includes every active organization. Event conditions belong in
// the LEFT JOIN so teams with no future events remain visible with a zero count.
// This fixed query has no interpolated user input.
export const ORGANIZATION_DIRECTORY_QUERY = `
  select o.slug, o.name, o.category, o.is_student_org,
    count(e.id)::int as upcoming
  from organizations o
  left join events e
    on e.org_id = o.id
   and e.starts_at > now()
   and e.status = 'scheduled'
  where o.is_active
  group by o.slug, o.name, o.category, o.is_student_org
  order by upcoming desc, o.name
`
