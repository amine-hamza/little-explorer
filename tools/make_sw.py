import os, sys, hashlib, json
root=sys.argv[1]
files=[]
h=hashlib.sha1()
for d,_,fs in os.walk(root):
    for f in sorted(fs):
        p=os.path.relpath(os.path.join(d,f),root)
        if p in ('sw.js',) or p.endswith('.md') or p.startswith('.') or p.startswith('tools'): continue
        files.append('./'+p.replace(os.sep,'/'))
        h.update(open(os.path.join(d,f),'rb').read())
files.sort(); files.insert(0,'./')
ver=h.hexdigest()[:10]
sw=f"""// Service worker: caches the whole app so it works offline after the first visit.
const VERSION = 'explorer-{ver}';
const FILES = {json.dumps(files, indent=0)};
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('quran-audio')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {{ ignoreSearch: true }}).then(hit => hit || fetch(e.request).then(res => {{
    if (res.ok && new URL(e.request.url).origin === location.origin) {{
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
    }}
    return res;
  }}).catch(() => caches.match('./index.html'))));
}});
"""
open(os.path.join(root,'sw.js'),'w').write(sw)
print(len(files),'files, version',ver)
