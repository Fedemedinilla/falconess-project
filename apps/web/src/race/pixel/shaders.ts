import { CRATER } from "@falconess/race-view";

/**
 * The colours of the pixel race, computed per pixel (carrera-grafica.md §1): grass with its mown
 * bands and its lines, fences with the makers' arrows, the valley, the hills and the sky, and the
 * simple pictures that face the camera. GLSL ES 3.00, in px of the small buffer.
 *
 * The look is the one of the approved clips. The colours here are of the ground, not of the art
 * package: that one is still provisional (ADR-0057).
 */

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;
/** Camera: size and focal (px), and how dark the scene is; centre and shake (px); origin, right, up and forward. */
const CAMERA = `
uniform vec4 uSize;
uniform vec4 uCentre;
uniform vec4 uO;
uniform vec4 uR;
uniform vec4 uU;
uniform vec4 uF;
const float NEAR=1.,FAR=14000.;
// the scene around her dive: what is lit by itself does not go through here
vec3 lit(vec3 c){ return c*(1.-uSize.w*vec3(1.,.96,.8)); }
float clipZ(float d){ return d*(FAR+NEAR)/(FAR-NEAR)-2.*FAR*NEAR/(FAR-NEAR); }
`;
/** Dither and noise, always the same for the same place. */
const TOOLS = `
const float BAY[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
ivec2 pixel(){ return ivec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y); }
float bayer(ivec2 p){ return BAY[(p.y&3)*4+(p.x&3)]/16.-.47; }
vec3 hx(int c){ return vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.; }
float hash(ivec2 p){ uint h=uint(p.x)*1597334677u^uint(p.y)*3812015801u; h=(h^(h>>15))*2246822519u; return float((h^(h>>13))>>8)/16777216.; }
float noise(vec2 p,float cell){ p/=cell; vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); ivec2 q=ivec2(i);
 return mix(mix(hash(q),hash(q+ivec2(1,0)),f.x),mix(hash(q+ivec2(0,1)),hash(q+ivec2(1,1)),f.x),f.y); }
const vec3 HAZE=vec3(.706,.863,.957);
vec3 haze(vec3 c,float depth,float b){ return mix(c,HAZE,clamp(floor((1.-exp(-depth/2600.))*9.+b*.8+.5)/9.,0.,.86)); }
`;

const ints = (colors: readonly string[]) =>
  `int[${colors.length}](${colors.map((c) => `0x${c}`).join(",")})`;
/** Eleven tones, dark to light, of each kind of ground. */
const RAMPS = {
  track: "1f6a1c 2a7c20 348c22 3e9c26 49aa2a 55b830 66c63c 7ed650 a4e678 d4f4b4 f8fcec",
  meadow: "2c7434 388440 44964a 54a650 66b45a 7ac264 92ce74 aeda8c c8e4a4 e0ecc4 f4f4e0",
  sand: "8c6c40 a07c4c b48e5a c49e68 d2b07a dcc08c e6ce9e eedab0 f4e4c4 f8eed8 fcf6e8",
  road: "6c6c70 7c7c80 8c8c8e 9a9a9a a8a8a6 b4b4b0 c0c0ba ccccc4 d8d8d0 e4e4dc f0f0e8",
} as const;
const SKY = ["2c78e0", "3c8cec", "50a0f4", "6cb4f8", "8cc8fc", "acdcfc", "c8ecfc"];
/** Cloth and arrow of the four makers of the fences. */
export const MAKERS = [
  ["c0392b", "f1c40f"],
  ["1b2a49", "2ec4f1"],
  ["e4eaf0", "4a5a6a"],
  ["5c6c30", "ece4cc"],
] as const;

export const GROUND_VERTEX = `${HEAD}in vec3 aPosition; in vec2 aPlace; in float aMaterial;
${CAMERA}
out vec3 vAt; out vec3 vRay; out vec2 vPlace; flat out int vMaterial;
void main(){ vec3 q=aPosition-uO.xyz; float d=dot(q,uF.xyz);
 vec2 middle=(uCentre.xy+uCentre.zw)*2./uSize.xy-1.,side=vec2(dot(q,uR.xyz),dot(q,uU.xyz))*uSize.z*2./uSize.xy;
 gl_Position=vec4(vec2(middle.x,-middle.y)*d+side,clipZ(d),d);
 vAt=aPosition; vRay=q; vPlace=aPlace; vMaterial=int(aMaterial+.5); }`;

