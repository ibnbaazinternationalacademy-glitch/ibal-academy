import json, urllib.request, sys

TOKEN, REF = sys.argv[1], sys.argv[2]

def run(query):
    body = json.dumps({"query": query}).encode()
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=body, headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())

rows = run("select u.id, u.email from auth.users u left join public.profiles p on p.id = u.id where p.id is null;")
print("orphaned auth users to remove:", len(rows))

# auth.users deletes are allowed with the management token's role; identities/mfa rows first
run("""
begin;
delete from auth.identities where user_id in (select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null);
delete from auth.mfa_factors where user_id in (select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null);
delete from auth.refresh_tokens where user_id in (select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null);
delete from auth.sessions where user_id in (select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null);
delete from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id);
commit;
""")

after = run("select (select count(*) from auth.users) as auth_users, (select count(*) from public.profiles) as profiles;")
print("after:", after)
