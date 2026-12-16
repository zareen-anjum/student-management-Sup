create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 50),
  email text not null,
  password_hash text not null,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  avatar text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists users_email_lower_unique
  on public.users (lower(email));

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  student_id text not null unique check (student_id = upper(trim(student_id))),
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  email text not null,
  phone text not null check (phone ~ '^[0-9+() -]{7,20}$'),
  department text not null check (
    department in (
      'Computer Science',
      'Electrical Engineering',
      'Mechanical Engineering',
      'Civil Engineering',
      'Business Administration',
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biology',
      'English',
      'Economics',
      'Other'
    )
  ),
  semester integer not null check (semester between 1 and 12),
  gender text not null check (gender in ('Male', 'Female', 'Other')),
  date_of_birth date not null,
  address text not null check (char_length(address) <= 300),
  profile_photo text not null default '',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists students_email_lower_unique
  on public.students (lower(email));
create index if not exists students_created_at_idx
  on public.students (created_at desc);
create index if not exists students_department_idx
  on public.students (department);

create or replace function public.update_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_update_updated_at on public.users;
create trigger users_update_updated_at
before update on public.users
for each row execute function public.update_updated_at();

drop trigger if exists students_update_updated_at on public.students;
create trigger students_update_updated_at
before update on public.students
for each row execute function public.update_updated_at();

alter table public.users enable row level security;
alter table public.students enable row level security;

create or replace function public.get_dashboard_stats()
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'totalStudents',
      (select count(*) from public.students),
    'totalDepartments',
      (select count(distinct department) from public.students),
    'recentStudents',
      coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              '_id', recent.id,
              'studentId', recent.student_id,
              'fullName', recent.full_name,
              'email', recent.email,
              'department', recent.department,
              'semester', recent.semester,
              'createdAt', recent.created_at
            )
            order by recent.created_at desc
          )
          from (
            select *
            from public.students
            order by created_at desc
            limit 5
          ) as recent
        ),
        '[]'::jsonb
      ),
    'departmentBreakdown',
      coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('_id', grouped.department, 'count', grouped.count)
            order by grouped.count desc
          )
          from (
            select department, count(*)::integer as count
            from public.students
            group by department
          ) as grouped
        ),
        '[]'::jsonb
      ),
    'genderBreakdown',
      coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('_id', grouped.gender, 'count', grouped.count)
          )
          from (
            select gender, count(*)::integer as count
            from public.students
            group by gender
          ) as grouped
        ),
        '[]'::jsonb
      )
  );
$$;

revoke all on function public.get_dashboard_stats() from public, anon, authenticated;
grant execute on function public.get_dashboard_stats() to service_role;
grant all on public.users, public.students to service_role;
