import os
DEFS = '''
<defs>
 <filter id="clay" x="-20%" y="-20%" width="140%" height="140%">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="lump"/>
  <feDisplacementMap in="SourceGraphic" in2="lump" scale="6" result="shape"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="grain"/>
  <feGaussianBlur in="shape" stdDeviation="9" result="soft"/>
  <feComponentTransfer in="soft" result="softA"><feFuncA type="linear" slope="1"/></feComponentTransfer>
  <feComposite in="grain" in2="softA" operator="arithmetic" k1="0" k2="0.12" k3="1" k4="0" result="bump"/>
  <feSpecularLighting in="bump" surfaceScale="9" specularConstant="0.7" specularExponent="14" lighting-color="#fff6e8" result="spec">
    <fePointLight x="-300" y="-500" z="500"/>
  </feSpecularLighting>
  <feComposite in="spec" in2="shape" operator="in" result="specIn"/>
  <feDiffuseLighting in="bump" surfaceScale="9" diffuseConstant="1.12" lighting-color="#ffffff" result="diff">
    <feDistantLight azimuth="235" elevation="48"/>
  </feDiffuseLighting>
  <feComposite in="shape" in2="diff" operator="arithmetic" k1="1.0" k2="0" k3="0" k4="0" result="lit"/>
  <feComposite in="specIn" in2="lit" operator="arithmetic" k1="0" k2="0.45" k3="1" k4="0" result="final"/>
  <feComposite in="final" in2="shape" operator="in" result="clip"/>
  <feGaussianBlur in="shape" stdDeviation="6" result="sh"/>
  <feOffset in="sh" dx="6" dy="9" result="sho"/>
  <feComponentTransfer in="sho" result="shadow"><feFuncA type="linear" slope="0.35"/><feFuncR type="linear" slope="0"/><feFuncG type="linear" slope="0"/><feFuncB type="linear" slope="0"/></feComponentTransfer>
  <feMerge><feMergeNode in="shadow"/><feMergeNode in="clip"/></feMerge>
 </filter>
 <filter id="bg" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" seed="11" result="n"/>
  <feColorMatrix in="n" type="saturate" values="0" result="g"/>
  <feComposite in="g" in2="SourceGraphic" operator="arithmetic" k1="0" k2="0.06" k3="1" k4="-0.03"/>
 </filter>
</defs>'''
C = dict(cream="#efe3cc", sand="#d8c3a0", terra="#b2603f", rust="#8f4a33", ochre="#d6a23f",
         sage="#86a072", moss="#5f7155", slate="#5b6f80", river="#5f93b0", brown="#5a4232",
         dark="#3a2e27", bone="#efe6d6", ember="#ec8a3a", wheat="#d9b46a")
import re
def clayify(b):
    return re.sub(r"<(path|rect|circle|ellipse)\b", lambda m: "<"+m.group(1)+" filter=\"url(#clay)\"", b)
def svg(w,h,body,bg=C["cream"]):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{DEFS}<rect width="{w}" height="{h}" fill="{bg}" filter="url(#bg)"/>{clayify(body)}</svg>'
def fig(x,y,s,body,head,lean=0):
    # stop-motion figure: capsule body, sphere head, no face
    return (f'<g transform="translate({x},{y}) scale({s}) rotate({lean})">'
            f'<rect x="-26" y="-10" width="52" height="96" rx="26" fill="{body}"/>'
            f'<circle cx="0" cy="-34" r="22" fill="{head}"/></g>')
