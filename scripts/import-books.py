"""Convert numeric position and move data only. See docs/classics.md."""
import contextlib, io, json, re, tempfile, sys, zipfile
from pathlib import Path

base = Path(sys.argv[1])
out = []
variations = []
def append(book, title, board, moves):
    if not moves or len(moves)%2 or len(board)!=90 or not set(board)<=set(".RNBAKCPrnbakcp"):
        return
    title = re.sub(r'[_\s]+',' ', title).strip()[:75]
    book = {"桔中秘全局谱":"橘中秘全局谱","橘中密":"橘中秘","事林广记（总2局）":"事林广记"}.get(book,book)
    out.append([book,title,board,moves])

def square(xy):
    x,y=map(int,xy)
    return x+9*y if x<9 and y<10 else 99

# Use a checkout of the public catalogue or a local cache of individual numeric files.
folders = {
    "end-games/An-Tu-Trai-Tuong-Hi-Pho": "隐秀斋象戏谱",
    "end-games/Bach-Bien-Tuong-Ky-Pho": "百变象棋谱",
    "end-games/Dao-Tinh-Dat-Thu": "陶情逸趣",
    "end-games/Ho-Nhai-Tap": "湖涯集",
    "end-games/Lan-Kha-Than-Co": "烂柯神机",
    "end-games/Mong-Nhap-Than-Co": "梦入神机",
    "end-games/Ne-Ma-Do-Khang-Vuong": "泥马渡康王",
    "end-games/Quat-Trung-Bi-Tan-Cuc-Pho": "橘中秘残局谱",
    "end-games/Tam-Vo-Tan-Bien": "心武残编",
    "end-games/Thao-Luoc-Nguyen-Co-Tan-Cuc-Pho": "韬略元机残局谱",
    "end-games/Thich-Tinh-Nha-Thu": "适情雅趣",
    "end-games/Tieu-Song-Dat-Pham": "蕉窗逸品",
    "end-games/Tieu-Truc-Trai": "蕉竹斋",
    "end-games/Truc-Huong-Trai-Ky-Pho": "竹香斋象棋谱",
    "opening/Kim-Bang-Thap-Bat-Bien": "金鹏十八变",
    "opening/Mai-Hoa-Bien-Phap-Pho": "梅花变法谱",
    "opening/Mai-Hoa-Pho-Ngo-Mai-Thanh-Trieu-Thanh": "梅花谱",
    "opening/Mai-Hoa-Pho-Ngo-Thi": "吴氏梅花谱",
    "opening/Mai-Hoa-Pho-Sung-Ban-Duong": "善庆堂重订梅花",
    "opening/Mai-Hoa-Pho-Thien-Khanh-Duong": "崇本堂梅花秘谱",
    "opening/Mai-Hoa-Tuyen": "梅花泉",
    "opening/Nhuong-Don-Song-Ma-Cuc-Bi-Quyet": "饶单双马局秘诀",
    "opening/Phan-Hoa-Mai-Pho": "反梅花谱",
    "opening/Quat-Trung-Bi-Toan-Cuc-Pho": "桔中秘全局谱",
    "opening/Quat-Trung-Bi": "橘中密",
    "opening/Quy-Thu-Bach-Cuc": "百局象棋谱",
    "opening/Thao-Luoc-Nguyen-Co-Toan-Cuc-Pho": "韬略元机全局谱",
    "opening/Tu-Xuan-Dong-Lai-Vo-Dich-Thu": "自出洞来无敌手",
    "opening/Vo-Song-Pham-Mai-Hoa-Pho": "无双品梅花谱",
    "puzzles/Truc-Huong-Trai": "竹香斋格式",
    "puzzles/Giang-Ho-Bat-Dai-Bai-Cuc": "江湖八大名局",
    "puzzles/Quy-Thu-Bach-Cuc": "百局象棋谱",
    "puzzles/Tu-Dai-Danh-Cuc": "四大名局",
    "puzzles/Uyen-Tham-Hai-Khoat": "渊深海阔"
}
def records():
    cache = base/'sources.json'
    if cache.exists():
        for key,(book,title,_) in json.loads(cache.read_text()).items():
            yield base/'raw'/key,book,title
        return
    for directory, book in folders.items():
        register = base/'build'/(directory+'.register.json')
        if not register.is_file():continue
        for title in json.loads(register.read_text())['details']:
            if Path(title).name != title:continue
            yield base/'data'/directory/title,book,title

for f,book,title in records():
    if not f.exists():continue
    text=f.read_text(encoding='utf-8-sig',errors='replace')
    def field(tag):
        m=re.search(r'\[DhtmlXQ_'+tag+r'\](\d+)',text)
        return m[1] if m else ''
    initial, path=field('binit'),field('movelist')
    if len(initial)!=64 or len(path)%4:continue
    board=['.']*90
    for piece,xy in zip('RNBAKABNRCCPPPPPrnbakabnrccppppp',re.findall('..',initial)):
        if xy=='99':continue
        i=square(xy)
        if i>89 or board[i]!='.':break
        board[i]=piece
    else:
        start=''.join(board)
        append(book,title,start,list(map(square,re.findall('..',path))))
        # Parent ID, 1-based move replaced, variation ID. Some sources have nested alternatives.
        branches={0:path}
        for parent,ply,n,moves in re.findall(r'\[DhtmlXQ_move_(\d+)_(\d+)_(\d+)\](\d+)',text):
            base_line=branches.get(int(parent))
            offset=(int(ply)-1)*4
            if base_line is None or not 0<=offset<=len(base_line) or len(moves)%4:continue
            line=branches[int(n)]=base_line[:offset]+moves
            variations.append((book,f"{title} · 变{n}",start,list(map(square,re.findall('..',line)))))

if (base/'xqf.zip').exists():
    from cchess.read_xqf import read_from_xqf
    with zipfile.ZipFile(base/'xqf.zip') as z, tempfile.TemporaryDirectory() as tmp:
        for entry in z.namelist():
            parts=entry.split('/')[1:]
            if len(parts)<3 or not entry.lower().endswith('.xqf'):continue
            category,book=parts[:2]
            if not ((category=='全局' and '大师' not in book) or (category=='残局' and book in ['适情雅趣','烂柯神机','象局汇存'])):continue
            file=Path(tmp)/'one.xqf'
            file.write_bytes(z.read(entry))
            try:
                with contextlib.redirect_stdout(io.StringIO()):
                    g=read_from_xqf(str(file))
                    board=''.join(g.init_board.get_fench((x,y)) or '.' for y in range(9,-1,-1) for x in range(9))
                    m=g.first_move
                    path=[]
                    while m and len(path)<2000:
                        for x,y in (m.p_from,m.p_to):path.append(x+(9-y)*9)
                        m=m.next_move
                    if m:continue
            except (ValueError,IndexError,AssertionError,AttributeError,TypeError,KeyError):continue
            append(book,Path(entry).stem,board,path)
print(len(out), 'source main lines,',len(variations),'source variations')
for row in variations:
    append(*row)
if not out:
    raise SystemExit("No lines parsed. Check the catalogue directory and xqf.zip.")
(base/'lines.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print(len(out),'candidates')
