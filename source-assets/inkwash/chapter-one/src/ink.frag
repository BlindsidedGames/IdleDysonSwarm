#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D art, field, fibres;
uniform vec2 lamp;
uniform float reach, lift, light, ready, direction;
float sat(float z){ return clamp(z,0.,1.); }
float bell(float z,float w){z/=w; return exp(-z*z);}
float val(vec3 c){return dot(c,vec3(.27,.62,.11));}
void main(){
 vec3 ink=texture(art,uv).rgb;
 vec3 wash=texture(field,uv).rgb;
 float fine=texture(fibres,uv*2.57).r-.5;
 float medium=texture(fibres,uv*.63+.36).r-.5;
 float cloud=texture(fibres,uv*.18+.17).r-.5;
 float lum=val(ink);
 float tone=wash.g;
 float ground=sat((.915-lum)*1.24);
 float volume=sat((.915-tone)*1.23);
 float pen=smoothstep(.015,.19,tone-lum);
 vec2 dg=min(uv,1.-uv);
 float edge=min(dg.x,dg.y);
 float border=smoothstep(.004,.056,edge+.033*cloud+.018*medium+.007*fine)*smoothstep(0.,.011,edge);
 float pool=smoothstep(.001,.115,max(volume,ground*.76));
 float matte=border*max(pool,smoothstep(.026,.092,edge)*.99);
 // A sheet of hot-press paper. Bare fibres show between the dry brush strokes.
 float grain=.019*fine+.01*medium;
 vec3 neutral=lum*vec3(1.097,1.,.867);
 vec3 dry=mix(neutral,ink,.6);
 dry=(dry-.43)*1.052+.43+grain;
 vec2 from=uv-lamp;float radius=length(from);
 float honey=light*(.27*bell(radius,.096)+.28*bell(radius,.036)+.09*bell(radius,.014));
 dry+=honey*vec3(1.,.65,.232)*(1.-.79*dry);
 if(ready>.5){result=vec4(clamp(dry,0.,1.)*matte,matte);return;}
 float path=mix(1.-uv.x,uv.x,direction);
 float drain=.054+.44*path+.24*(1.-uv.y)+.31*wash.r+.22*cloud+.12*medium+.06*fine;
 float age=min(reach-wash.r,drain-lift);
 float gap=age+.017*medium+.012*fine;
 float activeArea=border*smoothstep(.002,.14,max(volume,.47*ground));
 float wiggle=sat(.48+medium*.9+fine*.43+cloud*.57);
 float ahead=smoothstep(-.094,-.007,gap);
 float liquid=smoothstep(-.04,.016,gap);
 float dryAge=smoothstep(.029,.193,gap);
 float ridge=bell(gap+.001,.01+.009*wiggle);
 float fork=bell(gap+.032+.016*medium,.0049);
 float softEdge=bell(gap-.02,.042);
 float speck=wash.b*smoothstep(-.13,-.075,age)*(1.-smoothstep(-.027,.048,age));
 float under=ahead*.33*(.75+wiggle*.28);
 float tide=ridge*(.29+.43*wiggle)+.26*fork*wiggle+softEdge*(.055+.14*wiggle);
 float line=pen*smoothstep(-.052,-.001,gap);
 float black=sat(ground*.45+volume*.44+.18*wiggle+.28*pen+.1*softEdge);
 float pigment=sat(liquid*black+tide+line*.4);
 float wetAlpha=activeArea*sat(under+pigment)+border*speck*.73;
 float alpha=mix(sat(wetAlpha),matte,dryAge)*smoothstep(-.075,.042,reach);
 vec3 sepia=mix(vec3(.56,.326,.14),vec3(.09,.057,.036),sat(pigment*1.38+speck));
 vec3 detail=mix(sepia,dry,smoothstep(.002,.121,gap+medium*.025));
 detail*=1.-.23*ridge-.11*softEdge;
 vec3 colour=mix(detail,dry,dryAge);
 result=vec4(clamp(colour,0.,1.)*alpha,alpha);
}