/** Shirts of no maker, faces and hair of the crowd. */
const SHIRTS = ["f4f4f8", "ffd458", "8cc8f0", "e8a060"];
const FACES = ["ffcfa4", "f4b880", "d8935c", "7c4a2c"];
const HAIR = ["3a2a34", "7c4428", "d8a040", "2c3850", "c8ccd8", "a83c34"];
/**
 * The crowd of the approved clip (owner, 2027-01-01): a person each 4.4 m and a row each 5, larger
 * than the scale so that they read as people. Head, shoulders, and the arms up in the wave or when
 * one jumps; a flag now and then; each 52 m of a stand cheers for a maker.
 * `p`: metres along and from the front row; `t`: 30 a second of the race; `mpp`: metres a px.
 */
const CROWD = `
const int SHIRT[4]=${ints(SHIRTS)},FACE[4]=${ints(FACES)},HAIR[6]=${ints(HAIR)};
const vec3 SHADE=vec3(.22,.243,.384);
vec3 people(vec2 p,float t,float mpp,bool aisle){ float row=floor(p.y/5.),f=p.y/5.-row;
 if(aisle) return fract(f*3.)<.35?vec3(.518,.58,.69):vec3(.722,.769,.839);
 float q=p.x/4.4+row*.5,i=floor(q),u=(q-i-.5)*4.4,at=abs(u),wide=mpp*.5; int y=int(row);
 float a=hash(ivec2(i,y+50)),b=hash(ivec2(i,y+310)),c=hash(ivec2(i,y+620));
 int m=int(mod(floor(p.x/52.)*3.+1.,4.)); vec3 cloth=hx(CLOTH[m]),arrow=hx(ARROW[m]);
 float j=floor(q/3.),fu=(q/3.-j)*13.2,wag=.07*sin(fu*1.1+t*.35);
 if(hash(ivec2(j,y+810))>.86){ if(fu>1.&&fu<9.4&&f>.36+wag&&f<.98+wag) return abs(f-wag-.67)<.1?arrow:cloth;
  if(fu>.5&&fu<=1.&&f>.1) return vec3(.925,.941,.973); }
 if(a>.95) return f<.42?vec3(.439,.502,.612):SHADE;
 bool up=sin((p.x+t)/26.)>.72||mod(floor(t/6.)+floor(b*10.),10.)<1.; if(up) f-=.1;
 vec3 face=hx(FACE[int(b*991.)&3]),high=vec3(u,(f-.64)*5.,0.);
 if(length(high.xy)<max(1.06,wide)) return high.y>.14||at>.74?hx(HAIR[int(c*983.)%6]):face;
 // Altair's sector wears its light blue: the navy is lost against the shade of the rows
 vec3 shirt=a<.58?(m==1?arrow:cloth):a<.78?(m==1?cloth:arrow):hx(SHIRT[int(a*997.)&3]);
 float top=max(shirt.r,max(shirt.g,shirt.b));
 shirt=min(shirt*clamp(.784/top,1.,1.45)+clamp(.588-top,0.,.275)*.5,1.);
 if(up&&at>1.3&&at<1.95&&f>.34&&f<.84) return f<.68?shirt*.84:face*.9;
 if(f>.06&&f<.44&&at<max(1.62-1.6*max(f-.32,0.),wide)) return f<.18?shirt*.72:shirt;
 return SHADE; }
float cross2(vec2 a,vec2 b){ return a.x*b.y-a.y*b.x; }
// each one stands up: seen on the upright plane of its row, not lying on the slope. In a curve a
// metre of the course is not a metre out here, so the ray is split between the two axes
vec3 crowd(float mpp){ vec3 dx=dFdx(vRay),dy=dFdy(vRay); vec2 px=dFdx(vPlace),py=dFdy(vPlace);
 float det=px.x*py.y-py.x*px.y; vec2 p=vPlace;
 if(abs(det)>1e-6){ vec2 along=(dx.xy*py.y-dy.xy*px.y)/det,across=(dy.xy*px.x-dx.xy*py.x)/det;
  p.x-=cross2(vRay.xy,across)/max(cross2(along,vRay.xy),.05)*mod(p.y,5.); }
 bool aisle=mod(vPlace.x,52.)<2.4; vec3 c=people(p,uMove.w,mpp,aisle);
 // she runs by at 200 km/h: what is all swept is stripes, and people read with most of them still
 if(abs(uMove.z)>mpp){ vec3 o=vec3(0.); for(int k=1;k<4;k++) o+=people(p+vec2(uMove.z*float(k)/3.,0.),uMove.w,mpp,aisle); c=c*.72+o*.0933; }
 float far=clamp(mpp-.6,0.,.8)*.4; return floor(mix(c,vec3(.588,.431,.376),far)*21.25+.5)/21.25; }
// the walls, the roof and its beam
vec3 stand(vec2 p){ if(vMaterial==7) return mod(floor(p.x/14.),2.)<.5?vec3(.486,.58,.675):vec3(.549,.643,.737);
 if(vMaterial==9) return mod(p.x,30.)<15.?vec3(.173,.22,.314):vec3(1.,.784,.157);
 vec3 c=mod(floor(p.x/7.),2.)<.5?vec3(.894,.925,.957):vec3(.8,.847,.894); return vRay.z>0.?c*.55:c; }
`;

