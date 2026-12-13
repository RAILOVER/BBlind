import json, os, time, urllib.request, urllib.error
env = dict(l.strip().split('=',1) for l in open('/home/ubuntu/repos/BBlind/.env') if '=' in l and not l.startswith('#'))
URL, KEY = env['EXPO_PUBLIC_SUPABASE_URL'], env['EXPO_PUBLIC_SUPABASE_ANON_KEY']
def req(method, path, token=None, body=None, headers=None):
    h = {'apikey': KEY, 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (token or KEY)}
    h.update(headers or {})
    r = urllib.request.Request(URL + path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(r) as resp:
            t = resp.read().decode(); return resp.status, (json.loads(t) if t else None)
    except urllib.error.HTTPError as e:
        t = e.read().decode()
        try: return e.code, json.loads(t)
        except Exception: return e.code, t
def anon():
    s, d = req('POST', '/auth/v1/signup', body={}); assert s == 200, (s, d); return d['access_token'], d['user']['id']
def rpc(tok, fn, args=None): return req('POST', f'/rest/v1/rpc/{fn}', tok, args or {})
ok = True
def check(name, cond, info=''):
    global ok; ok &= bool(cond); print(('PASS ' if cond else 'FAIL ') + name, '' if cond else info)
(A, a), (B, b), (C, c) = anon(), anon(), anon()
s, d = req('GET', f'/rest/v1/profiles?id=eq.{a}', A); check('profile auto-created', s == 200 and len(d) == 1, d)
s, d = req('PATCH', f'/rest/v1/profiles?id=eq.{a}', A, {'role': 'admin'}); check('cannot self-promote admin', s >= 400, (s, d))
s, d = req('PATCH', f'/rest/v1/profiles?id=eq.{a}', A, {'reveal_credits': 99}); check('cannot set credits', s >= 400, (s, d))
s, d = req('PATCH', f'/rest/v1/profiles?id=eq.{a}', A, {'username': 'Alice', 'avatar': {'eyewear': 'shades'}}, {'Prefer': 'return=representation'}); check('can edit username/avatar', s == 200 and d and d[0]['username'] == 'Alice', (s, d))
s, d = req('PATCH', f'/rest/v1/profiles?id=eq.{a}', A, {'avatar': {'eyewear': 'visor'}}); check('cannot equip unowned premium skin', s >= 400, (s, d))
s, d = req('POST', '/rest/v1/user_skins', A, {'user_id': a, 'skin_id': 'eyewear_visor', 'source': 'iap'}); check('cannot grant self skin', s >= 400, (s, d))
s, d = rpc(A, 'record_purchase', {'p_transaction_id': 'x', 'p_user': a, 'p_product_id': 'bblind_reveal_1', 'p_store': 'x', 'p_payload': {}}); check('cannot call record_purchase', s >= 400, (s, d))
s, d = rpc(A, 'find_match'); check('find_match requires terms', s >= 400 and 'onboarding_required' in json.dumps(d), (s, d))
s, d = rpc(None, 'find_match'); check('anon key cannot call RPC', s >= 400, (s, d))
for t in (A, B, C):
    s, d = rpc(t, 'accept_terms', {'p_is_adult': True}); assert s in (200, 204), (s, d)
s, d = rpc(A, 'find_match'); check('A queued', s == 200 and d is None, (s, d))
s, room = rpc(B, 'find_match'); check('B matched with A', s == 200 and isinstance(room, str), (s, room))
s, d = rpc(A, 'find_match'); check('A gets same room', d == room, d)
s, d = req('PATCH', f'/rest/v1/rooms?id=eq.{room}', A, {'revealed_at': '2020-01-01T00:00:00Z', 'reveal_a': True, 'reveal_b': True}); check('cannot force reveal', s >= 400, (s, d))
s, d = req('GET', f'/rest/v1/rooms?id=eq.{room}', C); check('outsider cannot see room', s == 200 and d == [], d)
s, d = req('POST', '/rest/v1/messages', A, {'room_id': room, 'body': 'salut espèce de connard'}, {'Prefer': 'return=representation'}); check('message masked+flagged', s == 201 and d[0]['flagged'] and 'connard' not in d[0]['body'], (s, d))
s, d = req('POST', '/rest/v1/messages', C, {'room_id': room, 'body': 'intrus'}); check('outsider cannot post', s >= 400, (s, d))
s, d = req('POST', '/rest/v1/messages', A, {'room_id': room, 'body': 'x', 'sender_id': b}); check('cannot spoof sender', s >= 400, (s, d))
s, d = req('GET', f'/rest/v1/messages?room_id=eq.{room}', C); check('outsider cannot read msgs', d == [], d)
s, d = req('POST', '/rest/v1/photos', B, {'position': 0, 'storage_path': f'{b}/p0.jpg'}); check('B adds photo row', s == 201, (s, d))
s, d = req('POST', '/rest/v1/photos', B, {'position': 1, 'storage_path': f'{a}/evil.jpg'}); check('cannot claim other folder', s >= 400, (s, d))
s, d = rpc(A, 'get_visible_photos', {'p_owner': b}); check('photos hidden before reveal', d == [], d)
s, d = rpc(A, 'use_reveal_credit', {'p_room': room}); check('no paid reveal without credit', s >= 400 and 'no_credits' in json.dumps(d), (s, d))
s, d = rpc(A, 'request_contact', {'p_room': room}); check('no contact before reveal', s >= 400, (s, d))
s, d = rpc(A, 'request_reveal', {'p_room': room}); check('A reveal pending', s == 200 and d['revealed_at'] is None, d)
s, d = rpc(B, 'request_reveal', {'p_room': room}); check('both -> revealed_at set', s == 200 and d['revealed_at'], d)
s, d = rpc(A, 'get_visible_photos', {'p_owner': b}); check('still hidden during 3s countdown', d == [], d)
time.sleep(3.5)
s, d = rpc(A, 'get_visible_photos', {'p_owner': b}); check('visible after countdown', len(d) == 1, d)
s, d = rpc(C, 'get_visible_photos', {'p_owner': b}); check('outsider never sees photos', d == [], d)
rpc(A, 'request_contact', {'p_room': room}); rpc(B, 'request_contact', {'p_room': room})
s, d = req('GET', '/rest/v1/contacts', A); check('mutual contact created', len(d) == 1, d)
rpc(A, 'end_room', {'p_room': room})
s, d = req('POST', '/rest/v1/messages', B, {'room_id': room, 'body': 'on garde contact'}); check('contacts can chat after room end', s == 201, (s, d))
s, d = req('POST', '/rest/v1/blocks', A, {'blocked_id': b}); check('A blocks B', s == 201, (s, d))
s, d = req('POST', '/rest/v1/messages', B, {'room_id': room, 'body': 'encore'}); check('blocked cannot post', s >= 400, (s, d))
s, d = rpc(A, 'get_visible_photos', {'p_owner': b}); check('block revokes photo access', d == [], d)
s, d = req('POST', '/rest/v1/reports', C, {'reported_id': a, 'room_id': room, 'reason': 'spam'}); check('cannot report on foreign room', s >= 400, (s, d))
s, d = req('POST', '/rest/v1/reports', B, {'reported_id': a, 'room_id': room, 'reason': 'spam'}); check('member can report', s == 201, (s, d))
s, d = rpc(B, 'admin_list_reports'); check('non-admin cannot list reports', s >= 400, (s, d))
s, d = req('GET', '/rest/v1/public_profiles?id=eq.' + a, C); check('public profile readable', len(d) == 1 and set(d[0]) == {'id','username','bio','avatar'}, d)
s, d = req('GET', '/rest/v1/profiles?id=eq.' + a, C); check('private profile hidden', d == [], d)
s, d = req('GET', '/rest/v1/skins', None); check('skins catalog public', s == 200 and len(d) == 9, (s, d))
s, d = req('GET', '/rest/v1/banned_words', A); check('banned words hidden', s >= 400 or d == [], d)
print('ALL PASS' if ok else 'SOME FAILED')