imgs = {}
# HERO
hero = f'''
<circle cx="1330" cy="170" r="78" fill="{C['ochre']}"/>
<path d="M-40 470 C 120 330, 330 290, 560 380 C 640 420, 680 470, 700 520 L-40 520Z" fill="{C['sand']}"/>
<path d="M940 480 C 1000 400, 1200 290, 1400 280 C 1500 280, 1600 300, 1640 330 L1640 480Z" fill="{C['sand']}"/>
<path d="M-40 470 C 250 400, 420 430, 640 410 S 1100 360, 1640 420 L1640 740 L-40 740Z" fill="{C['sage']}"/>
<path d="M-40 560 C 300 500, 600 540, 900 520 S 1350 480, 1640 520 L1640 740 L-40 740Z" fill="{C['moss']}"/>
<path d="M-40 740 C 200 640, 420 600, 640 590 S 1000 560, 1180 520 S 1450 470, 1640 450 L1640 485 C 1450 500, 1300 545, 1190 565 S 980 615, 700 630 S 300 690, 160 740Z" fill="{C['river']}"/>
''' + ''.join(fig(x,y,s,b,h) for x,y,s,b,h in [
 (330,520,1.05,C['terra'],C['brown']),(415,548,0.72,C['slate'],C['rust']),(495,522,0.98,C['ochre'],C['brown']),
 (595,532,1.05,C['rust'],C['dark']),(680,548,0.7,C['bone'],C['brown']),(765,530,0.95,C['terra'],C['rust'])]) + \
 ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*0.62}" fill="{c}"/>' for x,y,r,c in [
 (900,600,26,C['terra']),(990,585,22,C['ochre']),(1075,570,24,C['slate']),(1160,550,20,C['bone']),(1240,530,22,C['rust']),(1320,512,19,C['sage'])])
imgs['hero']=svg(1600,700,hero,"#d9cbb4")
# tiles 600x450
T={}
T['relationship']=f'''<rect x="-40" y="330" width="680" height="120" fill="{C['moss']}"/>
<ellipse cx="300" cy="352" rx="70" ry="22" fill="{C['dark']}"/>
<path d="M265 350 Q 300 240 335 350Z" fill="{C['ember']}"/><path d="M282 350 Q 300 285 318 350Z" fill="{C['wheat']}"/>
''' + fig(170,270,1.25,C['terra'],C['brown'],8) + fig(430,270,1.25,C['slate'],C['rust'],-8)
T['withheld']=f'''<rect x="-40" y="350" width="680" height="100" fill="{C['brown']}"/>
<rect x="150" y="150" width="300" height="200" rx="18" fill="{C['rust']}"/>
<rect x="160" y="330" width="280" height="28" rx="8" fill="{C['bone']}"/>
<rect x="150" y="235" width="300" height="34" fill="{C['dark']}"/>
<rect x="272" y="215" width="56" height="74" rx="10" fill="{C['ochre']}"/>
<circle cx="300" cy="248" r="9" fill="{C['dark']}"/><rect x="296" y="250" width="8" height="22" fill="{C['dark']}"/>'''
T['invitation']=f'''<rect x="-40" y="0" width="680" height="450" fill="{C['sand']}"/>
<rect x="-40" y="360" width="680" height="90" fill="{C['sage']}"/>
<path d="M210 360 L210 170 Q 300 90 390 170 L390 360Z" fill="{C['wheat']}"/>
<path d="M210 360 L210 170 Q 300 90 390 170 L390 360Z" fill="none" stroke="{C['terra']}" stroke-width="22"/>
<path d="M390 360 L470 330 L470 150 L390 170Z" fill="{C['rust']}"/>
<path d="M240 360 L360 360 L420 420 L180 420Z" fill="{C['ochre']}" opacity="0.85"/>''' + fig(110,290,1.0,C['slate'],C['brown'],4)
T['work']=f'''<rect x="-40" y="330" width="680" height="120" fill="{C['brown']}"/>
<rect x="196" y="70" width="22" height="250" rx="10" fill="{C['ochre']}" transform="rotate(-14 207 200)"/>
<path d="M210 300 L280 300 L268 380 Q 245 400 222 380Z" fill="{C['slate']}" transform="rotate(-14 245 340)"/>
<path d="M330 260 L500 260 L480 370 L350 370Z" fill="{C['wheat']}"/>
<path d="M330 260 L500 260" stroke="{C['rust']}" stroke-width="14"/>
<circle cx="380" cy="248" r="34" fill="{C['ember']}"/><circle cx="440" cy="240" r="30" fill="{C['terra']}"/>
<ellipse cx="415" cy="210" rx="16" ry="44" fill="{C['ochre']}" transform="rotate(20 415 210)"/>'''
T['elders']=f'''<rect x="-40" y="350" width="680" height="100" fill="{C['moss']}"/>
''' + fig(220,220,1.45,C['bone'],C['brown'],6) + fig(390,270,0.95,C['terra'],C['rust'],-6) + f'''
<rect x="294" y="225" width="18" height="46" rx="5" fill="{C['bone']}"/>
<path d="M303 222 Q 290 196 303 176 Q 316 196 303 222Z" fill="{C['ember']}"/>'''
T['land']=f'''<rect x="-40" y="0" width="680" height="450" fill="#cdbb98"/>
<circle cx="470" cy="100" r="50" fill="{C['ochre']}"/>
<path d="M0 220 C 150 170, 300 200, 600 170 L600 450 L0 450Z" fill="{C['sage']}"/>
''' + ''.join(f'<path d="M{-40+i*70} 450 L{230+i*28} 230 L{250+i*28} 230 L{0+i*70} 450Z" fill="{C["moss"] if i%2 else C["wheat"]}"/>' for i in range(10)) + f'''
<path d="M0 300 C 120 280, 200 330, 330 310 S 520 270, 600 290 L600 320 C 520 300, 430 345, 330 340 S 120 310, 0 330Z" fill="{C['river']}"/>'''
T['march']=f'''<rect x="-40" y="0" width="680" height="450" fill="#d6c6a8"/>
<path d="M0 250 C 200 220, 400 240, 600 215 L600 450 L0 450Z" fill="{C['sage']}"/>
<path d="M-10 420 C 150 360, 350 320, 610 290 L610 320 C 350 350, 160 400, 20 450Z" fill="{C['sand']}"/>
''' + ''.join(f'<rect x="{x}" y="{y}" width="10" height="34" rx="4" fill="{C["ember"]}"/>' for x,y in [(80,330),(240,300),(400,275),(540,258)]) + \
 ''.join(fig(x,y,s,b,h) for x,y,s,b,h in [(150,320,0.8,C['terra'],C['brown']),(230,305,0.75,C['slate'],C['rust']),(305,292,0.7,C['bone'],C['brown']),(375,280,0.66,C['rust'],C['dark']),(440,270,0.6,C['ochre'],C['brown'])])
