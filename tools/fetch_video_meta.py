# Оновлює data/video-meta.json (описи, дати, тривалість відео з YouTube). Запуск: python tools/fetch_video_meta.py
# Нові відео з js/data.js будуть дозавантажені; вже відомі пропускаються.
import re, json, time, urllib.request, sys, os
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = os.path.join(SITE, 'data', 'video-meta.json')
ids = json.loads(sys.argv[1]) if len(sys.argv) > 1 else None
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
src = open(os.path.join(SITE, 'js/data.js'), encoding='utf-8').read()
ids = re.findall(r'"id": "([\w-]{11})"', src.split('window.PLAYLISTS')[0])
extra = ['Bezp0oDx7Xk']
out = {}
try: out = json.load(open(META, encoding='utf-8'))
except Exception: pass
for v in ids + extra:
    if v in out: continue
    try:
        req = urllib.request.Request(f'https://www.youtube.com/watch?v={v}', headers={'User-Agent': UA, 'Accept-Language': 'uk'})
        s = urllib.request.urlopen(req, timeout=20).read().decode('utf-8')
        m = re.search(r'var ytInitialPlayerResponse = (\{.*?\});(?:var|</script>)', s)
        d = json.loads(m.group(1)); vd = d['videoDetails']; mf = d.get('microformat', {}).get('playerMicroformatRenderer', {})
        out[v] = {'title': vd['title'], 'len': int(vd['lengthSeconds']), 'views': int(vd.get('viewCount') or 0),
                  'date': mf.get('publishDate') or mf.get('uploadDate'), 'desc': vd.get('shortDescription', ''), 'kw': vd.get('keywords', [])}
        print('ok', v, out[v]['date'])
    except Exception as e:
        print('ERR', v, e)
    json.dump(out, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    time.sleep(0.7)
print('total', len(out))
