from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import base64, json, sqlite3, secrets, time, os

ROOT = Path(__file__).resolve().parent
DB = os.environ.get('NEWS_DB', str(ROOT / 'news.sqlite3'))
ADMIN_CODE = secrets.token_urlsafe(16)
FILES = {'admin.html':'text/html','shared.js':'text/javascript','admin.js':'text/javascript',
         'index.html':'text/html', 'style.css':'text/css', 'app.js':'text/javascript',
         'assets/brand.svg':'image/svg+xml','assets/favicon.svg':'image/svg+xml',
         'assets/font.ttf':'font/ttf', 'assets/OFL.txt':'text/plain'}
CATEGORIES = 'اطلاعیه‌ها|اخبار باشگاه|نتایج و مدال‌ها|راهنمای المپیاد|رویدادها|روایت مدال‌آوران|گزارش تصویری|صدا، دوربین، فیلم'.split('|')

def valid(post):
    fields = {'title':150,'body':20000,'category':50,'image':750000}
    if not isinstance(post,dict) or set(post) != set(fields) | {'urgent','featured'}:
        return False
    if any(not isinstance(post[k],str) or len(post[k])>limit for k,limit in fields.items()):
        return False
    if not all(isinstance(post[k],bool) for k in ('urgent','featured')):
        return False
    if post['image']:
        prefix = 'data:image/jpeg;base64,'
        if not post['image'].startswith(prefix) or not base64.b64decode(post['image'][len(prefix):],validate=True).startswith(b'\xff\xd8\xff'):
            return False
    return post['category'] and post['title'].strip() and post['body'].strip()

class Handler(BaseHTTPRequestHandler):
    def send_data(self, data, status=200, mime='application/json'):
        if not isinstance(data,bytes):
            data=json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def is_admin(self):
        code = self.headers.get('X-Admin', '')
        return code.isascii() and secrets.compare_digest(code, ADMIN_CODE)

    def do_GET(self):
        path=self.path.split('?')[0].lstrip('/') or 'index.html'
        if path in ('admin','admin/'):
            path='admin.html'
        if path in FILES:
            return self.send_data((ROOT/path).read_bytes(),mime=FILES[path])
        if path!='api/posts':
            return self.send_data({},404)
        with sqlite3.connect(DB) as db:
            rows=db.execute('SELECT id,created,content,views FROM posts ORDER BY created DESC')
            posts = [dict(json.loads(content),id=i,created=t,views=v)
                     for i,t,content,v in rows]
            self.send_data({'admin':self.is_admin(),'posts':posts})

    def do_POST(self):
        if self.path!='/api/posts' or self.headers.get('Content-Type')!='application/json':
            return self.send_data({},403)
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=1000000:
                return self.send_data({},413)
            req=json.loads(self.rfile.read(length))
            action=req['action']
            if action != 'view' and not self.is_admin():
                return self.send_data({},401)
            key=req.get('id')
            with sqlite3.connect(DB) as db:
                if action=='save' and valid(req['post']):
                    if req['post']['category'] not in CATEGORIES:
                        previous=db.execute('SELECT content FROM posts WHERE id=?',(key,)).fetchone()
                        if not previous or json.loads(previous[0])['category'] != req['post']['category']:
                            return self.send_data({},400)
                    data=json.dumps(req['post'])
                    if key is None:
                        key=secrets.token_hex(16)
                        db.execute('INSERT INTO posts VALUES(?,?,?,?,0)',(key,'admin',int(time.time()*1000),data))
                    else:
                        db.execute('UPDATE posts SET content=? WHERE id=?',(data,key))
                elif action=='delete':
                    db.execute('DELETE FROM posts WHERE id=?',(key,))
                elif action=='view':
                    db.execute('UPDATE posts SET views=views+1 WHERE id=?',(key,))
                else:
                    return self.send_data({},400)
                if not db.total_changes:
                    return self.send_data({},403)
            self.send_data({'id':key})
        except (ValueError,TypeError,KeyError,sqlite3.ProgrammingError):
            self.send_data({},400)

if __name__=='__main__':
    with sqlite3.connect(DB) as db:
        db.execute('CREATE TABLE IF NOT EXISTS posts(id TEXT PRIMARY KEY,owner TEXT,created INTEGER,content TEXT,views INTEGER)')
    address=(os.getenv('NEWS_HOST','127.0.0.1'),int(os.getenv('NEWS_PORT','8000')))
    server=ThreadingHTTPServer(address,Handler)
    print('Admin code:', ADMIN_CODE, flush=True)
    print('http://%s:%s'%address,flush=True)
    server.serve_forever()

