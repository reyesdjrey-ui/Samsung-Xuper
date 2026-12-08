/* Xuper Eclectic - Telegram QR Login, Channel Gate & Cloud Sync (Tizen 2.x - 10.0 ES5) */
(function (root, doc) {
  "use strict";

  var STORAGE_KEY = "xuper.tg.session_v1";
  var DEVICE_KEY = "xuper.tg.device_id_v1";
  var BACKUP_FP_KEY = "xuper.tg.backup_fp_v1";
  var BOT_USERNAME = "eclextv_bot";
  var CHANNEL_INVITE_URL = "https://t.me/+HVBGfaj-DDxiYWQx";
  var VERIFY_DELAY_MS = 500;
  var VERIFY_INTERVAL_MS = 1800000; // 30 min
  var CLOUD_SYNC_INTERVAL_MS = 180000; // 3 min

  // ==========================================================================
  // EMBEDDED ES5 QR CODE GENERATOR (SVG, 0 external network calls)
  // ==========================================================================
  var po=function(e,t){var s=e;var o=wa[t];var a=null,l=0,c=null;var u=[],h={},m=function(j,S){l=s*4+17,a=function(E){var x=new Array(E);for(var C=0;C<E;C+=1){x[C]=new Array(E);for(var P=0;P<E;P+=1)x[C][P]=null}return x}(l),p(0,0),p(l-7,0),p(0,l-7),v(),g(),N(j,S),s>=7&&k(j),c==null&&(c=b(s,o,u)),y(c,S)},p=function(j,S){for(var E=-1;E<=7;E+=1)if(!(j+E<=-1||l<=j+E))for(var x=-1;x<=7;x+=1)S+x<=-1||l<=S+x||(0<=E&&E<=6&&(x==0||x==6)||0<=x&&x<=6&&(E==0||E==6)||2<=E&&E<=4&&2<=x&&x<=4?a[j+E][S+x]=!0:a[j+E][S+x]=!1)},f=function(){var j=0,S=0;for(var E=0;E<8;E+=1){m(!0,E);var x=Vs.getLostPoint(h);(E==0||j>x)&&(j=x,S=E)}return S},g=function(){for(var j=8;j<l-8;j+=1)a[j][6]==null&&(a[j][6]=j%2==0);for(var j=8;j<l-8;j+=1)a[6][j]==null&&(a[6][j]=j%2==0)},v=function(){var j=Vs.getPatternPosition(s);for(var S=0;S<j.length;S+=1)for(var E=0;E<j.length;E+=1){var x=j[S],C=j[E];if(a[x][C]==null)for(var P=-2;P<=2;P+=1)for(var O=-2;O<=2;O+=1)P==-2||P==2||O==-2||O==2||P==0&&O==0?a[x+P][C+O]=!0:a[x+P][C+O]=!1}},k=function(j){var S=Vs.getBCHTypeNumber(s);for(var E=0;E<18;E+=1){var x=!j&&(S>>E&1)==1;a[Math.floor(E/3)][E%3+l-8-3]=x}for(var E=0;E<18;E+=1){var x=!j&&(S>>E&1)==1;a[E%3+l-8-3][Math.floor(E/3)]=x}},N=function(j,S){var E=o<<3|S,x=Vs.getBCHTypeInfo(E);for(var C=0;C<15;C+=1){var P=!j&&(x>>C&1)==1;C<6?a[C][8]=P:C<8?a[C+1][8]=P:a[l-15+C][8]=P}for(var C=0;C<15;C+=1){var P=!j&&(x>>C&1)==1;C<8?a[8][l-C-1]=P:C<9?a[8][15-C-1+1]=P:a[8][15-C-1]=P}a[l-8][8]=!j},y=function(j,S){var E=-1,x=l-1,C=7,P=0;var O=Vs.getMaskFunction(S);for(var K=l-1;K>0;K-=2)for(K==6&&(K-=1);;){for(var H=0;H<2;H+=1)if(a[x][K-H]==null){var D=!1;P<j.length&&(D=(j[P]>>>C&1)==1),O(x,K-H)&&(D=!D),a[x][K-H]=D,C-=1,C==-1&&(P+=1,C=7)}if(x+=E,x<0||l<=x){x-=E,E=-E;break}}},w=function(j,S){var E=0,x=0,C=0;var P=new Array(S.length),O=new Array(S.length);for(var W=0;W<S.length;W+=1){var F=S[W].dataCount,G=S[W].totalCount-F;x=Math.max(x,F),C=Math.max(C,G),P[W]=new Array(F);for(var M=0;M<P[W].length;M+=1)P[W][M]=255&j.getBuffer()[M+E];E+=F;var L=Vs.getErrorCorrectPolynomial(G),A=Sa(P[W],L.getLength()-1).mod(L);O[W]=new Array(L.getLength()-1);for(var M=0;M<O[W].length;M+=1){var $=M+A.getLength()-O[W].length;O[W][M]=$>=0?A.getAt($):0}}var K=0;for(var W=0;W<S.length;W+=1)K+=S[W].totalCount;var H=new Array(K);var D=0;for(var W=0;W<x;W+=1)for(var F=0;F<S.length;F+=1)W<P[F].length&&(H[D]=P[F][W],D+=1);for(var W=0;W<C;W+=1)for(var F=0;F<S.length;F+=1)W<O[F].length&&(H[D]=O[F][W],D+=1);return H},b=function(j,S,E){var x=s0.getRSBlocks(j,S),C=i0();for(var O=0;O<E.length;O+=1){var K=E[O];C.put(K.getMode(),4),C.put(K.getLength(),Vs.getLengthInBits(K.getMode(),j)),K.write(C)}var P=0;for(var O=0;O<x.length;O+=1)P+=x[O].dataCount;if(C.getLengthInBits()>P*8)throw"code length overflow. ("+C.getLengthInBits()+">"+P*8+")";for(C.getLengthInBits()+4<=P*8&&C.put(0,4);C.getLengthInBits()%8!=0;)C.putBit(!1);for(;!(C.getLengthInBits()>=P*8||(C.put(236,8),C.getLengthInBits()>=P*8));)C.put(17,8);return w(C,x)};h.addData=function(j,S){S=S||"Byte";var E=null;switch(S){case"Numeric":E=NN(j);break;case"Alphanumeric":E=jN(j);break;case"Byte":E=kN(j);break;case"Kanji":E=CN(j);break;default:throw"mode:"+S}u.push(E),c=null},h.isDark=function(j,S){if(j<0||l<=j||S<0||l<=S)throw j+","+S;return a[j][S]},h.getModuleCount=function(){return l},h.make=function(){if(s<1){var j=1;for(;j<40;j++){var S=s0.getRSBlocks(j,o),E=i0();for(var C=0;C<u.length;C++){var P=u[C];E.put(P.getMode(),4),E.put(P.getLength(),Vs.getLengthInBits(P.getMode(),j)),P.write(E)}var x=0;for(var C=0;C<S.length;C++)x+=S[C].dataCount;if(E.getLengthInBits()<=x*8)break}s=j}m(!1,f())},h.createTableTag=function(j,S){j=j||2,S=typeof S=="undefined"?j*4:S;var E="";E+='<table style="',E+=" border-width: 0px; border-style: none;",E+=" border-collapse: collapse;",E+=" padding: 0px; margin: "+S+"px;",E+='">',E+="<tbody>";for(var x=0;x<h.getModuleCount();x+=1){E+="<tr>";for(var C=0;C<h.getModuleCount();C+=1)E+='<td style="',E+=" border-width: 0px; border-style: none;",E+=" border-collapse: collapse;",E+=" padding: 0px; margin: 0px;",E+=" width: "+j+"px;",E+=" height: "+j+"px;",E+=" background-color: ",E+=h.isDark(x,C)?"#000000":"#ffffff",E+=";",E+='"/>';E+="</tr>"}return E+="</tbody>",E+="</table>",E},h.createSvgTag=function(j,S,E,x){var C={};typeof arguments[0]=="object"&&(C=arguments[0],j=C.cellSize,S=C.margin,E=C.alt,x=C.title),j=j||2,S=typeof S=="undefined"?j*4:S,E=typeof E=="string"?{text:E}:E||{},E.text=E.text||null,E.id=E.text?E.id||"qrcode-description":null,x=typeof x=="string"?{text:x}:x||{},x.text=x.text||null,x.id=x.text?x.id||"qrcode-title":null;var P=h.getModuleCount()*j+S*2;var O,K,H,D,W="",F;for(F="l"+j+",0 0,"+j+" -"+j+",0 0,-"+j+"z ",W+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',W+=C.scalable?"":' width="'+P+'px" height="'+P+'px"',W+=' viewBox="0 0 '+P+" "+P+'" ',W+=' preserveAspectRatio="xMinYMin meet"',W+=x.text||E.text?' role="img" aria-labelledby="'+_([x.id,E.id].join(" ").trim())+'"':"",W+=">",W+=x.text?'<title id="'+_(x.id)+'">'+_(x.text)+"</title>":"",W+=E.text?'<description id="'+_(E.id)+'">'+_(E.text)+"</description>":"",W+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',W+='<path d="',H=0;H<h.getModuleCount();H+=1)for(D=H*j+S,O=0;O<h.getModuleCount();O+=1)h.isDark(H,O)&&(K=O*j+S,W+="M"+K+","+D+F);return W+='" stroke="transparent" fill="black"/>',W+="</svg>",W},h.createDataURL=function(j,S){j=j||2,S=typeof S=="undefined"?j*4:S;var E=h.getModuleCount()*j+S*2,x=S,C=E-S;return IN(E,E,function(P,O){if(x<=P&&P<C&&x<=O&&O<C){var K=Math.floor((P-x)/j),H=Math.floor((O-x)/j);return h.isDark(H,K)?0:1}else return 1})},h.createImgTag=function(j,S,E){j=j||2,S=typeof S=="undefined"?j*4:S;var x=h.getModuleCount()*j+S*2;var C="";return C+="<img",C+=' src="',C+=h.createDataURL(j,S),C+='"',C+=' width="',C+=x,C+='"',C+=' height="',C+=x,C+='"',E&&(C+=' alt="',C+=_(E),C+='"'),C+="/>",C};var _=function(j){var S="";for(var E=0;E<j.length;E+=1){var x=j.charAt(E);switch(x){case"<":S+="&lt;";break;case">":S+="&gt;";break;case"&":S+="&amp;";break;case'"':S+="&quot;";break;default:S+=x;break}}return S},T=function(j){j=typeof j=="undefined"?1*2:j;var E=h.getModuleCount()*1+j*2,x=j,C=E-j;var P,O,K,H,D;var W={"██":"█","█ ":"▀"," █":"▄","  ":" "},F={"██":"▀","█ ":"▀"," █":" ","  ":" "};var G="";for(P=0;P<E;P+=2){for(K=Math.floor((P-x)/1),H=Math.floor((P+1-x)/1),O=0;O<E;O+=1)D="█",x<=O&&O<C&&x<=P&&P<C&&h.isDark(K,Math.floor((O-x)/1))&&(D=" "),x<=O&&O<C&&x<=P+1&&P+1<C&&h.isDark(H,Math.floor((O-x)/1))?D+=" ":D+="█",G+=j<1&&P+1>=C?F[D]:W[D];G+="\n"}return E%2&&j>0?G.substring(0,G.length-E-1)+Array(E+1).join("▀"):G.substring(0,G.length-1)};return h.createASCII=function(j,S){if(j=j||1,j<2)return T(S);j-=1,S=typeof S=="undefined"?j*2:S;var E=h.getModuleCount()*j+S*2,x=S,C=E-S;var P,O,K,H;var D=Array(j+1).join("██"),W=Array(j+1).join("  ");var F="",G="";for(P=0;P<E;P+=1){for(K=Math.floor((P-x)/j),G="",O=0;O<E;O+=1)H=1,x<=O&&O<C&&x<=P&&P<C&&h.isDark(K,Math.floor((O-x)/j))&&(H=0),G+=H?D:W;for(K=0;K<j;K+=1)F+=G+"\n"}return F.substring(0,F.length-1)},h.renderTo2dContext=function(j,S){S=S||2;var E=h.getModuleCount();for(var x=0;x<E;x++)for(var C=0;C<E;C++)j.fillStyle=h.isDark(x,C)?"black":"white",j.fillRect(C*S,x*S,S,S)},h};po.stringToBytes=function(e){var t=[];for(var n=0;n<e.length;n+=1){var r=e.charCodeAt(n);t.push(r&255)}return t},po.createStringToBytes=function(e,t){var n=function(){var s=EN(e),o=function(){var c=s.read();if(c==-1)throw"eof";return c};var a=0;var l={};for(;;){var c=s.read();if(c==-1)break;var u=o(),h=o(),m=o(),p=String.fromCharCode(c<<8|u),f=h<<8|m;l[p]=f,a+=1}if(a!=t)throw a+" != "+t;return l}(),r=63;return function(s){var o=[];for(var a=0;a<s.length;a+=1){var l=s.charCodeAt(a);if(l<128)o.push(l);else{var c=n[s.charAt(a)];typeof c=="number"?(c&255)==c?o.push(c):(o.push(c>>>8),o.push(c&255)):o.push(r)}}return o}};var Mn={MODE_NUMBER:1,MODE_ALPHA_NUM:2,MODE_8BIT_BYTE:4,MODE_KANJI:8},wa={L:1,M:0,Q:3,H:2},Fs={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7},Vs=function(){var e=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],t=1335,n=7973,r=21522,s={},o=function(a){var l=0;for(;a!=0;)l+=1,a>>>=1;return l};return s.getBCHTypeInfo=function(a){var l=a<<10;for(;o(l)-o(t)>=0;)l^=t<<o(l)-o(t);return(a<<10|l)^r},s.getBCHTypeNumber=function(a){var l=a<<12;for(;o(l)-o(n)>=0;)l^=n<<o(l)-o(n);return a<<12|l},s.getPatternPosition=function(a){return e[a-1]},s.getMaskFunction=function(a){switch(a){case Fs.PATTERN000:return function(l,c){return(l+c)%2==0};case Fs.PATTERN001:return function(l,c){return l%2==0};case Fs.PATTERN010:return function(l,c){return c%3==0};case Fs.PATTERN011:return function(l,c){return(l+c)%3==0};case Fs.PATTERN100:return function(l,c){return(Math.floor(l/2)+Math.floor(c/3))%2==0};case Fs.PATTERN101:return function(l,c){return l*c%2+l*c%3==0};case Fs.PATTERN110:return function(l,c){return(l*c%2+l*c%3)%2==0};case Fs.PATTERN111:return function(l,c){return(l*c%3+(l+c)%2)%2==0};default:throw"bad maskPattern:"+a}},s.getErrorCorrectPolynomial=function(a){var l=Sa([1],0);for(var c=0;c<a;c+=1)l=l.multiply(Sa([1,Us.gexp(c)],0));return l},s.getLengthInBits=function(a,l){if(1<=l&&l<10)switch(a){case Mn.MODE_NUMBER:return 10;case Mn.MODE_ALPHA_NUM:return 9;case Mn.MODE_8BIT_BYTE:return 8;case Mn.MODE_KANJI:return 8;default:throw"mode:"+a}else if(l<27)switch(a){case Mn.MODE_NUMBER:return 12;case Mn.MODE_ALPHA_NUM:return 11;case Mn.MODE_8BIT_BYTE:return 16;case Mn.MODE_KANJI:return 10;default:throw"mode:"+a}else if(l<41)switch(a){case Mn.MODE_NUMBER:return 14;case Mn.MODE_ALPHA_NUM:return 13;case Mn.MODE_8BIT_BYTE:return 16;case Mn.MODE_KANJI:return 12;default:throw"mode:"+a}else throw"type:"+l},s.getLostPoint=function(a){var l=a.getModuleCount();var c=0;for(var m=0;m<l;m+=1)for(var p=0;p<l;p+=1){var f=0;var g=a.isDark(m,p);for(var v=-1;v<=1;v+=1)if(!(m+v<0||l<=m+v))for(var k=-1;k<=1;k+=1)p+k<0||l<=p+k||v==0&&k==0||g==a.isDark(m+v,p+k)&&(f+=1);f>5&&(c+=3+f-5)}for(var m=0;m<l-1;m+=1)for(var p=0;p<l-1;p+=1){var f=0;a.isDark(m,p)&&(f+=1),a.isDark(m+1,p)&&(f+=1),a.isDark(m,p+1)&&(f+=1),a.isDark(m+1,p+1)&&(f+=1),(f==0||f==4)&&(c+=3)}for(var m=0;m<l;m+=1)for(var p=0;p<l-6;p+=1)a.isDark(m,p)&&!a.isDark(m,p+1)&&a.isDark(m,p+2)&&a.isDark(m,p+3)&&a.isDark(m,p+4)&&!a.isDark(m,p+5)&&a.isDark(m,p+6)&&(c+=40);for(var m=0;m<l;m+=1)for(var p=0;p<l-6;p+=1)a.isDark(p,m)&&!a.isDark(p+1,m)&&a.isDark(p+2,m)&&a.isDark(p+3,m)&&a.isDark(p+4,m)&&!a.isDark(p+5,m)&&a.isDark(p+6,m)&&(c+=40);var u=0;for(var m=0;m<l;m+=1)for(var p=0;p<l;p+=1)a.isDark(p,m)&&(u+=1);var h=Math.abs(100*u/l/l-50)/5;return c+=h*10,c},s}(),Us=function(){var e=new Array(256),t=new Array(256);for(var r=0;r<8;r+=1)e[r]=1<<r;for(var r=8;r<256;r+=1)e[r]=e[r-4]^e[r-5]^e[r-6]^e[r-8];for(var r=0;r<255;r+=1)t[e[r]]=r;var n={};return n.glog=function(r){if(r<1)throw"glog("+r+")";return t[r]},n.gexp=function(r){for(;r<0;)r+=255;for(;r>=256;)r-=255;return e[r]},n}(),Sa=function(e,t){if(typeof e.length=="undefined")throw e.length+"/"+t;var n=function(){var s=0;for(;s<e.length&&e[s]==0;)s+=1;var o=new Array(e.length-s+t);for(var a=0;a<e.length-s;a+=1)o[a]=e[a+s];return o}(),r={};return r.getAt=function(s){return n[s]},r.getLength=function(){return n.length},r.multiply=function(s){var o=new Array(r.getLength()+s.getLength()-1);for(var a=0;a<r.getLength();a+=1)for(var l=0;l<s.getLength();l+=1)o[a+l]^=Us.gexp(Us.glog(r.getAt(a))+Us.glog(s.getAt(l)));return Sa(o,0)},r.mod=function(s){if(r.getLength()-s.getLength()<0)return r;var o=Us.glog(r.getAt(0))-Us.glog(s.getAt(0)),a=new Array(r.getLength());for(var l=0;l<r.getLength();l+=1)a[l]=r.getAt(l);for(var l=0;l<s.getLength();l+=1)a[l]^=Us.gexp(Us.glog(s.getAt(l))+o);return Sa(a,0).mod(s)},r},s0=function(){var e=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],t=function(s,o){var a={};return a.totalCount=s,a.dataCount=o,a},n={},r=function(s,o){switch(o){case wa.L:return e[(s-1)*4+0];case wa.M:return e[(s-1)*4+1];case wa.Q:return e[(s-1)*4+2];case wa.H:return e[(s-1)*4+3];default:return}};return n.getRSBlocks=function(s,o){var a=r(s,o);if(typeof a=="undefined")throw"bad rs block @ typeNumber:"+s+"/errorCorrectionLevel:"+o;var l=a.length/3,c=[];for(var u=0;u<l;u+=1){var h=a[u*3+0],m=a[u*3+1],p=a[u*3+2];for(var f=0;f<h;f+=1)c.push(t(m,p))}return c},n}(),i0=function(){var e=[];var t=0;var n={};return n.getBuffer=function(){return e},n.getAt=function(r){var s=Math.floor(r/8);return(e[s]>>>7-r%8&1)==1},n.put=function(r,s){for(var o=0;o<s;o+=1)n.putBit((r>>>s-o-1&1)==1)},n.getLengthInBits=function(){return t},n.putBit=function(r){var s=Math.floor(t/8);e.length<=s&&e.push(0),r&&(e[s]|=128>>>t%8),t+=1},n},NN=function(e){var t=Mn.MODE_NUMBER,n=e,r={};r.getMode=function(){return t},r.getLength=function(a){return n.length},r.write=function(a){var l=n;var c=0;for(;c+2<l.length;)a.put(s(l.substring(c,c+3)),10),c+=3;c<l.length&&(l.length-c==1?a.put(s(l.substring(c,c+1)),4):l.length-c==2&&a.put(s(l.substring(c,c+2)),7))};var s=function(a){var l=0;for(var c=0;c<a.length;c+=1)l=l*10+o(a.charAt(c));return l},o=function(a){if("0"<=a&&a<="9")return a.charCodeAt(0)-48;throw"illegal char :"+a};return r},jN=function(e){var t=Mn.MODE_ALPHA_NUM,n=e,r={};r.getMode=function(){return t},r.getLength=function(o){return n.length},r.write=function(o){var a=n;var l=0;for(;l+1<a.length;)o.put(s(a.charAt(l))*45+s(a.charAt(l+1)),11),l+=2;l<a.length&&o.put(s(a.charAt(l)),6)};var s=function(o){if("0"<=o&&o<="9")return o.charCodeAt(0)-48;if("A"<=o&&o<="Z")return o.charCodeAt(0)-65+10;switch(o){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+o}};return r},kN=function(e){var t=Mn.MODE_8BIT_BYTE,n=po.stringToBytes(e),r={};return r.getMode=function(){return t},r.getLength=function(s){return n.length},r.write=function(s){for(var o=0;o<n.length;o+=1)s.put(n[o],8)},r},CN=function(e){var t=Mn.MODE_KANJI,n=po.stringToBytes;(function(o,a){var l=n(o);if(l.length!=2||(l[0]<<8|l[1])!=a)throw"sjis not supported."})("友",38726);var r=n(e),s={};return s.getMode=function(){return t},s.getLength=function(o){return~~(r.length/2)},s.write=function(o){var a=r;var l=0;for(;l+1<a.length;){var c=(255&a[l])<<8|255&a[l+1];if(33088<=c&&c<=40956)c-=33088;else if(57408<=c&&c<=60351)c-=49472;else throw"illegal char at "+(l+1)+"/"+c;c=(c>>>8&255)*192+(c&255),o.put(c,13),l+=2}if(l<a.length)throw"illegal char at "+(l+1)},s},o0=function(){var e=[],t={};return t.writeByte=function(n){e.push(n&255)},t.writeShort=function(n){t.writeByte(n),t.writeByte(n>>>8)},t.writeBytes=function(n,r,s){r=r||0,s=s||n.length;for(var o=0;o<s;o+=1)t.writeByte(n[o+r])},t.writeString=function(n){for(var r=0;r<n.length;r+=1)t.writeByte(n.charCodeAt(r))},t.toByteArray=function(){return e},t.toString=function(){var n="";n+="[";for(var r=0;r<e.length;r+=1)r>0&&(n+=","),n+=e[r];return n+="]",n},t},bN=function(){var e=0,t=0,n=0,r="";var s={},o=function(l){r+=String.fromCharCode(a(l&63))},a=function(l){if(l<0)throw"n:"+l;if(l<26)return 65+l;if(l<52)return 97+(l-26);if(l<62)return 48+(l-52);if(l==62)return 43;if(l==63)return 47;throw"n:"+l};return s.writeByte=function(l){for(e=e<<8|l&255,t+=8,n+=1;t>=6;)o(e>>>t-6),t-=6},s.flush=function(){if(t>0&&(o(e<<6-t),e=0,t=0),n%3!=0){var l=3-n%3;for(var c=0;c<l;c+=1)r+="="}},s.toString=function(){return r},s},EN=function(e){var t=e;var n=0,r=0,s=0;var o={};o.read=function(){for(;s<8;){if(n>=t.length){if(s==0)return-1;throw"unexpected end of file./"+s}var c=t.charAt(n);if(n+=1,c=="=")return s=0,-1;if(c.match(/^\s$/))continue;r=r<<6|a(c.charCodeAt(0)),s+=6}var l=r>>>s-8&255;return s-=8,l};var a=function(l){if(65<=l&&l<=90)return l-65;if(97<=l&&l<=122)return l-97+26;if(48<=l&&l<=57)return l-48+52;if(l==43)return 62;if(l==47)return 63;throw"c:"+l};return o},_N=function(e,t){var n=e,r=t,s=new Array(e*t),o={};o.setPixel=function(u,h,m){s[h*n+u]=m},o.write=function(u){u.writeString("GIF87a"),u.writeShort(n),u.writeShort(r),u.writeByte(128),u.writeByte(0),u.writeByte(0),u.writeByte(0),u.writeByte(0),u.writeByte(0),u.writeByte(255),u.writeByte(255),u.writeByte(255),u.writeString(","),u.writeShort(0),u.writeShort(0),u.writeShort(n),u.writeShort(r),u.writeByte(0);var h=2,m=l(h);u.writeByte(h);var p=0;for(;m.length-p>255;)u.writeByte(255),u.writeBytes(m,p,255),p+=255;u.writeByte(m.length-p),u.writeBytes(m,p,m.length-p),u.writeByte(0),u.writeString(";")};var a=function(u){var h=u;var m=0,p=0;var f={};return f.write=function(g,v){if(g>>>v)throw"length over";for(;m+v>=8;)h.writeByte(255&(g<<m|p)),v-=8-m,g>>>=8-m,p=0,m=0;p=g<<m|p,m=m+v},f.flush=function(){m>0&&h.writeByte(p)},f},l=function(u){var h=1<<u,m=(1<<u)+1;var p=u+1;var f=c();for(var y=0;y<h;y+=1)f.add(String.fromCharCode(y));f.add(String.fromCharCode(h)),f.add(String.fromCharCode(m));var g=o0(),v=a(g);v.write(h,p);var k=0,N=String.fromCharCode(s[k]);for(k+=1;k<s.length;){var y=String.fromCharCode(s[k]);k+=1,f.contains(N+y)?N=N+y:(v.write(f.indexOf(N),p),f.size()<4095&&(f.size()==1<<p&&(p+=1),f.add(N+y)),N=y)}return v.write(f.indexOf(N),p),v.write(m,p),v.flush(),g.toByteArray()},c=function(){var u={};var h=0;var m={};return m.add=function(p){if(m.contains(p))throw"dup key:"+p;u[p]=h,h+=1},m.size=function(){return h},m.indexOf=function(p){return u[p]},m.contains=function(p){return typeof u[p]!="undefined"},m};return o},IN=function(e,t,n){var r=_N(e,t);for(var l=0;l<t;l+=1)for(var c=0;c<e;c+=1)r.setPixel(c,l,n(c,l));var s=o0();r.write(s);var o=bN(),a=s.toByteArray();for(var l=0;l<a.length;l+=1)o.writeByte(a[l]);return o.flush(),"data:image/gif;base64,"+o};

  function getTizenPlatformVersion() {
    var v = "";
    try {
      if (root.tizen && root.tizen.systeminfo && typeof root.tizen.systeminfo.getCapability === "function") {
        v = String(root.tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version") || "").trim();
      }
    } catch (_) {}
    if (!v) {
      var ua = root.__xeOrigUserAgent || (typeof navigator !== "undefined" ? (navigator.userAgent || "") : "");
      var m = /Tizen\s+([0-9]+(?:\.[0-9]+)?)/i.exec(ua);
      if (m) v = m[1];
    }
    return v;
  }

  function detectTizenTier() {
    var v = getTizenPlatformVersion();
    var major = v ? parseFloat(v) : NaN;
    if (!isNaN(major)) {
      if (major < 3.0) return "tizen2x";
      if (major < 4.0) return "tizen3";
      return "tizen4";
    }
    var ua = root.__xeOrigUserAgent || (typeof navigator !== "undefined" ? (navigator.userAgent || "") : "");
    if (/Tizen\s*2\.|AppleWebKit\/538/i.test(ua)) return "tizen2x";
    if (/Tizen\s*3\.|Chrome\/47\./i.test(ua)) return "tizen3";
    return "tizen4";
  }

  function createQrGifMarkup(text, sizePx) {
    if (!text) return "";
    var sz = sizePx || 268;
    try {
      var qr = po(0, "M");
      qr.addData(String(text));
      qr.make();
      var count = qr.getModuleCount();
      if (!count || count <= 0) return "";
      var cell = Math.max(4, Math.floor(sz / (count + 4)));
      var margin = cell * 2;
      var dataUrl = qr.createDataURL(cell, margin);
      if (!dataUrl) return "";
      return (
        '<img class="tg-qr-svg" src="' + dataUrl +
        '" width="' + sz + '" height="' + sz +
        '" style="display:block;width:' + sz + 'px;height:' + sz + 'px;background:#ffffff;image-rendering:pixelated;" alt="Código QR de Telegram"/>'
      );
    } catch (e) {
      console.warn("[xe-tg-auth] Error generando GIF QR:", e);
      return "";
    }
  }

  function createQrSvgMarkup(text, sizePx) {
    if (!text) return "";
    var sz = sizePx || 268;
    var tier = detectTizenTier();
    // Tizen 2.3/2.4 (WebKit 538.1): usar GIF Base64 directo para 100% compatibilidad visual
    if (tier === "tizen2x") {
      var gif2 = createQrGifMarkup(text, sz);
      if (gif2) return gif2;
    }
    try {
      var qr = po(0, "M");
      qr.addData(String(text));
      qr.make();
      var count = qr.getModuleCount();
      if (!count || count <= 0) return "";
      var margin = 2;
      var total = count + margin * 2;
      var pathD = "";
      for (var r = 0; r < count; r++) {
        for (var c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            pathD += "M" + (c + margin) + " " + (r + margin) + "h1v1h-1z";
          }
        }
      }
      return (
        '<svg class="tg-qr-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
        total + " " + total +
        '" width="' + sz + '" height="' + sz +
        '" shape-rendering="crispEdges" role="img" aria-label="Código QR de Telegram">' +
        '<rect width="100%" height="100%" fill="#ffffff"/>' +
        '<path d="' + pathD + '" fill="#060a12"/>' +
        "</svg>"
      );
    } catch (e) {
      console.warn("[xe-tg-auth] Error generando SVG QR:", e);
      return createQrGifMarkup(text, sz);
    }
  }

  // ==========================================================================
  // HELPERS: STORAGE, DEVICE INFO & GATEWAY ENDPOINTS
  // ==========================================================================

  function lsGet(k) {
    try {
      return root.localStorage ? root.localStorage.getItem(k) : null;
    } catch (_) {
      return null;
    }
  }

  function lsSet(k, v) {
    try {
      if (!root.localStorage) return;
      if (v === null || v === undefined) root.localStorage.removeItem(k);
      else root.localStorage.setItem(k, String(v));
    } catch (_) {}
  }

  function isLegacyTizen() {
    var t = detectTizenTier();
    return t === "tizen2x" || t === "tizen3";
  }

  function getEndpoints() {
    var cfg = root.XuperConfig || {};
    var legacy = isLegacyTizen();
    var primary = legacy
      ? String(cfg.LEGACY_RELAY_URL || "http://eclex-legacy-gate.eclecticempire03.workers.dev").replace(/\/+$/, "")
      : String(cfg.RELAY_URL || "https://gate.xupereclectic.xyz").replace(/\/+$/, "");
    var secondary = String(cfg.RELAY_FALLBACK_URL || "https://eclex-gate-b.eclecticempire02.workers.dev").replace(/\/+$/, "");
    if (legacy) {
      primary = primary.replace(/^https:\/\//i, "http://");
      secondary = secondary.replace(/^https:\/\//i, "http://");
    }
    var list = [primary];
    if (secondary && secondary !== primary) list.push(secondary);
    return list;
  }

  function getDeviceId() {
    try {
      if (root.webapis && root.webapis.productinfo && typeof root.webapis.productinfo.getDuid === "function") {
        var duid = String(root.webapis.productinfo.getDuid() || "").trim().replace(/[^A-Za-z0-9_-]/g, "");
        if (duid.length >= 6) {
          lsSet(DEVICE_KEY, duid);
          return duid;
        }
      }
    } catch (_) {}
    var saved = lsGet(DEVICE_KEY);
    if (saved && /^[A-Za-z0-9_-]{6,64}$/.test(saved)) return saved;
    var existingDuid = lsGet("cactus.samsung.v101.device.xuper.duid") || lsGet("xuper.duid");
    if (existingDuid && /^[A-Za-z0-9_-]{6,64}$/.test(existingDuid)) {
      lsSet(DEVICE_KEY, existingDuid);
      return existingDuid;
    }
    var bytes = new Uint8Array(12);
    if (root.crypto && typeof root.crypto.getRandomValues === "function") {
      root.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var hex = "TV_";
    for (var j = 0; j < bytes.length; j++) {
      hex += ("0" + bytes[j].toString(16)).slice(-2);
    }
    lsSet(DEVICE_KEY, hex);
    return hex;
  }

  function getDeviceModel() {
    var model = "";
    var tizenVer = "";
    try {
      if (root.webapis && root.webapis.productinfo) {
        model = String(root.webapis.productinfo.getRealModel() || root.webapis.productinfo.getModel() || "").trim();
      }
    } catch (_) {}
    try {
      if (!model && root.tizen && root.tizen.systeminfo) {
        model = String(root.tizen.systeminfo.getCapability("http://tizen.org/system/model_name") || "").trim();
      }
    } catch (_) {}
    try {
      if (root.tizen && root.tizen.systeminfo) {
        tizenVer = String(root.tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version") || "").trim();
      }
    } catch (_) {}
    if (!tizenVer) {
      var ua = root.__xeOrigUserAgent || (typeof navigator !== "undefined" ? (navigator.userAgent || "") : "");
      var m = /Tizen\s+([0-9.]+)/i.exec(ua);
      if (m) tizenVer = m[1];
    }
    var parts = [];
    if (model) parts.push("Samsung " + model);
    if (tizenVer) parts.push("Tizen " + tizenVer);
    return parts.length ? parts.join(" · ") : "Samsung Smart TV";
  }

  function getAppVersion() {
    return String(root.__XE_APP_VERSION || (root.XuperOTA && root.XuperOTA.BASE_VERSION) || "3.0.6");
  }

  function getSession() {
    var raw = lsGet(STORAGE_KEY);
    if (!raw) return null;
    try {
      var obj = JSON.parse(raw);
      if (obj && typeof obj.token === "string" && obj.token.indexOf("tg1.") === 0) {
        return obj;
      }
    } catch (_) {}
    return null;
  }

  function setSession(sess) {
    if (!sess) {
      lsSet(STORAGE_KEY, null);
      return;
    }
    lsSet(STORAGE_KEY, JSON.stringify({
      token: String(sess.token || ""),
      id: String(sess.id || ""),
      name: String(sess.name || "Usuario"),
      username: String(sess.username || ""),
      linkedAt: Number(sess.linkedAt || Date.now())
    }));
  }

  function isSignedIn() {
    return getSession() !== null;
  }

  function getToken() {
    var s = getSession();
    return s ? s.token : "";
  }

  // ==========================================================================
  // XHR POST HELPER WITH MULTI-GATEWAY FAILOVER
  // ==========================================================================

  function postApi(path, payload, token, timeoutMs, cb) {
    var endpoints = getEndpoints();
    if (path === "/tv/data/get" || path === "/tv/data/save") {
      var telBase = (isLegacyTizen() ? "http://" : "https://") + "tel.xupereclectic.xyz";
      if (endpoints.indexOf(telBase) === -1) endpoints = [telBase].concat(endpoints);
    }
    var idx = 0;
    var tmo = timeoutMs || 9000;

    function tryNext(lastErr) {
      if (idx >= endpoints.length) {
        cb(lastErr || new Error("No se pudo conectar con los servidores de Xuper Eclectic."), null, 0);
        return;
      }
      var base = endpoints[idx++];
      var xhr = new XMLHttpRequest();
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        try { xhr.abort(); } catch (_) {}
        tryNext(new Error("Tiempo de espera agotado (" + base + ")"));
      }, tmo);

      try {
        xhr.open("POST", base + path, true);
        xhr.setRequestHeader("Content-Type", "application/json; charset=utf-8");
        xhr.setRequestHeader("X-Eclex-Duid", getDeviceId());
        if (token) {
          xhr.setRequestHeader("Authorization", "Bearer " + token);
          xhr.setRequestHeader("X-Eclex-Tg", token);
        }
      } catch (openErr) {
        clearTimeout(timer);
        tryNext(openErr);
        return;
      }

      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4 || done) return;
        done = true;
        clearTimeout(timer);
        var st = xhr.status || 0;
        var data = null;
        try {
          data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch (_) {
          data = null;
        }
        if ((st === 429 || st >= 500) && idx < endpoints.length) {
          tryNext(new Error("HTTP " + st));
          return;
        }
        if (st === 0) {
          tryNext(new Error("Error de red o bloqueo DNS"));
          return;
        }
        cb(null, data, st);
      };

      xhr.onerror = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        tryNext(new Error("Fallo de conexión de red"));
      };

      try {
        xhr.send(JSON.stringify(payload || {}));
      } catch (sendErr) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        tryNext(sendErr);
      }
    }

    tryNext(null);
  }

  // ==========================================================================
  // CLOUD BACKUP & RESTORE (FAVORITES, MY LIST, WATCH HISTORY)
  // ==========================================================================

  function shouldSyncKey(k) {
    if (!k) return false;
    if (k === STORAGE_KEY || k === DEVICE_KEY || k === BACKUP_FP_KEY) return false;
    return (
      k.indexOf("fav") !== -1 ||
      k.indexOf("history") !== -1 ||
      k.indexOf("watchlist") !== -1 ||
      k.indexOf("my_list") !== -1 ||
      k.indexOf("xuper_last_live") !== -1 ||
      k.indexOf("xuper.last_live") !== -1 ||
      k.indexOf("cactus.samsung.v101.favorites") === 0 ||
      k.indexOf("cactus.samsung.v101.history") === 0
    );
  }

  function collectLocalUserData() {
    var out = {};
    var count = 0;
    try {
      if (!root.localStorage) return { keys: out, count: 0 };
      for (var i = 0; i < root.localStorage.length; i++) {
        var k = root.localStorage.key(i);
        if (shouldSyncKey(k)) {
          var v = root.localStorage.getItem(k);
          if (v && v !== "[]" && v !== "{}") {
            out[k] = v;
            count++;
          }
        }
      }
    } catch (_) {}
    return { keys: out, count: count };
  }

  function applyCloudUserData(cloudData) {
    if (!cloudData || typeof cloudData.keys !== "object" || !root.localStorage) return 0;
    var restored = 0;
    var keys = Object.keys(cloudData.keys);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (shouldSyncKey(k) && typeof cloudData.keys[k] === "string") {
        var cur = lsGet(k);
        if (!cur || cur === "[]" || cur === "{}") {
          lsSet(k, cloudData.keys[k]);
          restored++;
        }
      }
    }
    return restored;
  }

  function syncUserDataToCloud(cb) {
    var tok = getToken();
    if (!tok) {
      if (cb) cb(false);
      return;
    }
    var snap = collectLocalUserData();
    if (snap.count === 0) {
      if (cb) cb(false);
      return;
    }
    var rawJson = JSON.stringify(snap.keys);
    var fp = String(rawJson.length) + ":" + rawJson.slice(0, 48) + ":" + rawJson.slice(-48);
    if (lsGet(BACKUP_FP_KEY) === fp) {
      if (cb) cb(true);
      return;
    }
    postApi("/tv/data/save", {
      data: {
        keys: snap.keys,
        updatedAt: Date.now(),
        model: getDeviceModel()
      }
    }, tok, 8000, function (err, res, st) {
      if (!err && st === 200 && res && res.ok) {
        lsSet(BACKUP_FP_KEY, fp);
        if (cb) cb(true);
      } else {
        if (cb) cb(false);
      }
    });
  }

  function restoreUserDataFromCloud(cb) {
    var tok = getToken();
    if (!tok) {
      if (cb) cb(0);
      return;
    }
    postApi("/tv/data/get", {}, tok, 8000, function (err, res, st) {
      if (!err && st === 200 && res && res.ok && res.data) {
        var count = applyCloudUserData(res.data);
        if (cb) cb(count);
      } else {
        if (cb) cb(0);
      }
    });
  }

  // ==========================================================================
  // UI DOM INJECTION & STATE MANAGEMENT (1920x1080 10-FOOT UI)
  // ==========================================================================

  var _active = false;
  var _modalMode = ""; // "" | "diag" | "report" | "help"
  var _focusIdx = 0;
  var _modalFocusIdx = 0;
  var _loginData = null;
  var _pollTimer = null;
  var _tickTimer = null;
  var _retryTimer = null;
  var _verifyTimer = null;
  var _cloudTimer = null;
  var _onSignedInCb = null;
  var _lastDiagResult = null;
  var _customNotice = "";

  var MAIN_BUTTON_IDS = ["tg-btn-refresh", "tg-btn-diag", "tg-btn-help"];
  var DIAG_BUTTON_IDS = ["tg-diag-btn-retry", "tg-diag-btn-report", "tg-diag-btn-help", "tg-diag-btn-close"];

  function ensureDom() {
    var existing = doc.getElementById("screen-tg-login");
    if (existing) return existing;

    var app = doc.getElementById("app") || doc.body;
    var sec = doc.createElement("section");
    sec.id = "screen-tg-login";
    sec.className = "screen tg-login-screen";
    sec.innerHTML =
      '<div class="tg-login-backdrop"></div>' +
      '<div class="tg-login-shell">' +
        '<header class="tg-login-topbar">' +
          '<div class="tg-login-brand">' +
            '<img class="tg-login-logo" src="media/ui/common/eclex_logo.png" alt="Xuper Eclectic">' +
            '<div class="tg-login-brand-text">' +
              '<div class="tg-login-brand-name">Xuper Eclectic</div>' +
              '<div class="tg-login-brand-ver" id="tg-login-ver">Smart TV · v' + getAppVersion() + "</div>" +
            "</div>" +
          "</div>" +
          '<div class="tg-login-status-pill" id="tg-login-status-pill">' +
            '<span class="tg-status-dot"></span>' +
            '<span id="tg-login-status-text">Conectando con @' + BOT_USERNAME + "…</span>" +
          "</div>" +
        "</header>" +

        '<div class="tg-login-stage">' +
          /* Left Column: QR Pedestal */
          '<div class="tg-login-qr-col">' +
            '<div class="tg-qr-pedestal" id="tg-qr-pedestal">' +
              '<div class="tg-qr-box" id="tg-qr-box">' +
                '<div class="tg-qr-loading">' +
                  '<div class="tg-qr-spinner"></div>' +
                  '<div class="tg-qr-loading-label" id="tg-qr-loading-label">Generando código seguro…</div>' +
                "</div>" +
              "</div>" +
              '<div class="tg-qr-progress-track">' +
                '<div class="tg-qr-progress-fill" id="tg-qr-progress-fill" style="width:100%;"></div>' +
              "</div>" +
              '<div class="tg-qr-code-row">' +
                '<span class="tg-qr-code-caption">Código de TV</span>' +
                '<span class="tg-qr-code-value" id="tg-qr-code-value">---- ----</span>' +
              "</div>" +
              '<div class="tg-qr-timer-row" id="tg-qr-timer-row">' +
                '<svg class="tg-timer-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' +
                '<span id="tg-qr-timer-text">Preparando enlace con Telegram…</span>' +
              "</div>" +
            "</div>" +
          "</div>" +

          /* Right Column: Instructions & D-Pad Actions */
          '<div class="tg-login-info-col">' +
            '<h1 class="tg-login-headline">Inicia sesión con Telegram</h1>' +
            '<p class="tg-login-lead" id="tg-login-lead">Vincula este televisor con tu cuenta de Telegram para activar Xuper Eclectic y sincronizar tus canales favoritos e historial en la nube.</p>' +

            '<div class="tg-login-alert" id="tg-login-alert" style="display:none;"></div>' +

            '<div class="tg-steps-list">' +
              '<div class="tg-step-row">' +
                '<div class="tg-step-num">1</div>' +
                '<div class="tg-step-body">' +
                  '<div class="tg-step-title">Escanea el código QR con tu teléfono</div>' +
                  '<div class="tg-step-desc">Abre la cámara de tu móvil y apunta al código QR de la izquierda. Se abrirá el bot oficial <b>@' + BOT_USERNAME + "</b> en Telegram.</div>" +
                "</div>" +
              "</div>" +
              '<div class="tg-step-row">' +
                '<div class="tg-step-num">2</div>' +
                '<div class="tg-step-body">' +
                  '<div class="tg-step-title">Únete al canal oficial y confirma tu TV</div>' +
                  '<div class="tg-step-desc">En el chat del bot toca <b>Iniciar</b>, verifica que estás en nuestro canal oficial y pulsa <b>Sí, iniciar sesión en mi TV</b>.</div>' +
                "</div>" +
              "</div>" +
              '<div class="tg-step-row">' +
                '<div class="tg-step-num">3</div>' +
                '<div class="tg-step-body">' +
                  '<div class="tg-step-title">Acceso automático hasta en 5 televisores</div>' +
                  '<div class="tg-step-desc">La pantalla entrará sola en segundos. Tu lista y favoritos quedan respaldados en tu cuenta.</div>' +
                "</div>" +
              "</div>" +
            "</div>" +

            '<div class="tg-alt-code-box">' +
              '<div class="tg-alt-code-icon">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>' +
              "</div>" +
              '<div class="tg-alt-code-text">' +
                '<div class="tg-alt-code-title">¿No puedes escanear con la cámara?</div>' +
                '<div class="tg-alt-code-sub">Abre <b>@' + BOT_USERNAME + '</b> en Telegram y envíale directamente el código <b id="tg-alt-inline-code">---- ----</b></div>' +
              "</div>" +
            "</div>" +

            '<div class="tg-actions-bar">' +
              '<button type="button" class="tg-action-btn is-focused" id="tg-btn-refresh">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>' +
                "<span>Generar nuevo QR</span>" +
              "</button>" +
              '<button type="button" class="tg-action-btn" id="tg-btn-diag">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>' +
                "<span>Diagnóstico de red</span>" +
              "</button>" +
              '<button type="button" class="tg-action-btn" id="tg-btn-help">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
                "<span>¿Problemas para conectar?</span>" +
              "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>" +

      /* Diagnostic Modal */
      '<div class="tg-modal-overlay" id="tg-diag-modal" style="display:none;">' +
        '<div class="tg-modal-card">' +
          '<h2 class="tg-modal-title">Diagnóstico de conexión y servidores</h2>' +
          '<p class="tg-modal-sub">Comprobando enlace local, reloj SSL del televisor y gateways de Xuper Eclectic.</p>' +
          '<div class="tg-diag-list" id="tg-diag-list"></div>' +
          '<div class="tg-diag-verdict" id="tg-diag-verdict"></div>' +
          '<div class="tg-modal-actions">' +
            '<button type="button" class="tg-action-btn is-focused" id="tg-diag-btn-retry"><span>Reintentar conexión</span></button>' +
            '<button type="button" class="tg-action-btn" id="tg-diag-btn-report"><span>Reporte con QR offline</span></button>' +
            '<button type="button" class="tg-action-btn" id="tg-diag-btn-help"><span>¿Cómo solucionarlo?</span></button>' +
            '<button type="button" class="tg-action-btn" id="tg-diag-btn-close"><span>Cerrar</span></button>' +
          "</div>" +
        "</div>" +
      "</div>" +

      /* Offline Report QR Modal */
      '<div class="tg-modal-overlay" id="tg-report-modal" style="display:none;">' +
        '<div class="tg-modal-card tg-modal-report">' +
          '<h2 class="tg-modal-title">Reporte técnico con tu teléfono</h2>' +
          '<p class="tg-modal-sub">Si tu proveedor de internet bloquea la conexión en la TV, escanea este código con los datos móviles de tu teléfono para recibir asistencia inmediata en @' + BOT_USERNAME + ".</p>" +
          '<div class="tg-report-grid">' +
            '<div class="tg-report-qr-wrap" id="tg-report-qr-wrap"></div>' +
            '<div class="tg-report-details">' +
              '<div class="tg-report-warn">Este código es exclusivo de diagnóstico técnico. Para iniciar sesión usa el QR de la pantalla principal.</div>' +
              '<div class="tg-report-meta" id="tg-report-meta"></div>' +
            "</div>" +
          "</div>" +
          '<div class="tg-modal-actions">' +
            '<button type="button" class="tg-action-btn is-focused" id="tg-report-btn-close"><span>Volver</span></button>' +
          "</div>" +
        "</div>" +
      "</div>" +

      /* Connection Help Modal */
      '<div class="tg-modal-overlay" id="tg-help-modal" style="display:none;">' +
        '<div class="tg-modal-card">' +
          '<h2 class="tg-modal-title">Cómo resolver bloqueos de red o certificados</h2>' +
          '<p class="tg-modal-sub">Si el televisor tiene internet pero el código QR no aparece, aplica cualquiera de estos tres pasos:</p>' +
          '<div class="tg-help-items">' +
            '<div class="tg-help-item">' +
              '<div class="tg-step-num">1</div>' +
              '<div class="tg-step-body">' +
                '<div class="tg-step-title">Inicia sesión con la Zona Wi-Fi de tu móvil (1 minuto)</div>' +
                '<div class="tg-step-desc">Conecta la TV a los datos compartidos de tu teléfono, escanea el QR para vincularla y luego regresa al Wi-Fi de tu casa. La sesión quedará guardada en la TV.</div>' +
              "</div>" +
            "</div>" +
            '<div class="tg-help-item">' +
              '<div class="tg-step-num">2</div>' +
              '<div class="tg-step-body">' +
                '<div class="tg-step-title">Cambia el DNS de la TV a 1.1.1.1 o 8.8.8.8</div>' +
                '<div class="tg-step-desc">En tu TV Samsung ve a <b>Configuración › General › Red › Estado de red › Configuración IP</b>, elige DNS manual y escribe <b>1.1.1.1</b>.</div>' +
              "</div>" +
            "</div>" +
            '<div class="tg-help-item">' +
              '<div class="tg-step-num">3</div>' +
              '<div class="tg-step-body">' +
                '<div class="tg-step-title">Verifica la fecha y hora del televisor</div>' +
                '<div class="tg-step-desc">Si desenchufaste la TV de la corriente, el reloj interno puede reiniciarse e invalidar la conexión segura SSL. Ajústalo en <b>Configuración › General › Administrador del sistema › Hora › Reloj</b>.</div>' +
              "</div>" +
            "</div>" +
          "</div>" +
          '<div class="tg-modal-actions">' +
            '<button type="button" class="tg-action-btn is-focused" id="tg-help-btn-close"><span>Entendido, volver al QR</span></button>' +
          "</div>" +
        "</div>" +
      "</div>";

    app.appendChild(sec);
    bindMouseClicks();
    return sec;
  }

  function bindMouseClicks() {
    function onClick(id, fn) {
      var el = doc.getElementById(id);
      if (el) el.onclick = fn;
    }
    onClick("tg-btn-refresh", function () { setMainFocus(0); requestNewQr(0); });
    onClick("tg-btn-diag", function () { setMainFocus(1); openDiagModal(); });
    onClick("tg-btn-help", function () { setMainFocus(2); openHelpModal(); });
    onClick("tg-diag-btn-retry", function () { closeModals(); requestNewQr(0); });
    onClick("tg-diag-btn-report", function () { openReportModal(); });
    onClick("tg-diag-btn-help", function () { openHelpModal(); });
    onClick("tg-diag-btn-close", function () { closeModals(); });
    onClick("tg-report-btn-close", function () { openDiagModal(); });
    onClick("tg-help-btn-close", function () { closeModals(); });
  }

  function setMainFocus(idx) {
    _focusIdx = Math.max(0, Math.min(MAIN_BUTTON_IDS.length - 1, idx));
    for (var i = 0; i < MAIN_BUTTON_IDS.length; i++) {
      var el = doc.getElementById(MAIN_BUTTON_IDS[i]);
      if (el) {
        if (i === _focusIdx && !_modalMode) el.classList.add("is-focused");
        else el.classList.remove("is-focused");
      }
    }
  }

  function setDiagFocus(idx) {
    _modalFocusIdx = Math.max(0, Math.min(DIAG_BUTTON_IDS.length - 1, idx));
    for (var i = 0; i < DIAG_BUTTON_IDS.length; i++) {
      var el = doc.getElementById(DIAG_BUTTON_IDS[i]);
      if (el) {
        if (i === _modalFocusIdx) el.classList.add("is-focused");
        else el.classList.remove("is-focused");
      }
    }
  }

  function clearTimers() {
    if (_pollTimer) { clearTimeout(_pollTimer); _pollTimer = null; }
    if (_tickTimer) { clearInterval(_tickTimer); _tickTimer = null; }
    if (_retryTimer) { clearTimeout(_retryTimer); _retryTimer = null; }
  }

  function formatRemainingTime(ms) {
    var totalSec = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(totalSec / 60);
    var s = totalSec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function setStatusPill(stateClass, text) {
    var pill = doc.getElementById("tg-login-status-pill");
    var txt = doc.getElementById("tg-login-status-text");
    if (pill) pill.className = "tg-login-status-pill " + (stateClass || "");
    if (txt) txt.textContent = text || "";
  }

  function showNotice(msg) {
    var alertEl = doc.getElementById("tg-login-alert");
    if (!alertEl) return;
    if (msg) {
      alertEl.textContent = msg;
      alertEl.style.display = "block";
    } else {
      alertEl.textContent = "";
      alertEl.style.display = "none";
    }
  }

  function renderLoadingState(retryAttempt) {
    var box = doc.getElementById("tg-qr-box");
    var codeVal = doc.getElementById("tg-qr-code-value");
    var inlineCode = doc.getElementById("tg-alt-inline-code");
    var timerTxt = doc.getElementById("tg-qr-timer-text");
    var bar = doc.getElementById("tg-qr-progress-fill");
    var lbl = retryAttempt > 0 ? "Reintentando conexión (" + (retryAttempt + 1) + "/3)…" : "Generando código seguro…";
    if (box) {
      box.innerHTML =
        '<div class="tg-qr-loading">' +
          '<div class="tg-qr-spinner"></div>' +
          '<div class="tg-qr-loading-label">' + lbl + "</div>" +
        "</div>";
    }
    if (codeVal) codeVal.textContent = "---- ----";
    if (inlineCode) inlineCode.textContent = "---- ----";
    if (timerTxt) timerTxt.textContent = lbl;
    if (bar) bar.style.width = "100%";
    setStatusPill("is-waiting", "Conectando con @" + BOT_USERNAME + "…");
  }

  function renderWaitingState(login) {
    var box = doc.getElementById("tg-qr-box");
    var codeVal = doc.getElementById("tg-qr-code-value");
    var inlineCode = doc.getElementById("tg-alt-inline-code");
    var disp = login.displayCode || (login.code ? login.code.slice(0, 4) + "-" + login.code.slice(4) : "----");
    var svgHtml = createQrSvgMarkup(login.url, 276);
    if (box) {
      box.innerHTML = svgHtml || '<div class="tg-qr-fallback-text">' + disp + "</div>";
    }
    if (codeVal) codeVal.textContent = disp;
    if (inlineCode) inlineCode.textContent = disp;
    setStatusPill("is-ready", "Esperando confirmación en Telegram…");
    updateCountdownUI();
  }

  function renderExpiredOrErrorState(isError, errMsg) {
    var box = doc.getElementById("tg-qr-box");
    var timerTxt = doc.getElementById("tg-qr-timer-text");
    var bar = doc.getElementById("tg-qr-progress-fill");
    if (bar) bar.style.width = "0%";
    if (box) {
      box.innerHTML =
        '<div class="tg-qr-state-box ' + (isError ? "is-error" : "is-expired") + '">' +
          '<svg class="tg-qr-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
            (isError
              ? '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'
              : '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>') +
          "</svg>" +
          '<div class="tg-qr-state-title">' + (isError ? "Sin conexión al servidor" : "El código QR venció") + "</div>" +
          '<div class="tg-qr-state-sub">' + (isError ? (errMsg || "Pulsa OK en Generar nuevo QR o abre el Diagnóstico de red.") : "Pulsa OK en Generar nuevo QR para obtener otro código.") + "</div>" +
        "</div>";
    }
    if (timerTxt) {
      timerTxt.textContent = isError ? "No se pudo obtener el código QR" : "Código expirado · Genera uno nuevo";
    }
    setStatusPill("is-error", isError ? "Error de conexión · Revisa el diagnóstico" : "Código vencido · Pulsa OK para renovar");
    setMainFocus(0);
  }

  function renderDoneState(userName) {
    var box = doc.getElementById("tg-qr-box");
    var timerTxt = doc.getElementById("tg-qr-timer-text");
    var bar = doc.getElementById("tg-qr-progress-fill");
    if (bar) bar.style.width = "100%";
    if (box) {
      box.innerHTML =
        '<div class="tg-qr-state-box is-done">' +
          '<svg class="tg-qr-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>' +
          '<div class="tg-qr-state-title">¡Televisor vinculado!</div>' +
          '<div class="tg-qr-state-sub">Bienvenido, ' + (userName || "Usuario") + "</div>" +
        "</div>";
    }
    if (timerTxt) timerTxt.textContent = "Procesando y preparando tu versión de Xuper Eclectic…";
    setStatusPill("is-done", "Sesión iniciada · " + (userName || "Usuario"));
    try {
      var oldOv = doc.getElementById("tg-post-login-loader");
      if (oldOv && oldOv.parentNode) oldOv.parentNode.removeChild(oldOv);
      var ov = doc.createElement("div");
      ov.id = "tg-post-login-loader";
      ov.style.cssText = "position:fixed;left:0;top:0;width:1920px;height:1080px;z-index:9900;background:#050811;display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-orient:vertical;-webkit-flex-direction:column;flex-direction:column;-webkit-box-align:center;-webkit-align-items:center;align-items:center;-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;text-align:center;";
      ov.innerHTML =
        '<div class="tg-qr-spinner" style="width:68px;height:68px;border:5px solid rgba(56,189,248,0.22);border-top-color:#38bdf8;border-radius:50%;margin-bottom:26px;-webkit-animation:splash-spin 0.85s linear infinite;animation:splash-spin 0.85s linear infinite;"></div>' +
        '<div style="font-size:38px;font-weight:700;color:#ffffff;margin-bottom:12px;">¡Cuenta vinculada! Bienvenido, ' + escapeHtml(userName || "Usuario") + '</div>' +
        '<div style="font-size:23px;color:#94a3b8;">Preparando y cargando Xuper Eclectic para tu Smart TV…</div>';
      var scr = doc.getElementById("screen-tg-login") || doc.body;
      if (scr) scr.appendChild(ov);
    } catch (_) {}
  }

  function updateCountdownUI() {
    if (!_loginData) return;
    var rem = _loginData.expiresAt - Date.now();
    var timerTxt = doc.getElementById("tg-qr-timer-text");
    var bar = doc.getElementById("tg-qr-progress-fill");
    if (rem <= 0) {
      clearTimers();
      _loginData = null;
      renderExpiredOrErrorState(false);
      return;
    }
    var pct = Math.max(0, Math.min(100, (rem / (_loginData.totalMs || 300000)) * 100));
    if (bar) bar.style.width = pct.toFixed(1) + "%";
    if (timerTxt) timerTxt.textContent = "El código vence en " + formatRemainingTime(rem);
  }

  function requestNewQr(attempt) {
    var tryNum = attempt || 0;
    clearTimers();
    _loginData = null;
    renderLoadingState(tryNum);

    postApi("/tv/login", {
      deviceId: getDeviceId(),
      model: getDeviceModel(),
      version: getAppVersion()
    }, "", 9000, function (err, res, st) {
      if (!_active) return;
      if (err || !res || !res.ok || !res.code || !res.url) {
        if (tryNum < 2) {
          _retryTimer = setTimeout(function () {
            requestNewQr(tryNum + 1);
          }, (tryNum + 1) * 1800);
          return;
        }
        renderExpiredOrErrorState(true, (err && err.message) || ("HTTP " + st));
        return;
      }

      var ttlMs = Number(res.expiresIn || 300) * 1000;
      _loginData = {
        code: String(res.code),
        displayCode: String(res.displayCode || ""),
        key: String(res.key),
        url: String(res.url),
        intervalMs: Math.max(2500, Number(res.interval || 3) * 1000),
        totalMs: ttlMs,
        expiresAt: Date.now() + ttlMs
      };

      renderWaitingState(_loginData);

      _tickTimer = setInterval(updateCountdownUI, 1000);
      schedulePoll();
    });
  }

  function schedulePoll() {
    if (!_active || !_loginData) return;
    if (_pollTimer) clearTimeout(_pollTimer);
    _pollTimer = setTimeout(function () {
      if (!_active || !_loginData) return;
      if (Date.now() >= _loginData.expiresAt) {
        clearTimers();
        _loginData = null;
        renderExpiredOrErrorState(false);
        return;
      }
      postApi("/tv/login/status", {
        code: _loginData.code,
        key: _loginData.key
      }, "", 7000, function (err, res) {
        if (!_active || !_loginData) return;
        if (!err && res && res.status === "linked" && res.token) {
          clearTimers();
          var user = res.user || {};
          setSession({
            token: res.token,
            id: user.id || "",
            name: user.name || user.fullName || "Usuario",
            username: user.username || "",
            premium: !!user.premium,
            linkedAt: Date.now()
          });
          renderDoneState(user.name || "Usuario");
          // Restaurar favoritos/historial desde la nube, respaldar locales y descargar OTA completa si existe
          restoreUserDataFromCloud(function () {
            syncUserDataToCloud();
            var finishSignIn = function () {
              setTimeout(function () {
                closeLoginScreen();
                if (typeof _onSignedInCb === "function") {
                  var fn = _onSignedInCb;
                  _onSignedInCb = null;
                  fn();
                }
              }, 1250);
            };
            if (root.XuperOTA && typeof root.XuperOTA.checkAfterLogin === "function") {
              root.XuperOTA.checkAfterLogin(function (updated) {
                if (updated) {
                  try { root.location.reload(); return; } catch (_) {}
                }
                finishSignIn();
              });
            } else {
              finishSignIn();
            }
          });
          return;
        }
        if (!err && res && res.status === "expired") {
          clearTimers();
          _loginData = null;
          renderExpiredOrErrorState(false);
          return;
        }
        schedulePoll();
      });
    }, _loginData.intervalMs);
  }

  // ==========================================================================
  // DIAGNOSTIC & OFFLINE SUPPORT QR MODALS
  // ==========================================================================

  function runDiagnostics(cb) {
    var checks = [];
    var now = new Date();
    var yr = now.getFullYear();
    var netOnline = typeof navigator !== "undefined" && navigator.onLine !== undefined ? !!navigator.onLine : true;

    checks.push({
      id: "network",
      name: "Enlace de red local (Wi-Fi / Ethernet)",
      status: netOnline ? "ok" : "error",
      detail: netOnline ? "Interfaz de red activa en el televisor" : "El televisor reporta que no hay red conectada"
    });

    var clockOk = yr >= 2025 && yr <= 2028;
    checks.push({
      id: "clock",
      name: "Reloj del sistema y certificados SSL",
      status: clockOk ? "ok" : "error",
      detail: clockOk ? ("Fecha válida (" + yr + ")") : ("Año incorrecto (" + yr + ") · Invalida certificados HTTPS")
    });

    var eps = getEndpoints();
    var t0 = Date.now();
    var xhr1 = new XMLHttpRequest();
    xhr1.open("GET", eps[0] + "/health?t=" + t0, true);
    xhr1.timeout = 5000;
    xhr1.onload = function () {
      var ms1 = Date.now() - t0;
      var ok1 = xhr1.status >= 200 && xhr1.status < 300;
      checks.push({
        id: "primary",
        name: "Gateway Principal (gate.xupereclectic.xyz)",
        status: ok1 ? "ok" : "warn",
        detail: ok1 ? ("Conectado (" + ms1 + " ms)") : ("HTTP " + xhr1.status)
      });
      checkSecondary(ok1);
    };
    xhr1.onerror = xhr1.ontimeout = function () {
      checks.push({
        id: "primary",
        name: "Gateway Principal (gate.xupereclectic.xyz)",
        status: "error",
        detail: "Inaccesible (posible filtro DNS del operador)"
      });
      checkSecondary(false);
    };
    try { xhr1.send(); } catch (_) { checkSecondary(false); }

    function checkSecondary(primaryOk) {
      if (eps.length < 2) {
        finish(primaryOk, false);
        return;
      }
      var t1 = Date.now();
      var xhr2 = new XMLHttpRequest();
      xhr2.open("GET", eps[1] + "/health?t=" + t1, true);
      xhr2.timeout = 5000;
      xhr2.onload = function () {
        var ms2 = Date.now() - t1;
        var ok2 = xhr2.status >= 200 && xhr2.status < 300;
        checks.push({
          id: "secondary",
          name: "Gateway de Respaldo (Cloudflare Edge B)",
          status: ok2 ? "ok" : "warn",
          detail: ok2 ? ("Conectado (" + ms2 + " ms)") : ("HTTP " + xhr2.status)
        });
        finish(primaryOk, ok2);
      };
      xhr2.onerror = xhr2.ontimeout = function () {
        checks.push({
          id: "secondary",
          name: "Gateway de Respaldo (Cloudflare Edge B)",
          status: "error",
          detail: "Inaccesible en esta red"
        });
        finish(primaryOk, false);
      };
      try { xhr2.send(); } catch (_) { finish(primaryOk, false); }
    }

    function finish(ok1, ok2) {
      var verdict = "ok";
      var title = "Conexión lista para vincular";
      var rec = "Los servidores de Xuper Eclectic responden correctamente. Pulsa en Reintentar conexión para generar tu código QR.";
      if (!netOnline) {
        verdict = "no-internet";
        title = "El televisor no tiene conexión a internet";
        rec = "Revisa la conexión Wi-Fi o el cable de red de tu televisor y reinicia tu router.";
      } else if (!clockOk) {
        verdict = "clock-wrong";
        title = "Reloj del televisor desincronizado";
        rec = "El reloj de la TV marca el año " + yr + ". Ve a Configuración › General › Administrador del sistema › Hora › Reloj y pon la fecha actual.";
      } else if (!ok1 && !ok2) {
        verdict = "all-blocked";
        title = "Bloqueo DNS de tu proveedor de internet";
        rec = "Tu operador filtra la conexión. Cambia el DNS de la TV a 1.1.1.1 o conecta la TV 1 minuto a la Zona Wi-Fi de tu móvil para iniciar sesión.";
      } else if (!ok1 && ok2) {
        verdict = "relay-only";
        title = "Gateway de respaldo activo";
        rec = "El servidor principal está filtrado por tu operador, pero el servidor de respaldo funciona. Pulsa Reintentar conexión.";
      }
      _lastDiagResult = { verdict: verdict, title: title, recommendation: rec, checks: checks };
      cb(_lastDiagResult);
    }
  }

  function openDiagModal() {
    _modalMode = "diag";
    var dm = doc.getElementById("tg-diag-modal");
    var rm = doc.getElementById("tg-report-modal");
    var hm = doc.getElementById("tg-help-modal");
    if (rm) rm.style.display = "none";
    if (hm) hm.style.display = "none";
    if (dm) dm.style.display = "flex";
    setDiagFocus(0);

    var listEl = doc.getElementById("tg-diag-list");
    var verdEl = doc.getElementById("tg-diag-verdict");
    if (listEl) listEl.innerHTML = '<div class="tg-diag-running">Analizando red y servidores…</div>';
    if (verdEl) verdEl.innerHTML = "";

    runDiagnostics(function (res) {
      if (!listEl || !verdEl) return;
      var html = "";
      for (var i = 0; i < res.checks.length; i++) {
        var c = res.checks[i];
        html +=
          '<div class="tg-diag-row is-' + c.status + '">' +
            '<span class="tg-diag-badge">' + (c.status === "ok" ? "OK" : c.status === "warn" ? "AVISO" : "FALLO") + "</span>" +
            '<div class="tg-diag-info">' +
              '<div class="tg-diag-name">' + c.name + "</div>" +
              '<div class="tg-diag-detail">' + c.detail + "</div>" +
            "</div>" +
          "</div>";
      }
      listEl.innerHTML = html;
      verdEl.className = "tg-diag-verdict is-" + (res.verdict === "ok" ? "ok" : res.verdict === "relay-only" ? "warn" : "error");
      verdEl.innerHTML =
        '<div class="tg-diag-verdict-title">' + res.title + "</div>" +
        '<div class="tg-diag-verdict-desc">' + res.recommendation + "</div>";
    });
  }

  function openReportModal() {
    _modalMode = "report";
    var dm = doc.getElementById("tg-diag-modal");
    var rm = doc.getElementById("tg-report-modal");
    var hm = doc.getElementById("tg-help-modal");
    if (dm) dm.style.display = "none";
    if (hm) hm.style.display = "none";
    if (rm) rm.style.display = "flex";

    var wrap = doc.getElementById("tg-report-qr-wrap");
    var meta = doc.getElementById("tg-report-meta");
    var ver = getAppVersion().replace(/\./g, "_");
    var mod = getDeviceModel().replace(/[^A-Za-z0-9]/g, "").slice(0, 18) || "SamsungTV";
    var vCode = (_lastDiagResult && _lastDiagResult.verdict) ? _lastDiagResult.verdict : "net";
    var diagUrl = "https://t.me/" + BOT_USERNAME + "?start=diag-" + ver + "-" + vCode + "-" + mod;
    if (wrap) wrap.innerHTML = createQrSvgMarkup(diagUrl, 230);
    if (meta) {
      meta.innerHTML =
        "<div>Televisor: <b>" + getDeviceModel() + "</b></div>" +
        "<div>ID Dispositivo: <b>" + getDeviceId().slice(0, 16) + "</b></div>" +
        "<div>Versión App: <b>" + getAppVersion() + "</b></div>" +
        "<div>Estado Red: <b>" + ((_lastDiagResult && _lastDiagResult.title) || "Verificando") + "</b></div>";
    }
  }

  function openHelpModal() {
    _modalMode = "help";
    var dm = doc.getElementById("tg-diag-modal");
    var rm = doc.getElementById("tg-report-modal");
    var hm = doc.getElementById("tg-help-modal");
    if (dm) dm.style.display = "none";
    if (rm) rm.style.display = "none";
    if (hm) hm.style.display = "flex";
  }

  function closeModals() {
    _modalMode = "";
    var dm = doc.getElementById("tg-diag-modal");
    var rm = doc.getElementById("tg-report-modal");
    var hm = doc.getElementById("tg-help-modal");
    if (dm) dm.style.display = "none";
    if (rm) rm.style.display = "none";
    if (hm) hm.style.display = "none";
    setMainFocus(_focusIdx);
  }

  // ==========================================================================
  // PUBLIC SCREEN LIFECYCLE & D-PAD HANDLER
  // ==========================================================================

  function openLoginScreen(onSignedIn, noticeText) {
    var sec = ensureDom();
    _active = true;
    _modalMode = "";
    _onSignedInCb = onSignedIn || null;
    _customNotice = noticeText || "";

    // Pausar cualquier reproducción activa si se revocó la sesión en caliente
    try {
      var vid = doc.getElementById("player-video");
      if (vid && !vid.paused) vid.pause();
      if (root.CactusAVPlay && typeof root.CactusAVPlay.stop === "function") {
        root.CactusAVPlay.stop();
      }
    } catch (_) {}

    // Ocultar splash screen para que el QR sea visible de inmediato
    try {
      var splash = doc.getElementById("splash-screen");
      if (splash) {
        splash.classList.add("is-hidden");
        setTimeout(function () {
          splash.style.display = "none";
          root.__splashScreenVisible = false;
        }, 350);
      }
    } catch (_) {}

    sec.classList.add("is-active");
    sec.style.display = "block";
    showNotice(_customNotice);
    setMainFocus(0);
    requestNewQr(0);
  }

  function closeLoginScreen() {
    _active = false;
    _modalMode = "";
    clearTimers();
    var sec = doc.getElementById("screen-tg-login");
    if (sec) {
      sec.classList.remove("is-active");
      sec.style.display = "none";
    }
  }

  function handleKey(e) {
    if (!_active) return false;
    var k = e.keyCode || e.which || 0;
    var isLeft = (k === 37);
    var isUp = (k === 38);
    var isRight = (k === 39);
    var isDown = (k === 40);
    var isEnter = (k === 13 || k === 29443);
    var isBack = (k === 10009 || k === 461 || k === 27 || k === 8);

    if (e.preventDefault) e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();

    if (_modalMode === "report") {
      if (isEnter || isBack) openDiagModal();
      return true;
    }

    if (_modalMode === "help") {
      if (isEnter || isBack) closeModals();
      return true;
    }

    if (_modalMode === "diag") {
      if (isLeft && _modalFocusIdx > 0) {
        setDiagFocus(_modalFocusIdx - 1);
      } else if (isRight && _modalFocusIdx < DIAG_BUTTON_IDS.length - 1) {
        setDiagFocus(_modalFocusIdx + 1);
      } else if (isBack) {
        closeModals();
      } else if (isEnter) {
        if (_modalFocusIdx === 0) { closeModals(); requestNewQr(0); }
        else if (_modalFocusIdx === 1) { openReportModal(); }
        else if (_modalFocusIdx === 2) { openHelpModal(); }
        else { closeModals(); }
      }
      return true;
    }

    // Pantalla principal del QR
    if (isLeft && _focusIdx > 0) {
      setMainFocus(_focusIdx - 1);
    } else if (isRight && _focusIdx < MAIN_BUTTON_IDS.length - 1) {
      setMainFocus(_focusIdx + 1);
    } else if (isUp) {
      setMainFocus(0);
    } else if (isDown) {
      setMainFocus(Math.min(MAIN_BUTTON_IDS.length - 1, _focusIdx + 1));
    } else if (isEnter) {
      if (_focusIdx === 0) requestNewQr(0);
      else if (_focusIdx === 1) openDiagModal();
      else if (_focusIdx === 2) openHelpModal();
    } else if (isBack) {
      try {
        if (root.tizen && root.tizen.application && root.tizen.application.getCurrentApplication) {
          root.tizen.application.getCurrentApplication().exit();
        }
      } catch (_) {}
    }
    return true;
  }

  // ==========================================================================
  // BACKGROUND SESSION VERIFICATION (/tv/session) & LOGOUT
  // ==========================================================================

  function verifySessionNow(onRevoked) {
    var sess = getSession();
    if (!sess || !sess.token) return;
    postApi("/tv/session", {
      deviceId: getDeviceId(),
      model: getDeviceModel(),
      version: getAppVersion()
    }, sess.token, 9000, function (err, res, st) {
      if (st === 401) {
        var reason = (res && res.reason) || "Tu sesión de Telegram expiró o saliste del canal oficial.";
        setSession(null);
        if (typeof onRevoked === "function") {
          onRevoked(reason);
        } else {
          openLoginScreen(function () {
            try { root.location.reload(); } catch (_) {}
          }, reason);
        }
        return;
      }
      if (!err && st === 200 && res && res.ok && res.user) {
        setSession({
          token: sess.token,
          id: res.user.id || sess.id,
          name: res.user.name || sess.name,
          username: res.user.username || sess.username,
          premium: !!res.user.premium,
          linkedAt: sess.linkedAt
        });
      }
    });
  }

  function isPremium() {
    var sess = getSession();
    return !!(sess && sess.premium === true);
  }

  function refreshSession(cb) {
    var sess = getSession();
    if (!sess || !sess.token) {
      if (typeof cb === "function") cb(null, { signedIn: false, premium: false, user: null });
      return;
    }
    postApi("/tv/session", {
      deviceId: getDeviceId(),
      model: getDeviceModel(),
      version: getAppVersion(),
      forceFresh: true
    }, sess.token, 9000, function (err, res, st) {
      if (st === 401) {
        var reason = (res && res.reason) || "Tu sesión de Telegram expiró o esta TV fue desvinculada.";
        setSession(null);
        if (typeof cb === "function") cb(new Error(reason), { signedIn: false, premium: false, revoked: true, reason: reason });
        return;
      }
      if (!err && st === 200 && res && res.ok && res.user) {
        var updated = {
          token: sess.token,
          id: res.user.id || sess.id,
          name: res.user.name || sess.name,
          username: res.user.username || sess.username,
          premium: !!res.user.premium,
          linkedAt: sess.linkedAt
        };
        setSession(updated);
        if (typeof cb === "function") cb(null, { signedIn: true, premium: !!updated.premium, user: updated });
        return;
      }
      if (typeof cb === "function") cb(err || new Error("No se pudo verificar con el servidor"), { signedIn: true, premium: isPremium(), user: sess });
    });
  }

  function startBackgroundServices(onRevoked) {
    if (_verifyTimer) clearTimeout(_verifyTimer);
    _verifyTimer = setTimeout(function () {
      verifySessionNow(onRevoked);
      restoreUserDataFromCloud(function () {
        syncUserDataToCloud();
      });
    }, VERIFY_DELAY_MS);

    if (_cloudTimer) clearInterval(_cloudTimer);
    _cloudTimer = setInterval(function () {
      if (isSignedIn()) {
        syncUserDataToCloud();
      }
    }, CLOUD_SYNC_INTERVAL_MS);

    setInterval(function () {
      if (isSignedIn()) {
        verifySessionNow(onRevoked);
      }
    }, VERIFY_INTERVAL_MS);
  }

  function logout(cb) {
    var tok = getToken();
    setSession(null);
    if (tok) {
      postApi("/tv/logout", { deviceId: getDeviceId() }, tok, 5000, function () {
        if (cb) cb();
        else openLoginScreen(function () { try { root.location.reload(); } catch (_) {} }, "Cerraste la sesión de Telegram en este televisor.");
      });
    } else {
      if (cb) cb();
      else openLoginScreen(function () { try { root.location.reload(); } catch (_) {} }, "Cerraste la sesión de Telegram en este televisor.");
    }
  }

  root.XuperTgAuth = {
    BOT_USERNAME: BOT_USERNAME,
    CHANNEL_INVITE_URL: CHANNEL_INVITE_URL,
    detectTizenTier: detectTizenTier,
    getTizenPlatformVersion: getTizenPlatformVersion,
    isSignedIn: isSignedIn,
    isPremium: isPremium,
    refreshSession: refreshSession,
    isActive: function () { return _active; },
    getSession: getSession,
    getToken: getToken,
    getDeviceId: getDeviceId,
    getDeviceModel: getDeviceModel,
    openLoginScreen: openLoginScreen,
    closeLoginScreen: closeLoginScreen,
    handleKey: handleKey,
    verifySessionNow: verifySessionNow,
    startBackgroundServices: startBackgroundServices,
    syncUserDataToCloud: syncUserDataToCloud,
    restoreUserDataFromCloud: restoreUserDataFromCloud,
    createQrSvgMarkup: createQrSvgMarkup,
    createQrGifMarkup: createQrGifMarkup,
    logout: logout
  };
})(typeof globalThis !== "undefined" ? globalThis : window, document);
