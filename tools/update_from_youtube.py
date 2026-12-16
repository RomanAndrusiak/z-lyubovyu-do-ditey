# -*- coding: utf-8 -*-
"""
Автооновлення сайту новими відео з YouTube-каналу «З любов'ю до дітей».

Що робить:
  1. Читає публічну RSS-стрічку каналу (15 останніх відео, без ключів API).
  2. Нові відео (крім Shorts) додає на початок js/data.js: охайна назва українською,
     категорії (машинки, тваринки, руханки…), дата виходу.
  3. Опис, дату й перегляди кладе в data/video-meta.json (для сторінок пісень).
  4. Проставляє дати всім відео й оновлює кількість переглядів.

Запуск:  python tools/update_from_youtube.py      (потім: node tools/build.mjs)
Автоматично запускається в GitHub Actions (.github/workflows/youtube-sync.yml).
"""
import json, os, re, sys, urllib.request, xml.etree.ElementTree as ET

CHANNEL_ID = 'UCpa-I4ppRaNH433rA5GYW9g'
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_JS = os.path.join(SITE, 'js', 'data.js')
META = os.path.join(SITE, 'data', 'video-meta.json')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015', 'media': 'http://search.yahoo.com/mrss/'}

# ---------- назви ----------
KEEP = {'Траляляктор', 'Траляляктору', 'Бицьо', 'Гицьо', 'Биця', 'Гиця', 'Бицьом', 'Мацьопка', 'Миколай', 'Миколая', 'Пупсик', 'Хруля', 'Хрулю',
        'Ляля', 'Колобок', 'Дереза', 'Марічка', 'Вареник', 'Гарбуз', 'Гарбуза', 'Україні', 'Україна', 'Артистка', 'Лалалай'}
PAIR = {'Трактор': {'Траляляктор'}, 'Кнопка': {'Мацьопка'}, 'Святий': {'Миколай'}, 'Коза': {'Дереза'}, 'Порічка': {'Марічка'},
        'Ґєник': {'Вареник'}, 'Бджілка': {'Ляля'}, 'Сосиска': {'Артистка'}, 'Капці': {'Лапці'}}
FIXES = [('Арам зам зам', 'Арам-зам-зам'), ('арам зам зам', 'арам-зам-зам'), ('Ням ням', 'Ням-ням'), ('Ку ку ', 'Ку-ку '), ('Тра ля ля', 'Тра-ля-ля'),
         ('Хот дог', 'Хот-дог'), ('Капці лапці', 'Капці-Лапці'), ('Котелло-мурченелло', 'Котелло-Мурченелло')]
SMALL = {'І', 'В', 'У', 'З', 'На', 'По', 'До', 'Та', 'Як', 'Зі', 'Для', 'Й'}


def _core(w):
    return re.sub(r"^[^\w'’-]+|[^\w'’-]+$", '', w)


def _cap(w):
    return w[:1].upper() + w[1:].lower() if w else w


def clean_title(raw):
    t = re.sub(r'#\S+', '', raw)
    t = re.sub(r'\s*[–-]\s*(Розвиткові |Розвивальні )?Дитячі Пісні.*$', '', t, flags=re.I)
    t = re.sub(r"\s*[–-]\s*(З Любов.*|до Дітей)\s*$", '', t, flags=re.I)
    t = re.sub(r'\s*[–-]\s*Збірка дитячих пісень.*$', '', t, flags=re.I)
    t = t.replace('ЗБРІКА', 'ЗБІРКА').replace('►', '–').strip(' –-+')
    out = []
    for seg in re.split(r'(\s+[–-]\s+)', t):
        if re.fullmatch(r'\s+[–-]\s+', seg):
            out.append(' – '); continue
        ws = seg.split(' '); res = []
        for i, w in enumerate(ws):
            c = _core(w); nxt = _cap(_core(ws[i + 1])) if i + 1 < len(ws) else ''
            cap = _cap(c)
            if not c:
                new = c
            elif re.search(r'\d', c) or (c.isascii() and c.isupper()):
                new = c
            elif cap in KEEP or (cap in PAIR and nxt in PAIR[cap]):
                new = cap
            elif i == 0:
                new = cap
            else:
                new = c.lower()
            res.append(w.replace(c, new, 1) if c else w)
        out.append(' '.join(res))
    t = re.sub(r'\s+', ' ', ''.join(out)).strip()
    for a, b in FIXES:
        t = t.replace(a, b)
    return t