T['desk']=f'''<rect x="-40" y="0" width="680" height="450" fill="{C['slate']}"/>
<rect x="40" y="300" width="520" height="40" rx="12" fill="{C['brown']}"/>
<rect x="70" y="330" width="34" height="120" fill="{C['dark']}"/><rect x="496" y="330" width="34" height="120" fill="{C['dark']}"/>
<path d="M150 296 L290 270 L300 296Z" fill="{C['bone']}"/><path d="M300 296 L310 270 L450 296Z" fill="{C['cream']}"/>
<path d="M300 296 L296 268 L304 268Z" fill="{C['rust']}"/>
<rect x="430" y="170" width="14" height="130" rx="6" fill="{C['dark']}"/>
<path d="M380 120 L500 120 L470 180 L410 180Z" fill="{C['ochre']}" transform="rotate(-18 440 150)"/>
<path d="M300 296 L420 190 L470 190 L470 296Z" fill="{C['wheat']}" opacity="0.35"/>
<rect x="90" y="200" width="40" height="96" rx="6" fill="{C['terra']}"/><rect x="132" y="214" width="34" height="82" rx="6" fill="{C['sage']}"/>'''
for k,v in T.items(): imgs[k]=svg(600,450,v)
os.makedirs('svg',exist_ok=True)
for k,v in imgs.items(): open(f'svg/{k}.svg','w').write(v)
