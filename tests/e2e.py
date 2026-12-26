import asyncio, hashlib, re
from playwright.async_api import async_playwright
import os, pathlib
OUT=str(pathlib.Path(__file__).parent/'out')+'/'
os.makedirs(OUT, exist_ok=True)
URL=os.environ.get('SITE_URL','http://127.0.0.1:8230/index.html')
BASE=URL.rsplit('/',1)[0]+'/'
PROJ,PREC,SOBRE,CONT=[BASE+p+'/' for p in ('projetos','precos','sobre','contato')]
fails=[]
def check(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
    if not cond: fails.append(name)

def lum(rgb):
    f=lambda c: c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4
    r,g,b=[f(v/255) for v in rgb]; return .2126*r+.7152*g+.0722*b
def cr(a,b):
    la,lb=lum(a),lum(b)
    if la<lb: la,lb=lb,la
    return (la+.05)/(lb+.05)
def parse(c):
    m=re.findall(r'[\d.]+',c); return [float(x) for x in m[:3]]

async def canvas_hash(pg):
    d=await pg.evaluate("document.getElementById('bg').toDataURL()")
    return hashlib.md5(d.encode()).hexdigest()

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ENDPOINT='https://formspree.io/f/moejlkky'
        async def _block_formspree(route): await route.abort()   # nunca falar com o Formspree de verdade
        _orig_new_context=b.new_context
        async def _new_context(**kw):
            c=await _orig_new_context(**kw)
            await c.route('https://formspree.io/**', _block_formspree)
            return c
        b.new_context=_new_context
        # ---------- desktop dark PT ----------
        ctx=await b.new_context(viewport={'width':1440,'height':900}, color_scheme='dark', locale='pt-BR')
        pg=await ctx.new_page()
        logs=[]
        pg.on('console', lambda m: logs.append((m.type,m.text)))
        pg.on('pageerror', lambda e: logs.append(('pageerror',str(e))))
        pg.on('requestfailed', lambda r: logs.append(('requestfailed',r.url,r.failure)) if 'ERR_ABORTED' not in (r.failure or '') else None)   # trocar de página cancela imagens a caminho
        pg.on('response', lambda r: logs.append(('http',r.status,r.url)) if r.status>=400 else None)
        await pg.goto(URL)
        await pg.evaluate("document.documentElement.style.scrollBehavior='auto'")
        check('html lang pt-BR', await pg.evaluate("document.documentElement.lang")=='pt-BR')
        check('theme dark by default', await pg.evaluate("document.documentElement.dataset.theme")=='dark')
        await pg.wait_for_timeout(300)
        h1=await canvas_hash(pg); await pg.wait_for_timeout(2600); h2=await canvas_hash(pg); await pg.wait_for_timeout(700); h3=await canvas_hash(pg)
        check('canvas animates (intro + waves change between frames)', h1!=h2 and h2!=h3)
        # pause
        await pg.click('#anim-btn'); await pg.wait_for_timeout(200)
        check('pause button aria-pressed', await pg.get_attribute('#anim-btn','aria-pressed')=='true')
        a=await canvas_hash(pg); await pg.wait_for_timeout(800); c=await canvas_hash(pg)
        check('paused: frames identical', a==c)
        check('pause label changes', 'Retomar' in await pg.get_attribute('#anim-btn','aria-label'))
        await pg.click('#anim-btn'); await pg.wait_for_timeout(900); d=await canvas_hash(pg)
        check('resume: frames change again', d!=c)
        # horizontal scroll
        check('no horizontal scroll (desktop)', await pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth"))
        # theme toggle
        await pg.click('#theme-btn'); await pg.wait_for_timeout(300)
        check('theme -> light', await pg.evaluate("document.documentElement.dataset.theme")=='light')
        check('theme persisted', await pg.evaluate("localStorage.getItem('bt-theme')")=='light')
        check('theme label updated', 'escuro' in await pg.get_attribute('#theme-btn','aria-label'))
        bgc=parse(await pg.evaluate("getComputedStyle(document.documentElement).backgroundColor"))
        check('light bg is white', bgc==[255,255,255], bgc)
        # canvas redraws for light: line colors should be dark
        await pg.screenshot(path=OUT+'d-light-hero.png')
        # contrast numerically (light)
        async def pair(sel, prop='color'):
            return parse(await pg.evaluate(f"getComputedStyle(document.querySelector('{sel}')).{prop}"))
        for name,sel,onde in [('lead','.lead',URL),('nav link','.nav a:not([aria-current])',URL),('section lead','.section-lead',URL),('service p','.service p',URL),('peek p','.peek p',URL),('footer','.footer-row p',URL),('muted tag','.tags li:not(.tag-own)',PROJ),('tag-own','.tag-own',PROJ),('email label','.email-label',CONT)]:
            if pg.url!=onde: await pg.goto(onde)
            col=await pair(sel); ratio=cr(col,[255,255,255]); check(f'light contrast {name} >=4.5', ratio>=4.5, f'{ratio:.2f}')
        # btn primary
        col=await pair('.btn-primary'); bgb=await pair('.btn-primary','backgroundColor'); check('light primary btn contrast', cr(col,bgb)>=4.5, f'{cr(col,bgb):.2f}')
        edge=parse(await pg.evaluate("getComputedStyle(document.querySelector('#f-name')).borderTopColor"))
        check('light input border >=3', cr(edge,[255,255,255])>=3, f'{cr(edge,[255,255,255]):.2f}')
        # dark again
        await pg.click('#theme-btn'); await pg.wait_for_timeout(300)
        for name,sel,onde in [('lead','.lead',URL),('nav link','.nav a:not([aria-current])',URL),('footer','.footer-row p',URL),('muted tag','.tags li:not(.tag-own)',PROJ),('tag-own','.tag-own',PROJ),('email label','.email-label',CONT)]:
            if pg.url!=onde: await pg.goto(onde)
            col=await pair(sel); ratio=cr(col,[0,0,0]); check(f'dark contrast {name} >=4.5', ratio>=4.5, f'{ratio:.2f}')
        col=await pair('.btn-primary'); bgb=await pair('.btn-primary','backgroundColor'); check('dark primary btn contrast', cr(col,bgb)>=4.5, f'{cr(col,bgb):.2f}')
        edge=parse(await pg.evaluate("getComputedStyle(document.querySelector('#f-name')).borderTopColor"))
        check('dark input border >=3', cr(edge,[0,0,0])>=3, f'{cr(edge,[0,0,0]):.2f}')
        # ---------- language ----------
        await pg.goto(URL)
        await pg.click('[data-lang="en"]'); await pg.wait_for_timeout(300)
        check('html lang en', await pg.evaluate("document.documentElement.lang")=='en')
        check('h1 in English', 'Your business website' in await pg.inner_text('h1'))
        check('title in English', 'web and software development' in await pg.title())
        await pg.goto(PROJ); await pg.wait_for_timeout(200)
        check('img alt translated', 'Top of the website for Sol da Vila' in await pg.get_attribute('#case-1 img','alt'))
        await pg.goto(CONT); await pg.wait_for_timeout(200)
        check('placeholder translated', 'What do you want' in await pg.get_attribute('#f-msg','placeholder'))
        await pg.goto(URL); await pg.wait_for_timeout(200)
        check('meta desc translated', 'web and software developer' in await pg.get_attribute('meta[name=description]','content'))
        check('theme label EN', 'Switch to' in await pg.get_attribute('#theme-btn','aria-label'))
        missing=await pg.evaluate("""()=>{const out=[];document.querySelectorAll('[data-i18n]').forEach(e=>{const k=e.getAttribute('data-i18n'); if(e.textContent===k) out.push(k)});return out}""")
        check('no raw i18n keys visible in EN', not missing, missing)
        await pg.screenshot(path=OUT+'d-dark-en-hero.png')
        await pg.reload(); await pg.wait_for_timeout(400)
        check('language persists after reload', await pg.evaluate("document.documentElement.lang")=='en')
        await pg.click('[data-lang="pt"]'); await pg.wait_for_timeout(200)
        check('back to PT', 'O site do seu negócio' in await pg.inner_text('h1'))
        # ---------- vitrine de projetos (abas) ----------
        await pg.goto(PROJ); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.showcase').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(300)
        check('tabs: 22 tabs built, tablist visible', await pg.evaluate("document.querySelectorAll('[role=tab]').length")==22 and await pg.evaluate("[...document.querySelectorAll('.tabs')].map(t=>!t.hidden).join()")=='true,true')
        groups=await pg.evaluate("[...document.querySelectorAll('.case-group')].map(g=>g.querySelector('.group-title').textContent+':'+[...g.querySelectorAll('.case')].map(c=>c.id.slice(5)).join()).join('|')")
        check('groups: systems and websites, each with its projects', groups=='Sites:12,13,18,1,5,6,7,9,14,15,23|Sistemas próprios:8,2,3,10,11,16,17,19,20,21,22', groups)
        check('tabs: first of each group selected, only its panel visible', await pg.evaluate("[...document.querySelectorAll('.case')].map(c=>!c.hidden).join()")=='true,false,false,false,false,false,false,false,false,false,false,true,false,false,false,false,false,false,false,false,false,false' and await pg.get_attribute('#tab-8','aria-selected')=='true' and await pg.get_attribute('#tab-12','aria-selected')=='true')
        check('tabs: roving tabindex', await pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(t=>t.tabIndex).join()")=='0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1')
        check('tabs: aria links (controls/labelledby)', await pg.evaluate("[...document.querySelectorAll('[role=tab]')].every(t=>document.getElementById(t.getAttribute('aria-controls')).getAttribute('aria-labelledby')===t.id)"))
        names=await pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(t=>t.textContent).join('|')")
        check('tabs: names are the 22 projects', names=='Olmira|Prumo e Cota|Nuvale|Modelo de site|Yakisoba Lucky|Feirinha|Barro Vivo|Agendamento|Pousada Vento Leste|Varanda Consultoria|Olmira para Nuvemshop|Lia 2.0|Auditor de sites|Plataforma de cursos|Coleta|Aprova|Leitor de notas|Captação de leads|Próximo Busão|Matiz|Turno|Turno API', names)
        shown="[...document.querySelectorAll('[role=tab]')].filter(t=>t.offsetWidth).map(t=>t.id.slice(4)).join()"
        check('featured: three tabs per group at first', await pg.evaluate(shown)=='12,13,18,8,11,17', await pg.evaluate(shown))
        await pg.focus('#tab-8'); await pg.keyboard.press('ArrowRight')
        check('featured: arrow skips hidden tabs', await pg.evaluate("document.activeElement.id")=='tab-11'); await pg.keyboard.press('Home')
        await pg.click('#projetos-sistemas .show-all')
        check('featured: "Ver todos" shows the whole group, hides itself and moves focus', await pg.evaluate(shown)=='12,13,18,8,2,3,10,11,16,17,19,20,21,22' and not await pg.is_visible('#projetos-sistemas .show-all') and await pg.evaluate("document.activeElement.id")=='tab-2')
        check('tabs: none cut off when all are shown', await pg.evaluate("[...document.querySelectorAll('.tabs')].every(t=>t.scrollWidth<=t.clientWidth+2)"))
        await pg.click('#tab-3'); await pg.wait_for_timeout(300)
        check('tabs: click switches panel, other group untouched', await pg.is_visible('#case-3') and not await pg.is_visible('#case-8') and await pg.is_visible('#case-12') and await pg.get_attribute('#tab-3','aria-selected')=='true')
        await pg.click('#tab-2'); await pg.wait_for_timeout(300)
        check('tabs: image of tab 2 loaded', await pg.evaluate("(()=>{const i=document.querySelector('#case-2 img');return i.complete&&i.naturalWidth>0})()"))
        await pg.focus('#tab-2'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(200)
        check('tabs: ArrowRight -> tab 3 selected and focused', await pg.get_attribute('#tab-3','aria-selected')=='true' and await pg.evaluate("document.activeElement.id")=='tab-3')
        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(200)
        check('tabs: ArrowRight -> tab 10', await pg.get_attribute('#tab-10','aria-selected')=='true')
        await pg.keyboard.press('End'); await pg.wait_for_timeout(200)
        check('tabs: End -> last tab of the group', await pg.get_attribute('#tab-22','aria-selected')=='true')
        await pg.keyboard.press('Home'); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(200)
        check('tabs: ArrowLeft wraps to last', await pg.get_attribute('#tab-22','aria-selected')=='true')
        fict=await pg.evaluate("[...document.querySelectorAll('.case')].map(c=>c.querySelector('.tag-own')?c.querySelector('.tag-own').textContent:'').join('|')")
        check('cases: fictional brands/data labelled (auditor is a real tool)', fict=='marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia|marca fictícia||dados fictícios|dados fictícios|dados fictícios|dados fictícios|dados fictícios|dados fictícios|dados fictícios|dados fictícios|dados fictícios', fict)
        imgs=await pg.evaluate("[...document.querySelectorAll('.case')].map(c=>c.querySelector('img')).map(i=>{const p=i.closest('.case');p.hidden=false;const ok=i.complete&&i.naturalWidth>0;p.hidden=!ok&&false;return ok})")
        check('tabs: first image of all 22 cases loads', all(imgs), imgs)
        await pg.click('#projetos-sites .show-all')
        await pg.click('#tab-1')
        await pg.click('[data-lang="en"]'); await pg.wait_for_timeout(200)
        check('groups: titles (tablist labels) translated', await pg.evaluate("[...document.querySelectorAll('.tabs')].map(t=>document.getElementById(t.getAttribute('aria-labelledby')).textContent).join('|')")=='Websites|My own systems')
        alts=await pg.evaluate("[...document.querySelectorAll('.case')].map(c=>c.querySelector('img').alt)")
        check('cases: EN alt + tags translated', 'Site auditor report' in alts[12] and 'Olmira home page' in alts[0] and 'Prumo e Cota home page' in alts[1] and 'Top of the Feirinha' in alts[5] and 'Top of the Barro Vivo' in alts[6] and 'The Lia panel' in alts[11] and await pg.inner_text('#case-6 .tag-own')=='fictional brand' and await pg.inner_text('#case-3 .tag-own')=='sample data', alts)
        tabsEn=await pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(t=>t.textContent).join('|')")
        check('tabs: names follow language', '|Lia 2.0|Site auditor|Course platform|' in tabsEn, tabsEn)
        links=await pg.evaluate("[...document.querySelectorAll('.case-links a:not([data-buy])')].map(a=>a.getAttribute('href')).join(' ')")
        check('cases: demo and GitHub links', links=='https://olmira.bittracos.workers.dev/ https://github.com/betobelch/olmira https://prumo-e-cota.bittracos.workers.dev/ https://github.com/betobelch/prumo-e-cota https://nuvale.bittracos.workers.dev/ https://github.com/betobelch/nuvale /demos/sol-da-vila/ /demos/roda-livre/ /demos/barro-vivo/ https://github.com/betobelch/barro-vivo /demos/agendamento/ https://github.com/betobelch/agendamento-demo https://pousada-vento-leste.bittracos.workers.dev/ https://github.com/betobelch/pousada-vento-leste https://varanda-consultoria.bittracos.workers.dev/ https://github.com/betobelch/varanda-consultoria /demos/olmira-nuvemshop/ https://github.com/betobelch/olmira-nuvemshop https://github.com/betobelch/lia-atendimento /demos/plataforma-de-cursos/ /demos/coleta/referencia/ https://github.com/betobelch/coleta /demos/aprova/ https://github.com/betobelch/aprova /demos/leitor-notas/ https://github.com/betobelch/leitor-notas /demos/captacao-leads/ https://github.com/betobelch/captacao-leads /demos/proximo-busao/ https://github.com/betobelch/proximo-busao /demos/matiz/ https://github.com/betobelch/matiz https://turno.bittracos.workers.dev/ https://github.com/betobelch/turno https://github.com/betobelch/turno-api', links)
        check('carousel: all 22 cases have one', await pg.evaluate("document.querySelectorAll('.carousel').length")==22 and await pg.evaluate("[...document.querySelectorAll('.case')].every(c=>c.querySelector('.carousel'))"))
        await pg.click('#tab-1'); await pg.click('#case-1 .carousel-next'); await pg.wait_for_timeout(700)
        check('carousel: next arrow shows image 2', await pg.inner_text('#case-1 .carousel-count')=='2 / 5' and await pg.inner_text('#case-1 .carousel-cap')=='Menu with ordering over WhatsApp')
        await pg.click('#case-1 .carousel-prev'); await pg.wait_for_timeout(700); await pg.click('#case-1 .carousel-prev'); await pg.wait_for_timeout(700)
        check('carousel: prev arrow wraps to the last image', await pg.inner_text('#case-1 .carousel-count')=='5 / 5')
        raw=await pg.evaluate("[...document.querySelectorAll('.case [data-i18n]')].filter(e=>e.textContent===e.getAttribute('data-i18n')).length")
        check('cases: no raw keys in EN', raw==0)
        await pg.click('[data-lang="pt"]')
        # ---------- perguntas frequentes e privacidade ----------
        await pg.goto(PREC); await pg.wait_for_timeout(300)
        check('faq: eleven questions, answers closed', await pg.evaluate("document.querySelectorAll('.faq-item').length")==11 and not await pg.is_visible('.faq-item p'))
        await pg.focus('.faq-item summary'); await pg.keyboard.press('Enter')
        check('faq: keyboard opens the answer', await pg.is_visible('.faq-item p'))
        await pg.goto(CONT); await pg.wait_for_timeout(300)
        check('privacy: notice visible by the form', 'só para responder' in await pg.inner_text('.privacy'))
        await pg.click('.privacy summary')
        check('privacy: details open and name the form service', 'Formspree' in await pg.inner_text('.privacy'))
        # ---------- form ----------
        await pg.evaluate("document.getElementById('contato').scrollIntoView()")
        await pg.click('#submit-btn'); await pg.wait_for_timeout(200)
        check('form: 3 field errors shown', await pg.evaluate("[...document.querySelectorAll('.field-error')].filter(e=>!e.hidden&&e.textContent).length")==3)
        check('form: focus goes to first invalid', await pg.evaluate("document.activeElement.id")=='f-name')
        await pg.fill('#f-name','Ana'); await pg.fill('#f-email','ana@@x'); await pg.fill('#f-msg','Quero um site.')
        await pg.click('#submit-btn'); await pg.wait_for_timeout(200)
        check('form: invalid email message', 'e-mail válido' in await pg.inner_text('#f-email-err'))
        sent0=[]
        async def ok_fs(route):
            sent0.append((route.request.url, route.request.method))
            await route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin':'*'}, body='{"ok":true}')
        await pg.route('https://formspree.io/**', ok_fs)
        await pg.fill('#f-email','ana@exemplo.com'); await pg.click('#submit-btn'); await pg.wait_for_timeout(500)
        st=await pg.inner_text('#form-status')
        check('form: real page posts to the configured Formspree endpoint (simulated reply)', sent0==[(ENDPOINT,'POST')] and 'enviada' in st, (sent0, st))
        await pg.click('[data-lang="en"]'); await pg.wait_for_timeout(200)
        check('form status follows language', 'Message sent' in await pg.inner_text('#form-status'))
        await pg.click('[data-lang="pt"]')
        await pg.screenshot(path=OUT+'d-dark-form-state.png')
        # copy email
        await ctx.grant_permissions(['clipboard-read','clipboard-write'])
        await pg.click('#copy-btn'); await pg.wait_for_timeout(300)
        check('copy email feedback', 'copiado' in (await pg.inner_text('#copy-status')).lower())
        clip=await pg.evaluate("navigator.clipboard.readText()")
        check('copied address is the studio email', clip=='bittracos@gmail.com', clip)
        # ---------- contato: e-mail, Instagram, CSP ----------
        check('email shown in contact', await pg.inner_text('#email-addr')=='bittracos@gmail.com')
        ig=await pg.evaluate("[...document.querySelectorAll('a[href*=\"instagram.com\"]')].map(a=>[a.href,a.target,a.rel])")
        check('instagram links (contact + footer) open safely', len(ig)==2 and all(x[0]=='https://www.instagram.com/bit_tracos/' and x[1]=='_blank' and 'noopener' in x[2] and 'noreferrer' in x[2] for x in ig), ig)
        csp=await pg.get_attribute('meta[http-equiv="Content-Security-Policy"]','content')
        check('csp allows only formspree.io for connect-src', "connect-src 'self' https://formspree.io;" in csp and 'unsafe' not in csp, csp)
        foot=(await pg.inner_text('footer')).upper(); check('no CNPJ/MEI in footer', not re.search(r'\b(CNPJ|MEI)\b', foot))
        # keyboard focus visible
        await pg.goto(URL); await pg.wait_for_timeout(300)
        await pg.evaluate("document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0,0)"); await pg.wait_for_timeout(200)
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(100)
        sk=await pg.evaluate("(()=>{const e=document.activeElement;const r=e.getBoundingClientRect();return [e.className, r.top>=0]})()")
        check('skip link focusable and visible', sk[0]=='skip' and sk[1], sk)
        await pg.keyboard.press('Tab')
        ow=await pg.evaluate("getComputedStyle(document.activeElement).outlineStyle+' '+getComputedStyle(document.activeElement).outlineWidth")
        check('focus outline present', 'solid' in ow, ow)
        # logs
        bad=[l for l in logs if l[0] in ('error','warning','pageerror','requestfailed') or l[0]=='http']
        check('console/network clean (desktop)', not bad, bad)

        # ---------- formulário com endereço do Formspree (simulado: nenhuma chamada real) ----------
        src=pathlib.Path(__file__).parent.parent/'assets'/'js'/'main.js'
        src_txt=src.read_text(encoding='utf-8')
        check('main.js has the Formspree endpoint set', "var FORM_ENDPOINT = '"+ENDPOINT+"';" in src_txt)
        pf=await ctx.new_page(); sent=[]; flogs=[]
        pf.on('console', lambda m: flogs.append((m.type,m.text)))
        async def fake_fs(route):
            sent.append((route.request.method, route.request.headers, route.request.post_data))
            await route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin':'*'}, body='{"ok":true}')
        await pf.route('https://formspree.io/**', fake_fs)
        await pf.goto(CONT); await pf.wait_for_timeout(500)
        await pf.fill('#f-name','Ana'); await pf.fill('#f-email','ana@exemplo.com'); await pf.fill('#f-msg','Quero um site.')
        await pf.click('#submit-btn'); await pf.wait_for_timeout(600)
        check('formspree: one POST with JSON body and Accept json', len(sent)==1 and sent[0][0]=='POST' and 'application/json' in sent[0][1].get('accept','') and 'application/json' in sent[0][1].get('content-type',''), sent)
        check('formspree: body has name, email, message', sent and '"name":"Ana"' in sent[0][2] and '"email":"ana@exemplo.com"' in sent[0][2] and '"message":"Quero um site."' in sent[0][2])
        check('formspree: body carries empty _gotcha', '"_gotcha":""' in sent[0][2])
        check('formspree: success message and form cleared', 'enviada' in (await pf.inner_text('#form-status')).lower() and await pf.input_value('#f-name')=='' and not await pf.is_disabled('#submit-btn'))
        csp_err=[l for l in flogs if 'Content Security Policy' in l[1] or 'Refused to connect' in l[1]]
        check('formspree: CSP did not block the request', not csp_err, csp_err)
        # campo-isca: invisível, fora da ordem de tabulação, e preenchido = nenhum envio
        hp=await pf.evaluate("(()=>{const e=document.getElementById('f-gotcha');const r=e.getBoundingClientRect();return {tab:e.tabIndex,left:r.left,aria:!!e.closest('[aria-hidden=true]'),name:e.name}})()")
        check('honeypot: offscreen, tabindex -1, aria-hidden, named _gotcha', hp['tab']==-1 and hp['left']<-1000 and hp['aria'] and hp['name']=='_gotcha', hp)
        before=len(sent)
        await pf.evaluate("document.getElementById('f-gotcha').value='spam'")
        await pf.fill('#f-name','Bot'); await pf.fill('#f-email','bot@x.com'); await pf.fill('#f-msg','compre agora')
        await pf.click('#submit-btn'); await pf.wait_for_timeout(500)
        check('honeypot: filled field sends nothing', len(sent)==before, len(sent)-before)
        await pf.evaluate("document.getElementById('f-gotcha').value=''")
        await pf.unroute('https://formspree.io/**')
        async def fail_fs(route): await route.fulfill(status=500, headers={'access-control-allow-origin':'*'}, body='{}')
        await pf.route('https://formspree.io/**', fail_fs)
        await pf.fill('#f-name','Ana'); await pf.fill('#f-email','ana@exemplo.com'); await pf.fill('#f-msg','Quero um site.')
        await pf.click('#submit-btn'); await pf.wait_for_timeout(600)
        check('formspree: server error shows failure message and keeps the text', 'Não foi possível enviar' in await pf.inner_text('#form-status') and await pf.input_value('#f-msg')=='Quero um site.')
        await pf.close()
        # ramo sem endereço (main.js alterado só neste teste): aviso honesto, sem chamada
        import re as _re
        empty=_re.sub(r"var FORM_ENDPOINT = '[^']*';", "var FORM_ENDPOINT = '';", src_txt)
        pn=await ctx.new_page(); calls=[]
        async def fake_main2(route): await route.fulfill(status=200, content_type='application/javascript', body=empty)
        async def count_fs(route):
            calls.append(route.request.url); await route.abort()
        await pn.route('**/assets/js/main.js', fake_main2); await pn.route('https://formspree.io/**', count_fs)
        await pn.goto(CONT); await pn.wait_for_timeout(400)
        await pn.fill('#f-name','Ana'); await pn.fill('#f-email','ana@exemplo.com'); await pn.fill('#f-msg','Quero um site.')
        await pn.click('#submit-btn'); await pn.wait_for_timeout(300)
        check('form: honest message and no request when endpoint is empty', 'ainda não está ativo' in await pn.inner_text('#form-status') and not calls, calls)
        await pn.close()
        await ctx.close()

        # ---------- idioma padrão, 404, favicon, OG, arquivos de publicação ----------
        base=URL.rsplit('/',1)[0]
        ROOT=pathlib.Path(__file__).parent.parent
        cx=await b.new_context(viewport={'width':1280,'height':800}, locale='en-US')
        pe=await cx.new_page(); elogs=[]
        pe.on('console', lambda m: elogs.append((m.type,m.text)))
        await pe.goto(URL); await pe.wait_for_timeout(500)
        check('default language is PT even in an English browser', await pe.evaluate("document.documentElement.lang")=='pt-BR' and 'O site do seu negócio' in await pe.inner_text('h1'))
        await pe.click('[data-lang="en"]'); await pe.wait_for_timeout(200)
        check('chosen EN language still wins', 'Your business website' in await pe.inner_text('h1'))
        meta=await pe.evaluate("""()=>{const g=s=>document.querySelector(s);const at=(s,a)=>g(s)&&g(s).getAttribute(a);return {
          ico:at('link[rel=icon][sizes="32x32"]','href'),
          svg:at('link[rel=icon][type="image/svg+xml"]','href'),
          apple:at('link[rel=apple-touch-icon]','href'),
          og:['og:type','og:title','og:description','og:url','og:image','og:image:width','og:image:height','og:image:alt','og:locale'].map(k=>[k,!!g('meta[property="'+k+'"]')]),
          tw:at('meta[name="twitter:card"]','content'),
          canon:at('link[rel=canonical]','href'),
          ogimg:at('meta[property="og:image"]','content'), ogurl:at('meta[property="og:url"]','content'),
          themes:[...document.querySelectorAll('meta[name=theme-color]')].map(m=>m.media)}}""")
        check('head: icons, apple-touch, twitter card', meta['ico']=='/favicon.ico' and meta['svg']=='/assets/img/favicon.svg' and meta['apple']=='/apple-touch-icon.png' and meta['tw']=='summary_large_image', meta)
        check('head: all OG tags present', all(v for _,v in meta['og']), meta['og'])
        check('head: canonical/og:url/og:image share one domain token', meta['canon']=='https://any.bittracos.workers.dev/' and meta['ogurl']=='https://any.bittracos.workers.dev/' and meta['ogimg']=='https://any.bittracos.workers.dev/assets/img/og-olmira.png', meta)
        check('head: theme-color for light and dark', len(meta['themes'])==2, meta['themes'])
        dims=await pe.evaluate("""async()=>{const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight]);i.onerror=()=>r(null);i.src=s});
          return {og:await load('assets/img/og-olmira.png'),apple:await load('apple-touch-icon.png'),svg:await load('assets/img/favicon.svg')}}""")
        check('og-image is 1200x630, apple-touch 180x180, svg favicon loads', dims['og']==[1200,630] and dims['apple']==[180,180] and dims['svg'] is not None, dims)
        rsp=await pe.request.get(base+'/favicon.ico'); check('favicon.ico served', rsp.ok, rsp.status)
        await pe.evaluate("localStorage.removeItem('bt-lang')")
        p4=await cx.new_page(); l4=[]
        p4.on('console', lambda m: l4.append((m.type,m.text)))
        await p4.goto(base+'/404.html'); await p4.wait_for_timeout(400)
        check('404: PT by default, noindex, home link', 'não encontrada' in (await p4.inner_text('h1')).lower() and await p4.get_attribute('meta[name=robots]','content')=='noindex' and await p4.get_attribute('.btn-primary','href')=='/')
        check('404: stylesheet applied (header sticky)', await p4.evaluate("getComputedStyle(document.querySelector('.site-header')).position")=='sticky')
        await p4.evaluate("localStorage.setItem('bt-lang','en')"); await p4.reload(); await p4.wait_for_timeout(400)
        check('404: English when EN was chosen', 'Page not found' in await p4.inner_text('h1') and await p4.evaluate("document.documentElement.lang")=='en' and 'Page not found' in await p4.title())
        await p4.screenshot(path=OUT+'404-en.png')
        bad4=[l for l in l4 if l[0] in ('error','warning','pageerror')]
        check('404: console clean', not bad4, bad4)
        await p4.close()
        badE=[l for l in elogs if l[0] in ('error','warning','pageerror')]
        check('en-US context: console clean', not badE, badE)
        await cx.close()
        hdr=(ROOT/'_headers').read_text(encoding='utf-8')
        mcsp=re.search(r'Content-Security-Policy" content="([^"]+)"', (ROOT/'index.html').read_text(encoding='utf-8')).group(1)
        hcsp=re.search(r'Content-Security-Policy: (.+)', hdr).group(1).strip()
        check('_headers CSP = meta CSP + frame-ancestors none', hcsp==mcsp+"; frame-ancestors 'none'", hcsp)
        need=('X-Content-Type-Options: nosniff','Referrer-Policy:','Permissions-Policy:','Strict-Transport-Security:','#https://:project.pages.dev/*','#  X-Robots-Tag: noindex')
        active=[l for l in hdr.splitlines() if not l.startswith('#')]
        check('_headers: security headers on; pages.dev noindex off (commented, ready for the custom domain)', all(k in hdr for k in need) and not any('pages.dev' in l for l in active))
        rules=[l for l in hdr.splitlines() if l and not l.startswith(('#',' '))]
        check('_headers within Cloudflare limits (<=100 rules, lines <=2000)', len(rules)<=100 and max(len(l) for l in hdr.splitlines())<=2000, len(rules))
        rb=(ROOT/'robots.txt').read_text(encoding='utf-8'); sm=(ROOT/'sitemap.xml').read_text(encoding='utf-8')
        check('robots.txt and sitemap.xml point to the same host token', 'Sitemap: https://any.bittracos.workers.dev/sitemap.xml' in rb and '<loc>https://any.bittracos.workers.dev/</loc>' in sm)

        # ---------- páginas ----------
        import subprocess
        r=subprocess.run(['node',str(ROOT/'tools/montar-paginas.mjs'),'--conferir'],capture_output=True,text=True,encoding='utf-8')
        check('pages: published files match paginas/', r.returncode==0, r.stderr.strip())
        cp=await b.new_context(viewport={'width':1280,'height':800}, locale='pt-BR', reduced_motion='reduce')
        pp=await cp.new_page(); plog=[]; vistos={}; titulos=set(); destinos=set()
        pp.on('console', lambda m: plog.append((pp.url,m.text)) if m.type in ('error','warning') else None)
        pp.on('pageerror', lambda e: plog.append((pp.url,str(e))))
        for nome in ('','projetos/','precos/','sobre/','contato/'):
            alvo=BASE+nome; rs=await pp.goto(alvo); await pp.wait_for_timeout(200)
            d=await pp.evaluate("""()=>{const hs=[...document.querySelectorAll('h1,h2,h3,h4')].map(h=>+h.tagName[1]);return {t:document.title,d:document.querySelector('meta[name=description]').content,
              h1:hs.filter(n=>n===1).length,salto:hs.some((n,i)=>i&&n>hs[i-1]+1),canon:document.querySelector('link[rel=canonical]').href,og:document.querySelector('meta[property="og:url"]').content,
              cur:[...document.querySelectorAll('.nav a[aria-current=page]')].map(a=>a.getAttribute('href')).join(),ids:[...document.querySelectorAll('[id]')].map(e=>e.id),
              links:[...document.querySelectorAll('a[href]')].map(a=>a.href)}}""")
            site='https://any.bittracos.workers.dev/'+nome
            check(f'page /{nome}: loads, one h1, no heading skipped, own title, canonical, menu mark', rs.ok and d['h1']==1 and not d['salto'] and d['t'] not in titulos and d['canon']==d['og']==site and d['cur']=='/'+nome and f'<loc>{site}</loc>' in sm, {k:d[k] for k in ('t','h1','salto','canon','cur')})
            titulos.add(d['t']); vistos[nome]=set(d['ids']); destinos|={(alvo,l) for l in d['links'] if l.startswith(BASE) and '/demos/' not in l}
            for w in (1440,768,390,320):
                await pp.set_viewport_size({'width':w,'height':800})
                sobra=await pp.evaluate("document.documentElement.scrollWidth-innerWidth"); check(f'page /{nome}: no horizontal scroll at {w}px', sobra<=0, sobra)
            await pp.click('#menu-btn'); await pp.click('[data-lang="en"]'); await pp.wait_for_timeout(100)
            crus=await pp.evaluate("[...document.querySelectorAll('[data-i18n]')].filter(e=>e.textContent===e.getAttribute('data-i18n')).map(e=>e.textContent)")
            check(f'page /{nome}: English title and no missing translation', not crus and await pp.title()!=d['t'] and not (await pp.title()).startswith('meta.'), crus)
            await pp.click('[data-lang="pt"]'); await pp.set_viewport_size({'width':1280,'height':800})
        ruins=[]
        for de,l in destinos:
            cam,_,anc=l[len(BASE):].partition('#')
            if cam not in vistos or (anc and anc not in vistos[cam]): ruins.append((de,l))
        check('pages: every internal link and anchor exists', len(destinos)>20 and not ruins, ruins)
        velhos={'cases':'projetos/','case-12':'projetos/#case-12','case-9':'projetos/#case-9','precos':'precos/','duvidas':'precos/#duvidas','sobre':'sobre/','processo':'sobre/#processo','contato':'contato/','privacidade':'contato/#privacidade'}
        erros=[]
        for anc,novo in velhos.items():
            await pp.goto('about:blank'); await pp.goto(BASE+'#'+anc)
            try: await pp.wait_for_url(BASE+novo,timeout=3000)
            except Exception: erros.append((anc,pp.url))
        check('pages: old one-page links lead to the new pages', not erros, erros)
        check('pages: console clean', not plog, plog)
        await cp.close()

        # ---------- botão Comprar (número de teste, nunca abre o WhatsApp de verdade) ----------
        from urllib.parse import urlsplit, parse_qs
        js=(pathlib.Path(__file__).parent.parent/'assets/js/main.js').read_text(encoding='utf-8')
        num=re.search(r"var WHATSAPP = '(.*)';",js).group(1)
        check('buy: configured number is empty or digits with country code', num=='' or re.fullmatch(r'55\d{10,11}',num) is not None)
        async def ctx_buy(n):
            c=await b.new_context(viewport={'width':1280,'height':900}, locale='pt-BR', reduced_motion='reduce')
            async def _main(route): await route.fulfill(content_type='text/javascript', body=re.sub(r"var WHATSAPP = '.*';", f"var WHATSAPP = '{n}';", js))
            await c.route('**/assets/js/main.js', _main)
            await c.route('https://wa.me/**', lambda r: r.fulfill(content_type='text/html', body='ok'))
            return c
        cb=await ctx_buy('5500000000000')
        pb=await cb.new_page(); await pb.goto(PROJ)
        ids=await pb.evaluate("[...document.querySelectorAll('.case')].map(c=>c.id)")
        async def msgs(inicio):
            for cid in ids:
                nome=await pb.text_content(f'#{cid} h3'); u=urlsplit(await pb.get_attribute(f'#{cid} [data-buy]','href'))
                if u.netloc+u.path!='wa.me/5500000000000' or parse_qs(u.query)['text']!=[f'{inicio}{nome}\nhttps://any.bittracos.workers.dev/projetos/#{cid}']: return False
            return True
        check('buy: one button in every project card', await pb.evaluate("[...document.querySelectorAll('.case')].every(c=>c.querySelectorAll('[data-buy]').length===1)"))
        check('buy: label says site or system by group', await pb.evaluate("[...document.querySelectorAll('[data-buy]')].every(a=>a.textContent===(a.closest('#projetos-sites')?'Quero um site assim':'Quero um sistema assim'))"))
        check('buy: WhatsApp message has the project name and link', await msgs('Olá! Quero um projeto como este: '))
        precos_cards=await pb.evaluate("Object.fromEntries([...document.querySelectorAll('.case')].map(c=>['/projetos/#'+c.id,[c.querySelector('h3').textContent,(c.querySelector('.case-price')||{textContent:''}).textContent.replace(/\\s/g,' ')]]))")
        await pb.goto(PREC)
        planos=await pb.evaluate("[...document.querySelectorAll('.plan')].map(p=>[p.querySelector('h2').textContent,p.querySelector('strong').textContent,p.querySelector('.plan-time').textContent,new URL(p.querySelector('[data-plan]').href).searchParams.get('text')])")
        check('prices: three plans with price, time and WhatsApp message', [p[:3] for p in planos]==[['Site simples','R$ 450','Pronto em 3 a 5 dias úteis'],['Loja virtual','R$ 1.250','Pronta em 7 a 14 dias úteis'],['Sistema','R$ 2.100','Pronto em 15 a 20 dias úteis']] and all(p[3].endswith('quero um orçamento: '+p[0]) for p in planos), planos)
        loja=(await pb.text_content('.plan:nth-child(2)')).replace('\xa0',' ')
        check('prices: Olmira level price and time in its card and in the store plan', all(re.search(r'R\$ 4\.500 .*20 a 25 dias úteis',x) for x in (precos_cards['/projetos/#case-12'][1],loja)))
        ex=await pb.evaluate("[...document.querySelectorAll('.plan')].map(p=>[p.querySelector('.plan-ex a').getAttribute('href'),p.querySelector('strong').textContent.replace(/\\s/g,' '),p.querySelector('.plan-time').textContent.match(/\\d+ a \\d+ dias úteis/)[0]])")
        check('prices: every plan links an example whose card has the same price and time', [e[0] for e in ex]==['/projetos/#case-1','/projetos/#case-5','/projetos/#case-9'] and all(e[1] in precos_cards[e[0]][1] and e[2] in precos_cards[e[0]][1] for e in ex), ex)
        vis=[]
        for e in ex:
            await pb.goto(PREC); await pb.click(f'.plan-ex a[href="{e[0]}"]'); await pb.wait_for_url('**'+e[0]); await pb.wait_for_timeout(200); vis.append(await pb.is_visible(e[0].split('/')[-1]))
        check('prices: example links open their project', all(vis), vis)
        await pb.goto(CONT)
        async def topo(): return parse_qs(urlsplit(await pb.get_attribute('#whats-btn','href')).query)['text'][0]
        check('whats: header message in PT', (await topo()).startswith('Olá! Vim pelo site Bit & Traço'))
        check('contact: WhatsApp button has the same link as the header', await pb.is_visible('#contact-whats') and await pb.get_attribute('#contact-whats','href')==await pb.get_attribute('#whats-btn','href'))
        await pb.goto(URL)
        sv=await pb.evaluate("[...document.querySelectorAll('.service-ex a,.peek')].map(a=>[a.getAttribute('href'),(a.querySelector('h3')||a).textContent])")
        check('home: every project link names its project', len(sv)==16 and all(precos_cards[h][0]==n for h,n in sv), sv)
        await pb.click('.service-ex a[href="/projetos/#case-14"]'); await pb.wait_for_url('**/projetos/#case-14'); await pb.wait_for_timeout(200)
        check('home: example link opens the project tab', await pb.is_visible('#case-14') and not await pb.is_visible('#case-12'))
        await pb.goto(URL); await pb.click('.hero-shot'); await pb.wait_for_url('**/projetos/#case-12'); await pb.wait_for_timeout(200)
        check('hero: project image opens the Olmira tab', await pb.is_visible('#case-12') and await pb.evaluate("(()=>{const r=document.getElementById('case-12').getBoundingClientRect();return r.top>=0&&r.top<innerHeight/2})()"))
        async with cb.expect_page() as nova: await pb.click('#whats-btn')
        check('whats: header button opens WhatsApp in a new tab', (await nova.value).url.startswith('https://wa.me/5500000000000?text='))
        for w in (320,360,390,768,960,1120,1280):
            await pb.set_viewport_size({'width':w,'height':900})
            check(f'whats: visible and header fits at {w}px', await pb.is_visible('#whats-btn') and await pb.evaluate("(()=>{const h=document.querySelector('.header-row'),k=[...h.querySelectorAll('.brand,.nav a,.seg,.whats-btn,.icon-btn,.menu-btn')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left);return h.scrollWidth<=h.clientWidth&&document.documentElement.scrollWidth<=innerWidth&&k.every((r,i)=>!i||r.left>=k[i-1].right-1)})()"))
        await pb.click('#tab-8')
        async with cb.expect_page() as nova: await pb.click('#case-8 [data-buy]')
        check('buy: click opens WhatsApp in a new tab', (await nova.value).url.startswith('https://wa.me/5500000000000?text='))
        await pb.click('[data-lang="en"]')
        check('buy: button and message follow the language', await pb.text_content('#case-8 [data-buy]')=='I want a system like this' and await msgs('Hi! I’d like a project like this one: '))
        check('whats: header message and label follow the language', (await topo()).startswith('Hi!') and await pb.get_attribute('#whats-btn','aria-label')=='Chat on WhatsApp')
        ok=True
        for cid in ids:
            pl=await cb.new_page(); await pl.goto(PROJ+'#'+cid); await pl.wait_for_timeout(150)
            ok=ok and await pl.evaluate("id=>{const c=document.getElementById(id),r=c.getBoundingClientRect();return !c.hidden&&r.top>=0&&r.top<innerHeight/2}",cid)
            await pl.close()
        check('buy: project link opens its tab on screen', ok)
        pl=await cb.new_page(); await pl.goto(PROJ+'#case-8'); await pl.wait_for_timeout(400)
        d=await pl.evaluate("(()=>{const t=document.getElementById('tab-8').getBoundingClientRect(),h=document.querySelector('.site-header').getBoundingClientRect();return [t.top>=h.bottom-1,document.activeElement.id]})()")
        check('buy: project link shows the tabs below the header, without a focus ring on the card', d==[True,''], d)
        await pl.goto(URL); await pl.evaluate("document.querySelector('.peeks').scrollIntoView()")
        await pl.wait_for_function("[...document.querySelectorAll('.peek img')].every(i=>i.complete&&i.naturalWidth>0)",timeout=5000)
        check('home: project images load', True); await pl.close()
        await cb.close()
        cb=await ctx_buy(''); pb=await cb.new_page(); await pb.goto(PROJ); await pb.click('#case-8 [data-buy]'); await pb.wait_for_url(CONT)
        check('buy: without a number it goes to the contact form', pb.url==CONT and await pb.is_visible('#contact-form'))
        check('contact: WhatsApp button hidden without a number', not await pb.is_visible('#contact-whats'))
        await cb.close()
        # ---------- mobile ----------
        for w,hh in [(390,844),(360,740)]:
            ctx=await b.new_context(viewport={'width':w,'height':hh}, color_scheme='dark', locale='pt-BR', device_scale_factor=2, is_mobile=True, has_touch=True)
            pg=await ctx.new_page(); logs=[]
            pg.on('console', lambda m: logs.append((m.type,m.text)))
            pg.on('pageerror', lambda e: logs.append(('pageerror',str(e))))
            await pg.goto(URL); await pg.wait_for_timeout(2600)
            await pg.evaluate("document.documentElement.style.scrollBehavior='auto'")
            sw=await pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
            check(f'{w}px no horizontal scroll', sw[0]<=sw[1], sw)
            await pg.screenshot(path=OUT+f'm{w}-hero.png')
            check(f'{w}px menu button visible, nav hidden', await pg.is_visible('#menu-btn') and not await pg.is_visible('#nav'))
            await pg.click('#menu-btn'); await pg.wait_for_timeout(200)
            check(f'{w}px menu opens', await pg.is_visible('#nav') and await pg.get_attribute('#menu-btn','aria-expanded')=='true')
            check(f'{w}px lang+pause reachable in menu', await pg.is_visible('[data-lang="en"]') and await pg.is_visible('#anim-btn'))
            await pg.screenshot(path=OUT+f'm{w}-menu.png')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
            check(f'{w}px Escape closes menu', not await pg.is_visible('#nav'))
            await pg.click('#menu-btn'); await pg.click('#nav a[href="/projetos/"]'); await pg.wait_for_url(PROJ); await pg.wait_for_timeout(500)
            check(f'{w}px menu link opens the page with the menu closed', not await pg.is_visible('#nav'))
            # header overlap check
            hdr=await pg.evaluate("(()=>{const r=document.querySelector('.header-row');return [r.scrollWidth,r.clientWidth]})()")
            check(f'{w}px header fits', hdr[0]<=hdr[1], hdr)
            check(f'{w}px featured tabs fit without scrolling', await pg.evaluate("[...document.querySelectorAll('.tabs')].every(t=>t.scrollWidth<=t.clientWidth+2)"))
            for nome in ('precos','sobre','contato'):
                await pg.goto(BASE+nome+'/'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+f'm{w}-{nome}.png')
            bad=[l for l in logs if l[0] in ('error','warning','pageerror')]
            check(f'{w}px console clean', not bad, bad)
            await ctx.close()

        # ---------- sem JavaScript ----------
        ctx=await b.new_context(viewport={'width':1280,'height':800}, java_script_enabled=False, locale='pt-BR')
        pg=await ctx.new_page(); await pg.goto(URL); await pg.wait_for_timeout(500)
        check('no-JS: Portuguese content present', 'O site do seu negócio' in await pg.inner_text('h1'))
        await pg.goto(PROJ); await pg.wait_for_timeout(300)
        check('no-JS: tablist stays hidden', not await pg.is_visible('.tabs'))
        vis=[await pg.is_visible(f'#case-{i}') for i in range(1,24) if i!=4]
        check('no-JS: all 22 projects visible', all(vis), vis)
        await ctx.close()

        # ---------- reduced motion ----------
        ctx=await b.new_context(viewport={'width':1280,'height':800}, reduced_motion='reduce', color_scheme='light', locale='en-US')
        pg=await ctx.new_page(); await pg.goto(URL); await pg.wait_for_timeout(1200)
        check('reduced motion: starts paused', await pg.get_attribute('#anim-btn','aria-pressed')=='true')
        a=await canvas_hash(pg); await pg.wait_for_timeout(1200); c=await canvas_hash(pg)
        check('reduced motion: static', a==c)
        check('reduced motion: full curve is drawn (not blank)', await pg.evaluate("(()=>{const c=document.getElementById('bg');const g=c.getContext('2d');const d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4*50) if(d[i]>0) n++;return n})()")>200)
        check('light theme from system preference', await pg.evaluate("document.documentElement.dataset.theme")=='light')
        check('PT stays default with browser locale en-US', await pg.evaluate("document.documentElement.lang")=='pt-BR')
        await pg.screenshot(path=OUT+'d-light-hero-browser-enUS.png')
        await ctx.close()
        await b.close()
    print('\nFAILS:',fails)
asyncio.run(main())