/** What the ground and the stands share: the boards of the makers, `h` high, swept by the shutter. */
const PANEL = `
const int CLOTH[4]=${ints(MAKERS.map((m) => m[0]))},ARROW[4]=${ints(MAKERS.map((m) => m[1]))};
vec3 panel(float x,float z,float h){ float a=mod(x,24.); int i=int(mod(floor(x/24.),4.)); vec3 c=hx(CLOTH[i]);
 float q=mod(a-4.5,7.5)-(4.4-abs(z-h/2.)*(3.4/h)); if(abs(q)<.8&&a>4.5&&a<19.5&&abs(z-h/2.)<h*.36) c=hx(ARROW[i]);
 if(z>h*.88) c=vec3(.957,.973,.988); return a<.7?vec3(.173,.22,.314):c; }
vec3 boards(float h){ vec3 c=vec3(0.); for(int a=0;a<4;a++) c+=panel(vPlace.x+uMove.z*float(a)*.25,vPlace.y,h);
 return floor(c*255./40.+.5)*10./255.; }
`;

/**
 * `uMove`: metres of a shutter along x, y and the course, and the crowd's time. `uLine`: the finish,
 * the heights of the fences and of the front of a stand.
 */
export const GROUND_FRAGMENT = `${HEAD}in vec3 vAt; in vec2 vPlace; flat in int vMaterial; out vec4 outColor;
${CAMERA}${TOOLS}
uniform vec4 uMove;
uniform vec4 uLine;
const int TONES[44]=${ints(Object.values(RAMPS).flatMap((ramp) => ramp.split(" ")))};
const float EDGE0=-32.,EDGE1=48.;
// tone 0..10, ramp, white paint
vec3 course(vec2 p,float mpp){ float s=p.x,v=p.y,k1=clamp(1.5-mpp*1.7,0.,1.),k2=clamp(1.6-mpp,0.,1.);
 float h1=hash(ivec2(floor(s/2.9),floor(v/.42)+400.)),h2=hash(ivec2(floor(s/8.5+3.),floor(v/1.15)+900.));
 if(abs(s-uLine.x)<4.){ float c=mod(floor(s/2.)+floor(v/2.),2.),f=clamp(1.5-mpp/2.4,0.,1.); return vec3(clamp((c<.5?10.:-3.)*f+5.5*(1.-f),0.,10.),3.,0.); }
 float t=4.+1.15*mod(floor(s/36.),2.)+k1*(h1>.9?2.6:h1<.1?-2.3:0.)+k2*(h2>.93?1.5:h2<.1?-1.4:0.)-clamp(noise(vec2(s*.12,v),3.2)-.62,0.,1.)*4.*k2;
 float ink=0.,q=abs(mod(v-EDGE0+5.,10.)-5.); if(q<max(.24,mpp*.42)) ink=1.-.45*clamp(mpp-.35,0.,1.2);
 if(min(abs(v-EDGE0-.6),abs(v-EDGE1+.6))<max(.55,mpp*.7)) ink=1.;
 if(mod(s,75.)<max(1.5,mpp*.8)) ink=max(ink,.9);
 return vec3(mpp>2.2?max(t,5.6):t,0.,ink); }
vec3 meadow(vec2 g,vec2 p,bool verge,float mpp){ float f=clamp(1.4-mpp/2.2,0.,1.),h=hash(ivec2(floor(g.x/2.2),floor(g.y/.9))),v=p.y;
 if(verge){ if(abs(v-104.)<4.||abs(v+66.)<3.2) return vec3(4.5,3.,0.);
  if(min(abs(v-EDGE0),abs(v-EDGE1))<max(5.2,mpp*2.4)) return vec3(4.6+(h-.5)*2.*f,2.,0.); }
 float t=2.2+4.6*(noise(g,90.)*.6+noise(vec2(g.x+500.,g.y),28.)*.4);
 if(noise(g+vec2(900.,300.),150.)>.6) t=1.+1.8*noise(g,14.);
 return vec3(t+(h-.5)*2.2*f*clamp(1.5-mpp*1.2,0.,1.),1.,0.); }
vec3 ground(vec2 g,vec2 p,float mpp){ return vMaterial==1?course(p,mpp):meadow(g,p,vMaterial==2,mpp); }
${PANEL}void main(){ vec3 r=vAt-uO.xyz; float depth=dot(r,uF.xyz),b=bayer(pixel()),mpp=depth/uSize.z;
 if(vMaterial>2){ outColor=vec4(lit(haze(boards(vMaterial==3?uLine.y:uLine.z),depth,b)),1.); return; }
 float wide=mpp*clamp(sqrt(length(r)/max(-r.z,1e-3))*.6,1.,3.);
 vec2 mg=depth>1500.?vec2(0.):uMove.xy,mp=depth>1500.?vec2(0.):vec2(uMove.z,0.);
 vec3 a=ground(vAt.xy,vPlace,wide); float tone=a.x,ink=a.z;
 if(dot(mg,mg)>mpp*mpp*.12){ for(int k=1;k<6;k++){ float q=float(k)/6.; vec3 o=ground(vAt.xy+mg*q,vPlace+mp*q,wide); tone+=o.x; ink+=o.z; } tone/=6.; ink/=6.; }
 tone+=(9.6-tone)*clamp(max(ink,a.z*.6),0.,1.);
 vec3 c=hx(TONES[int(a.y+.5)*11+int(floor(clamp(tone+b*.55,0.,10.)+.5))]);
 outColor=vec4(lit(haze(c,depth,b)),1.); }`;

