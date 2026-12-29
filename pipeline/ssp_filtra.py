"""Stream an SSP-SP SPDadosCriminais xlsx and keep only Sorocaba rows. usage: in.xlsx sheetN out.csv"""
import sys,zipfile,re,csv,html
src,sheet,out=sys.argv[1:4]
z=zipfile.ZipFile(src)
ss=[]
raw=z.read('xl/sharedStrings.xml').decode('utf8')
for m in re.finditer(r'<si>(.*?)</si>|<si/>',raw,re.S):
    ss.append(html.unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>',m.group(1) or '',re.S))))
del raw
ids={i for i,s in enumerate(ss) if s.strip().upper()=='SOROCABA'}
pats=[b'<v>%d</v>'%i for i in ids]
cell=re.compile(rb'<c r="([A-Z]+)\d+"([^>]*?)(?:/>|>(.*?)</c>)',re.S)
def col(c):
    n=0
    for ch in c: n=n*26+ch-64
    return n-1
def parse(row):
    d={}
    for r,attr,body in cell.findall(row):
        if not body: continue
        v=re.search(rb'<v>(.*?)</v>',body,re.S)
        if v:
            v=v.group(1).decode('utf8'); d[col(r)]=ss[int(v)] if b't="s"' in attr else html.unescape(v)
        else:
            t=re.search(rb'<t[^>]*>(.*?)</t>',body,re.S)
            if t: d[col(r)]=html.unescape(t.group(1).decode('utf8'))
    return d
hdr=None;n=k=0
with z.open(f'xl/worksheets/{sheet}.xml') as f, open(out,'w',newline='',encoding='utf8') as o:
    w=csv.writer(o);buf=b''
    while True:
        b=f.read(1<<23)
        buf+=b
        rows=buf.split(b'</row>'); buf=rows.pop()
        for r in rows:
            n+=1
            if hdr is None:
                d=parse(r); hdr=[d.get(i,'') for i in range(max(d)+1)] if d else None
                if hdr: w.writerow(hdr)
                continue
            if any(p in r for p in pats):
                d=parse(r); w.writerow([d.get(i,'') for i in range(len(hdr))]); k+=1
        if not b: break
print(out,'rows',n,'kept',k,'\n  cols',hdr,flush=True)
