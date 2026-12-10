/* Local JSONP stub for invite-hub flow test (temporary) */
(function(){
  var s=document.currentScript,src=s?s.src:"",q=src.split("?")[1]||"",o={};
  q.split("&").forEach(function(p){var i=p.indexOf("=");if(i>0)o[decodeURIComponent(p.slice(0,i))]=decodeURIComponent(p.slice(i+1));});
  var act=o.action||"",svc=o.service||"",out={ok:true};
  if(act==="stock")out={ok:true,stock:{pickle:22,muse:118,vooy:0,keyring:0,duet:0,cue:0,instinct:0,channelx:0}};
  else if(act==="claim")out={ok:true,link:svc==="muse"?"TESTC0DE":("https://pickle.com/i/TESTLINK1")};
  else if(act==="give")out={ok:true};
  else if(act==="report")out={ok:true};
  setTimeout(function(){var cb=o.callback;if(cb&&window[cb])window[cb](out);},180);
})();