/** The stands. Its vertices are the ground's. */
export const STAND_FRAGMENT = `${HEAD}in vec3 vRay; in vec2 vPlace; flat in int vMaterial; out vec4 outColor;
${CAMERA}${TOOLS}
uniform vec4 uMove;
uniform vec4 uLine;
${PANEL}${CROWD}void main(){ float depth=dot(vRay,uF.xyz),b=bayer(pixel());
 vec3 c=vMaterial==6?crowd(depth/uSize.z):vMaterial==5?boards(uLine.w):stand(vPlace); outColor=vec4(lit(haze(c,depth,b)),1.); }`;

/** Over the whole picture, behind everything. */
export const SKY_VERTEX = `${HEAD}in vec2 aCorner; void main(){ gl_Position=vec4(aCorner,.99999,1.); }`;
export const SKY_FRAGMENT = `${HEAD}out vec4 outColor;
${CAMERA}${TOOLS}
const int SKY[7]=${ints(SKY)};
void main(){ if(uSize.x<1.){ outColor=vec4(1.,0.,1.,1.); return; } // no numbers arrived: an empty picture
 ivec2 ip=pixel(); float b=bayer(ip); vec2 p=vec2(ip)+.5-uCentre.zw-uCentre.xy;
 vec3 r=uF.xyz+(p.x*uR.xyz-p.y*uU.xyz)/uSize.z; float up=r.z/length(r);
 vec3 c=hx(SKY[int(clamp(clamp(pow(1.-clamp(up,0.,1.)/.95,1.25),0.,.999)*7.+b*.34,0.,6.))]);
 float az=atan(-r.x,r.y),te=r.z/length(r.xy);
 for(int k=0;k<3;k++){ vec3 h=k==0?vec3(.085,.05,7.):k==1?vec3(.055,.03,13.):vec3(.028,.016,23.); float kk=float(k);
  float m=h.x+h.y*(abs(sin(az*h.z+kk))*.9+sin(az*h.z*2.7+kk*2.)*.5+.35*abs(sin(az*h.z*7.+1.)));
  if(te<m) c=sin(az*h.z*9.+te*160.)>.25?hx(k==0?0xbcdcf4:k==1?0x9cc8e6:0x8cc8b0):hx(k==0?0xa4ccec:k==1?0x84b8dc:0x78b8a8); }
 outColor=vec4(lit(c),1.); }`;

