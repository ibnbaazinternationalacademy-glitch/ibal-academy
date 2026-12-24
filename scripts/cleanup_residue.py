import json, urllib.request, sys, os

TOKEN = sys.argv[1]
REF = sys.argv[2]

SQL = """
begin;
delete from public.messages where conversation_id in (select id from public.conversations);
delete from public.conversation_members where conversation_id in (select id from public.conversations);
delete from public.conversations;
delete from public.post_likes where post_id in (
  select id from public.posts where author_id in (
    select id from public.profiles where handle ~ '^(audit-|dma-|dmb-|circ-|sweep-|probe-|csp-probe-|recovery\\.|judge\\.no2|auditor\\.zaid|amina\\.audit|prod\\.audit|yusuf\\.hostile|qa\\.judge|signup-|mobile-|probe-conv-)'
  ) or left(body, 6) = 'IBAL-/'
);
delete from public.comments where post_id in (
  select id from public.posts where author_id in (
    select id from public.profiles where handle ~ '^(audit-|dma-|dmb-|circ-|sweep-|probe-|csp-probe-|recovery\\.|judge\\.no2|auditor\\.zaid|amina\\.audit|prod\\.audit|yusuf\\.hostile|qa\\.judge|signup-|mobile-|probe-connv-)'
  ) or left(body, 6) = 'IBAL-/'
);
delete from public.posts where author_id in (
  select id from public.profiles where handle ~ '^(audit-|dma-|dmb-|circ-|sweep-|probe-|csp-probe-|recovery\\.|judge\\.no2|auditor\\.zaid|amina\\.audit|prod\\.audit|yusuf\\.hostile|qa\\.judge|signup-|mobile-|probe-conv-)'
) or left(body, 6) = 'IBAL-/';
delete from public.applications;
delete from public.profiles where handle ~ '^(audit-|dma-|dmb-|circ-|sweep-|probe-|csp-probe-|recovery\\.|judge\\.no2|auditor\\.zaid|amina\\.audit|prod\\.audit|yusuf\\.hostile|qa\\.judge|signup-|mobile-|probe-conv-)';
commit;
"""

def run(query):
    body = json.dumps({"query": query}).encode()
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=body, headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())

print("cleanup result:", run(SQL))
print("after:", run("select (select count(*) from public.profiles) as profiles, (select count(*) from public.posts) as posts, (select count(*) from public.comments) as comments, (select count(*) from public.conversations) as conversations, (select count(*) from public.messages) as messages, (select count(*) from public.applications) as applications, (select count(*) from public.follows) as follows;"))
