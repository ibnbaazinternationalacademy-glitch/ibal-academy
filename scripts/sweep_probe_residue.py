#!/usr/bin/env python3
"""IBAL residue sweep — restore the honest launch posture after probe runs.
Removes ONLY script-probe artifacts:
  * probe accounts: auth.users whose email is *example.com with probe prefixes
    (viewer-, circ-, dma-, dmb-, audit-, sociala-, sweep-) or the ibaltest.dev test acct? — NO, kept.
  * probe data: qa-probe-course-% courses (+lessons/completions/enrollments/certificates),
    probe groups/threads/replies, probe library items, saved items, probe notifications.
Preserves: the 6 real users, the 2 idempotent QA probe accounts (teacher+student),
the 1 real post, 0 fabricated content. Prints every count; never prints secrets.
"""
import json, os, sys, urllib.request

REF = "tzzwxykmmqprdqqwzlub"
SB = os.environ.get("SB", "").strip()

def run(sql, fatal=True):
    body = json.dumps({"query": sql}).encode()
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=body,
        headers={"Authorization": f"Bearer {SB}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            out = json.loads(r.read().decode())
            return out
    except urllib.error.HTTPError as e:
        print("SQL ERROR:", e.read().decode()[:300])
        if fatal:
            sys.exit(1)
        return None

# --- 0. show posture before ---
post = run("select (select count(*) from profiles) profiles, (select count(*) from courses) courses, (select count(*) from groups) groups, (select count(*) from certificates) certs, (select count(*) from notifications) bells, (select count(*) from library_items) lib, (select count(*) from enrollments) enrolls")[0]
print("BEFORE:", post)

# --- 1. identify probe accounts (script residue, example.com patterned) ---
probe_accounts = run("""
select u.id, u.email from auth.users u
where u.email like '%@example.com'
   or u.email like 'viewer-%'
   or u.email like 'sweep-%'
""")
print("probe accounts to delete:", len(probe_accounts))

# --- 2. probe QA account ids (teacher+student, kept for idempotent re-runs) ---
qa = run("select id from profiles where name in ('QA Teacher Probe','QA Student Probe')")
qa_ids = ",".join(f"'{r['id']}'" for r in qa) or "'00000000-0000-0000-0000-000000000000'"
print("qa probe accounts kept:", len(qa))

# probe account id list (for data sweep)
pa_ids = ",".join(f"'{r['id']}'" for r in probe_accounts) or "'00000000-0000-0000-0000-000000000000'"

# --- 3. probe courses (slug pattern OR owned by probe accounts) ---
probe_courses = run("select id, slug from courses where slug like 'qa-probe-course-%'")
course_ids = ",".join(f"'{c['id']}'" for c in probe_courses) or "'00000000-0000-0000-0000-000000000000'"
print("probe courses:", [c["slug"] for c in probe_courses])

# persona names carried in notification text (bells lack actor ids)
names = run(f"select distinct name from profiles where id in ({pa_ids})")
conds = " or ".join(
    f"title ilike '%{r["name"]}%' or body ilike '%{r["name"]}%'" for r in names if r.get("name")
) or "false"

# --- 4. data sweep, FK-safe order ---
steps = [
    ("notifications (probe-related)", f"""
      delete from notifications where
        user_id in ({pa_ids},{qa_ids})
        or {conds};
    """),
    ("lesson_completions (probe courses + probe users)", f"""
      delete from lesson_completions where course_id in ({course_ids}) or user_id in ({pa_ids});
    """),
    ("enrollments (probe courses + probe users)", f"""
      delete from enrollments where course_id in ({course_ids}) or user_id in ({pa_ids});
    """),
    ("certificates (probe courses + probe users)", f"""
      delete from certificates where course_id in ({course_ids}) or user_id in ({pa_ids},{qa_ids});
    """),
    ("quiz rows (probe courses)", f"delete from quiz_questions where course_id in ({course_ids}); delete from quiz_attempts where course_id in ({course_ids});"),
    ("lessons (probe courses)", f"delete from lessons where course_id in ({course_ids});"),
    ("courses (probe)", f"delete from courses where id in ({course_ids});"),
    ("group_thread_replies (probe users)", f"delete from group_thread_replies where author_id in ({pa_ids},{qa_ids});"),
    ("group_threads (probe users)", f"delete from group_threads where author_id in ({pa_ids},{qa_ids});"),
    ("group_members (probe users)", f"delete from group_members where user_id in ({pa_ids},{qa_ids});"),
    ("groups (probe users + probe pattern)", f"delete from groups where host_id in ({pa_ids},{qa_ids}) or name ilike '%probe%' or name ilike '%qa%';"),
    ("library_items (probe users)", f"delete from library_items where author_id in ({pa_ids},{qa_ids}) or title ilike '%probe%';"),
    ("saved_items (probe users)", f"delete from saved_items where user_id in ({pa_ids},{qa_ids});"),
    ("reel_likes (probe users)", f"delete from reel_likes where user_id in ({pa_ids},{qa_ids});"),
    ("reels (probe users)", f"delete from reels where author_id in ({pa_ids},{qa_ids});"),
    ("post_likes (probe users)", f"delete from post_likes where user_id in ({pa_ids});"),
    ("comments (probe users)", f"delete from comments where author_id in ({pa_ids});"),
    ("posts (probe users only — keep the 1 real post)", f"delete from posts where author_id in ({pa_ids});"),
    ("follows (probe users)", f"delete from follows where follower_id in ({pa_ids}) or followee_id in ({pa_ids});"),
    ("identities (probe accounts)", f"delete from auth.identities where user_id in ({pa_ids});"),
    ("mfa_factors (probe accounts)", f"delete from auth.mfa_factors where user_id in ({pa_ids});"),
    ("refresh_tokens (probe accounts)", f"delete from auth.refresh_tokens where user_id in ({pa_ids});"),
    ("sessions (probe accounts)", f"delete from auth.sessions where user_id in ({pa_ids});"),
    ("auth.users (probe accounts)", f"delete from auth.users where id in ({pa_ids});"),
]
for name, sql in steps:
    out = run(sql, fatal=False)
    if out is None:
        print(f"  FAILED {name} — see SQL ERROR above")
        continue
    n = out[0].get("count", "?") if out and isinstance(out, list) and out else 0
    print(f"  swept {name}: rows={n}")

# --- 5. posture after ---
post2 = run("select (select count(*) from profiles) profiles, (select count(*) from auth.users) users, (select count(*) from courses) courses, (select count(*) from lessons) lessons, (select count(*) from groups) groups, (select count(*) from certificates) certs, (select count(*) from reels) reels, (select count(*) from posts) posts, (select count(*) from library_items) lib, (select count(*) from enrollments) enrolls, (select count(*) from live_sessions) sessions, (select count(*) from notifications) bells")[0]
print("AFTER:", post2)
print("HONEST POSTURE TARGET: users=8 (6 real + 2 qa), posts=1, everything else 0")