/** The sheet of the runners, an index a px, and a row of colours for each palette. */
const RUNNERS = `
precision highp sampler2D;
uniform sampler2D uRunners;
uniform sampler2D uPalettes;
`;

/** What a picture that faces the camera is. */
export const PICTURE = {
  cone: 0,
  banner: 1,
  mast: 2,
  runner: 3,
  shadow: 4,
  drawing: 5,
  rim: 6,
  flame: 7,
} as const;

/**
 * `aBox`: left, top, width and height in px. `aLook`: depth, picture and its two colours; a drawing
 * and a flame have there the row of their palette. `aNear` and `aFar`: a drawing is its place in the
 * picture, where it is in the sheet and its size; a rim has there the two it separates, and a flame
 * where it starts, where it goes, how long, wide and hot it is, and its beat.
 */
export const PICTURE_VERTEX = `${HEAD}in vec2 aCorner; in vec4 aBox; in vec4 aLook; in vec4 aNear; in vec4 aFar;
${CAMERA}
out vec2 vIn; flat out vec2 vBox; flat out int vKind; flat out ivec2 vColors; flat out vec4 vNear; flat out vec4 vFar;
void main(){ vec2 p=aBox.xy+aCorner*aBox.zw; float d=max(aLook.x,1.01);
 gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,clipZ(d)/d,1.);
 vIn=aCorner*aBox.zw; vBox=aBox.zw; vKind=int(aLook.y+.5); vColors=ivec2(aLook.zw); vNear=aNear; vFar=aFar; }`;