CATS = [('cars', r'трактор|машин|колеса|поїзд|автобус|гараж|ремонт|транспорт'),
        ('sleep', r'колиск|сни|сну|зіронь|задрімав|ніченьк|баю'),
        ('dance', r'руханк|завмри|зарядк|скаче|танц|йдемо|ґєник|подвір|кукуріку|борщик|вимикання'),
        ('winter', r'зим|миколай|сніговичок|новий рік|різдв|ялинк'),
        ('animals', r'тварин|каченя|песик|собак|биц|птах|акулен|котелло|ферм|ку ку|півник|кіт|котик|корів|свинк')]


def categorize(raw):
    l = raw.lower(); r = [k for k, p in CATS if re.search(p, l)]
    if re.search(r'кольор|вчимо|вивчаємо|породи|хто|ягоди|малюю|абетк|цифр|рахуєм', l):
        r.append('learn')
    return r or ['songs']


# ---------- дані сайту ----------
def load_data():
    s = open(DATA_JS, encoding='utf-8').read()
    vids = json.loads(re.search(r'window\.VIDEOS=(\[.*?\]);\s*window\.PLAYLISTS', s, re.S).group(1))
    pls = json.loads(re.search(r'window\.PLAYLISTS=(\[.*?\]);', s, re.S).group(1))
    return vids, pls


def save_data(vids, pls):
    js = ('// Згенеровано з YouTube-каналу @sonechkoproject (tools/update_from_youtube.py)\n'
          'window.VIDEOS=' + json.dumps(vids, ensure_ascii=False, indent=0) + ';\n'
          'window.PLAYLISTS=' + json.dumps(pls, ensure_ascii=False, indent=0) + ';\n')
    open(DATA_JS, 'w', encoding='utf-8', newline='\n').write(js)


def fmt_views(n):
    if n >= 1_000_000: return f'{n / 1_000_000:.1f}'.replace('.', ',').replace(',0', '') + ' млн'
    if n >= 1000: return f'{round(n / 1000)} тис.'
    return str(n)


def fetch(url, timeout=25):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'uk'})
    return urllib.request.urlopen(req, timeout=timeout).read().decode('utf-8')


def video_length(vid):
    """Тривалість зі сторінки відео (може не спрацювати — тоді None)."""
    try:
        s = fetch(f'https://www.youtube.com/watch?v={vid}', 15)
        m = re.search(r'"lengthSeconds":"(\d+)"', s)
        return int(m.group(1)) if m else None
    except Exception:
        return None


def main():
    vids, pls = load_data()
    meta = json.load(open(META, encoding='utf-8')) if os.path.exists(META) else {}
    known = {v['id'] for v in vids}

    feed = ET.fromstring(fetch(f'https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}'))
    added, updated = [], 0
    for e in reversed(feed.findall('a:entry', NS)):  # від старіших до новіших, щоб найновіше опинилось першим
        vid = e.find('yt:videoId', NS).text
        raw = e.find('a:title', NS).text or ''
        link = e.find('a:link', NS).get('href', '')
        date = e.find('a:published', NS).text
        grp = e.find('media:group', NS)
        desc = (grp.find('media:description', NS).text or '') if grp is not None else ''
        st = grp.find('media:community/media:statistics', NS) if grp is not None else None
        views = int(st.get('views')) if st is not None and st.get('views') else None
        is_short = '/shorts/' in link or '#shorts' in raw.lower()

        m = meta.setdefault(vid, {})
        m.setdefault('title', raw); m.setdefault('date', date)
        if desc and not m.get('desc'): m['desc'] = desc
        if views: m['views'] = views; updated += 1

        if vid in known or is_short:
            continue
        length = video_length(vid)
        if length is not None:
            m['len'] = length
            if length <= 60:  # це Shorts
                continue
        vids.insert(0, {'id': vid, 't': clean_title(raw), 'v': None, 'c': categorize(raw), 'n': True, 'd': date[:10]})
        known.add(vid); added.append(clean_title(raw))

    # дати й перегляди для всіх відео (щоб «Нове» і лічильники були актуальні)
    for v in vids:
        m = meta.get(v['id']) or {}
        if m.get('date') and not v.get('d'): v['d'] = m['date'][:10]
        if m.get('views'): v['v'] = fmt_views(m['views'])

    save_data(vids, pls)
    os.makedirs(os.path.dirname(META), exist_ok=True)
    json.dump(meta, open(META, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
    print(f'Нових відео: {len(added)}' + (''.join(f'\n  + {t}' for t in added)) + f'\nОновлено переглядів: {updated}')
    gh_out = os.environ.get('GITHUB_OUTPUT')
    if gh_out:
        with open(gh_out, 'a', encoding='utf-8') as f:
            f.write(f'added={len(added)}\n')


if __name__ == '__main__':
    sys.exit(main())
