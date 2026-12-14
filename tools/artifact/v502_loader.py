import json
ed=json.load(open('/root/art/edits502.json'))
mods={}
for e,n in [(ed[0],'ag'),(ed[1],'A1'),(ed[2],'cz')]:
    t=e['new_text']; pre=n+'='; suf=','+n+'_v501=(()=>()=>{'
    assert t.startswith(pre) and t.endswith(suf), n
    mods[n]=t[len(pre):-len(suf)]
js='self.__V502='+json.dumps({'cz':mods['cz'],'A1':mods['A1'],'ag':mods['ag']},ensure_ascii=True,separators=(',',':'))+';\n'
open('v502.js','w').write(js)
E1='cz=(()=>{const $v502=self.__V502;try{if($v502){new Function($v502.cz);new Function($v502.A1);new Function($v502.ag);self.__V502ok=1}}catch(e){console.warn("v502",e)}if(self.__V502ok)try{return eval($v502.cz)}catch(e){self.__V502ok=0;console.warn("v502 cz",e)}})()||(()=>{'
E2='ag=(()=>{if(self.__V502ok)try{return eval(self.__V502.ag)}catch(e){console.warn("v502 ag",e)}})()||(()=>{'
E3='A1=(()=>{if(self.__V502ok)try{return eval(self.__V502.A1)}catch(e){console.warn("v502 A1",e)}})()||(()=>{'
TAG_OLD='<script>\n(()=>{"use strict";(()=>{let e=null,s=0;'
TAG_NEW='<script src="v502.js"></script>'+TAG_OLD
edits=[{'old_text':TAG_OLD,'new_text':TAG_NEW},{'old_text':'cz=(()=>{','new_text':E1},{'old_text':'ag=(()=>{','new_text':E2},{'old_text':'A1=(()=>{','new_text':E3}]
json.dump(edits,open('edits.json','w'))
# test script: live v501 script + call A + eval edits + __T
s=open('/root/art/new_script.js',encoding='utf-8').read()
for e in [ed[3],ed[4]]+edits[1:]:
    assert s.count(e['old_text'])==1,e['old_text'][:30]; s=s.replace(e['old_text'],e['new_text'])

s=s.rstrip()
assert s.endswith('})()})();')
s=s[:-len('})();')]+';globalThis.__T={ag,A1,cz,ah,Pn,Id};})();'
open('test_ok.js','w').write(js+s)
open('test_noext.js','w').write(s)   # v502.js missing -> fallback
# also count in full html
h=open('/root/art/new.html',encoding='utf-8').read()
for e in edits: print(repr(e['old_text'][:25]), h.count(e['old_text']))
print(len(js))