export const PICTURE_FRAGMENT = `${HEAD}in vec2 vIn; flat in vec2 vBox; flat in int vKind; flat in ivec2 vColors; flat in vec4 vNear; flat in vec4 vFar; out vec4 outColor;
${CAMERA}${TOOLS}${RUNNERS}
const vec3 DARK=vec3(.078,.098,.227),WHITE=vec3(.957,.973,.988);
int ink(ivec2 p,vec4 f){ ivec4 r=ivec4(f); ivec2 q=p-r.xy; if(q.x<0||q.y<0||q.x>=(r.w&255)||q.y>=(r.w>>8)) return 0;
 return int(texelFetch(uRunners,ivec2(r.z&4095,r.z>>12)+q,0).r*255.+.5); }
// hard edges and four tones, no glow: a share of its length along, px from its axis across
int flame(vec2 p){ vec2 q=p-vNear.xy; float x=dot(q,vNear.zw)/vFar.x,w=vFar.y,t=vFar.z; if(x<0.||x>=1.) return -1;
 float y=q.x*-vNear.w+q.y*vNear.z+w*.28*x*sin(x*7.-t*1.9);
 float e=abs(y)/max((x<.1?.62+3.8*x:1.-.86*pow((x-.1)/.9,.72))*w*(1.+.16*sin(x*vFar.x*.55-t*2.6)),.01);
 if(e>=1.||x+.25*bayer(pixel())>=.97) return -1;
 float knot=x<.6?max(0.,cos(x*28.27433))*(1.-x):0.;
 return e<.34*vFar.w*(1.-x*1.15)+.3*knot?3:e<.62-.42*x?2:e<.86-.25*x?1:0; }
void main(){ if(vKind>4){ ivec2 p=pixel(); int i;
  if(vKind==5){ i=ink(p,vNear); if(i==0) discard; }
  else if(vKind==6){ if(ink(p,vNear)!=0||ink(p,vFar)==0||ink(p+ivec2(1,0),vNear)+ink(p-ivec2(1,0),vNear)+ink(p+ivec2(0,1),vNear)+ink(p-ivec2(0,1),vNear)==0) discard;
   outColor=vec4(hx(0xf4f8e0),1.); return; }
  else { i=flame(vec2(p)+.5); if(i<0) discard; }
  outColor=vec4(texelFetch(uPalettes,ivec2(i,vColors.y),0).rgb,1.); return; }
 vec2 q=vIn/vBox; vec3 a=hx(vColors.x),b=hx(vColors.y),c=a; float side=abs(q.x-.5)*2.;
 if(vKind==0){ if(side>.25+.75*q.y) discard; c=q.y>.4&&q.y<.7?WHITE:a; }
 else if(vKind==1){ bool pole=vIn.x<1.; if(!pole&&q.y>.72) discard; c=pole?DARK:abs(q.y-.36)<.1?b:a; }
 else if(vKind==2){ c=mod(floor(q.y*9.),2.)<.5?a:WHITE; }
 else if(vKind==3){ float w=vBox.x*.5,head=vBox.x*.57; vec2 h=vec2(vIn.x-w,vIn.y-head); bool up=head>length(h);
  vec2 t=vec2(abs(vIn.x-w),vIn.y); bool body=t.y>=head*2.-1.&&(t.y<vBox.y-w||length(vec2(t.x,t.y-vBox.y+w))<w);
  if(!up&&!body) discard; c=up?b:a; bool rim=up?length(h)>head-1.2:t.x>w-1.2||t.y>vBox.y-1.2; if(rim) c=DARK; }
 else { if(length((q-.5)*2.)>1.||((pixel().x+pixel().y)&1)==1) discard; c=vec3(.1,.22,.1); }
 outColor=vec4(lit(c),1.); }`;

/**
 * What lets the ground show through, by its four corners: shadows and trails. `aTop` and `aBottom`:
 * the corners, px; `aDeep`: their depths; `aTone`: row and place of its colour (below 0, a shadow)
 * and how solid it is where it starts and where it ends.
 */
export const VEIL_VERTEX = `${HEAD}in vec2 aCorner; in vec4 aTop; in vec4 aBottom; in vec4 aDeep; in vec4 aTone;
${CAMERA}
out vec3 vIn; flat out ivec2 vColor;
void main(){ vec4 k=vec4((1.-aCorner.x)*(1.-aCorner.y),aCorner.x*(1.-aCorner.y),aCorner.x*aCorner.y,(1.-aCorner.x)*aCorner.y);
 vec2 p=aTop.xy*k.x+aTop.zw*k.y+aBottom.xy*k.z+aBottom.zw*k.w; float d=max(dot(aDeep,k),1.01);
 gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,clipZ(d)/d,1.);
 vIn=vec3(aCorner*2.-1.,mix(aTone.z,aTone.w,aCorner.x)); vColor=ivec2(aTone.xy); }`;
export const VEIL_FRAGMENT = `${HEAD}in vec3 vIn; flat in ivec2 vColor; out vec4 outColor;
${CAMERA}${TOOLS}${RUNNERS}
void main(){ float a=vIn.z; vec3 c=vec3(0.,.098,.047);
 if(vColor.y<0){ if(dot(vIn.xy,vIn.xy)>=1.) discard; }
 else { a=clamp(floor(a*7.+bayer(pixel())*.9+.5)/7.,0.,1.); c=texelFetch(uPalettes,ivec2(vColor.y,vColor.x),0).rgb; }
 if(a<=0.) discard; outColor=vec4(c*a,a); }`;

/**
 * The mark an impact leaves, flat on the turf: a crater with its near side in the shade, a rim of
 * loose earth, clods around it and the furrow of her feet. All by metres of the course, so the
 * pattern does not swim. `aPosition`: a corner in the world; `aPlace`: its metres along and
 * across from the middle; `aMark`: how open it is, how long its furrow is, and its piece of noise.
 */
export const MARK_VERTEX = `${HEAD}in vec3 aPosition; in vec2 aPlace; in vec4 aMark;
${CAMERA}
out vec2 vPlace; out float vDepth; flat out vec4 vMark;
void main(){ vec3 q=aPosition-uO.xyz; float d=dot(q,uF.xyz);
 vec2 middle=(uCentre.xy+uCentre.zw)*2./uSize.xy-1.,side=vec2(dot(q,uR.xyz),dot(q,uU.xyz))*uSize.z*2./uSize.xy;
 // a metre in front of the turf it lies on
 float near=max(d-1.,1.01); gl_Position=vec4(vec2(middle.x,-middle.y)*d+side,clipZ(near)/near*d,d);
 vPlace=aPlace; vDepth=d; vMark=aMark; }`;
export const MARK_FRAGMENT = `${HEAD}in vec2 vPlace; in float vDepth; flat in vec4 vMark; out vec4 outColor;
${CAMERA}${TOOLS}
const vec3 EARTH[5]=vec3[5](vec3(.137,.082,.043),vec3(.243,.153,.082),vec3(.408,.275,.149),vec3(.573,.408,.231),vec3(.741,.576,.353));
void main(){ vec2 p=vPlace; float open=vMark.x,run=vMark.y,b=bayer(pixel());
 float rough=noise(p+vMark.zw,2.6)*.34+noise(p+vMark.wz,.9)*.16-.25;
 float r=length(p/vec2(${CRATER.along.toFixed(1)},${CRATER.across.toFixed(1)}))/open+rough; int tone=-1;
 if(r<1.){ float wall=p.y/${CRATER.across.toFixed(1)}; // the far wall takes the light, the near one is in the shade
  float t=r<.5?.2:.9+wall*1.5; if(r>.8) t=2.9+wall*.9; tone=int(clamp(floor(t+b*.8+.5),0.,4.)); }
 else if(r<1.16) tone=p.y>0.?4:3;
 float wide=3.2*(1.-.75*clamp((p.x-4.)/${CRATER.furrow.toFixed(1)},0.,1.))+rough*1.6,a=abs(p.y);
 if(r>=.8&&p.x>0.&&p.x<run&&a<wide*1.4) tone=a<wide*.62?(p.y<0.?0:1):a<wide?2:3;
 if(tone<0){ vec2 cell=floor(p/1.1); float h=hash(ivec2(cell+vMark.zw)+300),far=1.9*open;
  if(r>far||h<.70+.28*(r-1.1)/(far-1.1)) discard; tone=h>.93?1:h>.84?2:3; }
 outColor=vec4(lit(haze(EARTH[tone],vDepth,b)),1.); }`;

/**
 * Earth, grass and dust in the air, in hard tones. `aBox`: left, top, width and height in px.
 * `aLook`: depth, what it is (0 dust, 1 a clod), its colour and how much of it is left.
 */
export const SPRAY_VERTEX = `${HEAD}in vec2 aCorner; in vec4 aBox; in vec4 aLook;
${CAMERA}
out vec2 vIn; flat out int vKind; flat out int vColor; flat out float vSolid;
void main(){ vec2 p=aBox.xy+aCorner*aBox.zw; float d=max(aLook.x,1.01);
 gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,clipZ(d)/d,1.);
 vIn=aCorner*2.-1.; vKind=int(aLook.y+.5); vColor=int(aLook.z); vSolid=aLook.w; }`;
export const SPRAY_FRAGMENT = `${HEAD}in vec2 vIn; flat in int vKind; flat in int vColor; flat in float vSolid; out vec4 outColor;
${CAMERA}${TOOLS}
void main(){ if(vKind==0){ if(dot(vIn,vIn)>=1.||bayer(pixel())+.47>=vSolid) discard; }
 else if(abs(vIn.x)+abs(vIn.y)>1.45) discard;
 vec3 c=hx(vColor); if(vKind==1&&vIn.x+vIn.y>.35) c*=.62; outColor=vec4(c,1.); }`;

/** The impact's close-up: the sheet at half resolution, each px as four. */
export const TWICE_FRAGMENT = `${HEAD}precision highp sampler2D; out vec4 outColor; uniform sampler2D uSheet;
void main(){ outColor=vec4(texelFetch(uSheet,ivec2(gl_FragCoord.xy)/2,0).rgb,1.); }`;
