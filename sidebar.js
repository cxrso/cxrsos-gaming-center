/* CXRSO sidebar rebuild — Stage 1: read-only category discovery + native filter bridge */
(function(){
  "use strict";
  const KEY="cxrso-sidebar-collapsed-v2";
  function readSetting(key){try{return localStorage.getItem(key);}catch(_){return null;}}
  function writeSetting(key,value){try{localStorage.setItem(key,value);}catch(_){}}
  const ICONS={all:"⌂",featured:"✦",port:"🧩",tools:"🛠️",emulator:"🎮",nes:"🕹️",nds:"🎲",flash:"⚡",dos:"💾",fnf:"🎵",psx:"🎯",gba:"🎮",n64:"🟣"};
  function init(){
    if(document.getElementById("cxrso-sidebar")) return;
    // Remove stray newline escape markers accidentally rendered as page text.
    function removeStraySlashN(){
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      const stray=[];
      while(walker.nextNode()){
        const node=walker.currentNode;
        if(["/n","\\n"].includes(node.nodeValue.trim())) stray.push(node);
      }
      stray.forEach(node=>node.parentNode&&node.parentNode.removeChild(node));
    }
    removeStraySlashN();
    new MutationObserver(removeStraySlashN).observe(document.body,{childList:true,subtree:true});

    // Keep player mode in sync with the real viewer, including duplicate legacy openZone() definitions.
    const zoneViewer=document.getElementById("zoneViewer");
    if(zoneViewer){
      const syncPlayerMode=()=>{
        const open=zoneViewer.style.display!=="none" && zoneViewer.style.display!=="";
        document.body.classList.toggle("cxrso-game-open",open);
        if(open) document.body.classList.remove("cxrso-sidebar-mobile-open");
      };
      new MutationObserver(syncPlayerMode).observe(zoneViewer,{attributes:true,attributeFilter:["style","hidden"]});
      syncPlayerMode();
    }

    const nativeFilter=document.getElementById("filterOptions");
    const nativeSearch=document.getElementById("searchBar");
    const sidebar=document.createElement("aside");
    sidebar.id="cxrso-sidebar";
    sidebar.setAttribute("aria-label","Game center navigation");
    sidebar.innerHTML='<div class="cxrso-side-head"><div class="cxrso-side-brand">N Ξ X U S <span>GAMING</span></div><button class="cxrso-side-toggle" type="button" aria-label="Collapse sidebar" title="Collapse sidebar">‹</button></div><div class="nexus-side-search"></div><section class="cxrso-side-section"><div class="cxrso-side-label">Game sections</div><nav class="cxrso-side-nav" id="cxrso-side-categories" aria-label="Game categories"><div class="cxrso-side-empty">Loading categories…</div></nav></section><a class="cxrso-side-proxy" href="https://cxrsos-scramjet-engine.onrender.com/" target="_blank" rel="noopener noreferrer"><span class="cxrso-side-icon">◉</span><span class="cxrso-side-name">N Ξ X U S Browser</span><span class="nexus-proxy-arrow">↗</span></a><div class="cxrso-side-footer">Explore beyond the ordinary</div>';
    document.body.appendChild(sidebar);
    const searchMount=sidebar.querySelector(".nexus-side-search");
    if(nativeSearch&&searchMount)searchMount.appendChild(nativeSearch);
    const header=document.querySelector("body > header");
    if(header)header.classList.add("nexus-header-compact");
    const intro=document.querySelector(".cxrso-library-intro");
    const main=document.querySelector("main");
    if(main&&!document.getElementById("nexus-greeting")){const greeting=document.createElement("section");greeting.id="nexus-greeting";greeting.innerHTML='<div class="nexus-greeting-kicker">N Ξ X U S GAMING</div><h1></h1><p>Your next adventure starts here.</p>';main.insertBefore(greeting,main.firstChild);}
    const allWrapper=document.getElementById("allZonesWrapper");
    if(main&&allWrapper&&!document.getElementById("nexus-start-prompt")){const prompt=document.createElement("section");prompt.id="nexus-start-prompt";prompt.innerHTML='<div class="nexus-start-orbit">✦</div><h2>Select a category or search to get started!</h2><p>Choose a game section from the sidebar, or search for a game above.</p>';allWrapper.parentNode.insertBefore(prompt,allWrapper);}
    document.body.classList.add("nexus-awaiting-choice");
    if(intro)intro.hidden=true;
    const allSummary=document.getElementById("allSummary");if(allSummary)allSummary.hidden=true;
    setupWelcome();
    const mobile=document.createElement("button");mobile.id="cxrso-side-mobile";mobile.type="button";mobile.textContent="☰";mobile.setAttribute("aria-label","Open game navigation");document.body.appendChild(mobile);
    // N Ξ X U S uses one fixed visual identity: deep-space + liquid glass.
    document.body.dataset.cxrsoTheme="maroon";
    document.body.dataset.cxrsoWallpaper="ambient";
    const collapsed=readSetting(KEY)==="true";
    document.body.classList.toggle("cxrso-sidebar-collapsed",collapsed);
    document.body.classList.toggle("cxrso-sidebar-expanded",!collapsed);
    function setCollapsed(value){document.body.classList.toggle("cxrso-sidebar-collapsed",value);document.body.classList.toggle("cxrso-sidebar-expanded",!value);writeSetting(KEY,String(value));const b=sidebar.querySelector(".cxrso-side-toggle");b.textContent=value?"›":"‹";b.setAttribute("aria-label",value?"Expand sidebar":"Collapse sidebar");}
    setCollapsed(collapsed);
    sidebar.querySelector(".cxrso-side-toggle").addEventListener("click",()=>setCollapsed(!document.body.classList.contains("cxrso-sidebar-collapsed")));
    document.body.classList.add("cxrso-sidebar-mobile-open");mobile.setAttribute("aria-expanded","true");mobile.setAttribute("aria-controls","cxrso-sidebar");mobile.addEventListener("click",()=>{const opened=document.body.classList.toggle("cxrso-sidebar-mobile-open");mobile.setAttribute("aria-expanded",String(opened));});
    function closeMobile(){document.body.classList.remove("cxrso-sidebar-mobile-open");mobile.setAttribute("aria-expanded","false");}
    document.addEventListener("click",e=>{if(document.body.classList.contains("cxrso-sidebar-mobile-open")&&!sidebar.contains(e.target)&&!mobile.contains(e.target))closeMobile();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("cxrso-sidebar-mobile-open")){closeMobile();mobile.focus();}});
    function markActive(button){sidebar.querySelectorAll(".cxrso-side-link").forEach(b=>b.removeAttribute("aria-current"));if(button)button.setAttribute("aria-current","page");}
    function syncActiveFromNative(){if(!nativeFilter)return;const selected=nativeFilter.value;const button=Array.from(categoryNav.querySelectorAll("[data-tag]")).find(b=>b.dataset.tag===selected);markActive(button);}
    if(nativeFilter)nativeFilter.addEventListener("change",syncActiveFromNative);
    sidebar.addEventListener("click",e=>{
      const button=e.target.closest(".cxrso-side-link");if(!button)return;markActive(button);
      
      if(!nativeFilter||!nativeSearch)return;
      document.body.classList.remove("nexus-awaiting-choice");
      nativeSearch.value="";
      nativeSearch.dispatchEvent(new Event("input",{bubbles:true}));
      nativeFilter.value=button.dataset.tag||"none";
      nativeFilter.dispatchEvent(new Event("change",{bubbles:true}));
      const all=document.getElementById("allZonesWrapper");if(all)all.open=true;
      closeMobile();
    });
    const categoryNav=document.getElementById("cxrso-side-categories");
    function syncCategories(){
      if(!nativeFilter)return;
      const options=Array.from(nativeFilter.options).filter(o=>o.value&&o.value!=="none");
      if(!options.length){categoryNav.innerHTML='<div class="cxrso-side-empty">Categories will appear when the game list loads.</div>';return;}
      const current=new Set(Array.from(categoryNav.querySelectorAll("[data-tag]")).map(b=>b.dataset.tag));
      const next=new Set(options.map(o=>o.value));
      if(current.size===next.size&&Array.from(next).every(v=>current.has(v))){refreshCounts();return;}
      categoryNav.innerHTML="";
      options.forEach(option=>{
        const b=document.createElement("button");b.type="button";b.className="cxrso-side-link";b.dataset.tag=option.value;
        const icon=document.createElement("span");icon.className="cxrso-side-icon";icon.textContent=ICONS[option.value]||"◈";
        const name=document.createElement("span");name.className="cxrso-side-name";name.textContent=option.textContent||option.value;
        b.append(icon,name);categoryNav.appendChild(b);
      });
      refreshCounts();
    }
    function refreshCounts(){
      // The canonical category membership is zone.special in the original data.
      // Do not infer category totals from rendered cards.
    }
    if(nativeFilter){
      new MutationObserver(syncCategories).observe(nativeFilter,{childList:true,subtree:true,attributes:true});
      if(Array.from(nativeFilter.options).some(o=>o.value==="none"))nativeFilter.value="none";
      syncCategories();
      syncActiveFromNative();
      nativeFilter.dispatchEvent(new Event("change",{bubbles:true}));
      const gameContainer=document.getElementById("container");
      if(gameContainer)new MutationObserver(refreshCounts).observe(gameContainer,{childList:true,subtree:true,attributes:true,attributeFilter:["data-tags","data-tag"]});
      refreshCounts();
      const updateDiscovery=()=>{const searching=!!(nativeSearch&&nativeSearch.value.trim());const choosing=!!(nativeFilter&&nativeFilter.value&&nativeFilter.value!=="none");document.body.classList.toggle("nexus-awaiting-choice",!searching&&!choosing);if(searching){const all=document.getElementById("allZonesWrapper");if(all)all.open=true;}};
      if(nativeSearch)nativeSearch.addEventListener("input",updateDiscovery);
      if(nativeFilter)nativeFilter.addEventListener("change",updateDiscovery);
      updateDiscovery();
    }
    window.addEventListener("storage",e=>{if(e.key===KEY)setCollapsed(e.newValue!=="false");});
  }

  async function setupWelcome(){
    const USER_KEY="nexus-gaming-username-v1";
    const CLAIM_KEY="nexus-gaming-username-claim-v1";
    const greeting=document.querySelector("#nexus-greeting h1");
    const setGreeting=name=>{if(greeting)greeting.textContent="Welcome, "+name;};
    const getClaimToken=()=>{
      let token="";try{token=localStorage.getItem(CLAIM_KEY)||"";}catch(_){}
      if(!token){const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);token=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");try{localStorage.setItem(CLAIM_KEY,token);}catch(_){}}
      return token;
    };
    let saved="";try{saved=(localStorage.getItem(USER_KEY)||"").trim();}catch(_){}
    const overlay=document.createElement("div");overlay.className="nexus-welcome-overlay";overlay.innerHTML='<form class="nexus-welcome-card"><div class="nexus-welcome-mark">N Ξ X U S</div><div class="nexus-welcome-kicker">WELCOME TO THE NEXT LEVEL</div><h1>Welcome</h1><p>Make a Unique Username:</p><input class="nexus-username-input" type="text" maxlength="20" minlength="2" autocomplete="nickname" placeholder="Enter your username" aria-label="Choose a username" required><button class="nexus-enter-button" type="submit">Enter <span>↗</span></button><div class="nexus-welcome-note" role="status">Usernames are unique across NEXUS.</div></form>';
    document.body.appendChild(overlay);
    const input=overlay.querySelector("input"),form=overlay.querySelector("form"),button=overlay.querySelector("button"),note=overlay.querySelector(".nexus-welcome-note");
    const claim=async name=>{
      const response=await fetch("/api/username",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username:name,claimToken:getClaimToken()})});
      let data={};try{data=await response.json();}catch(_){}
      if(response.status===409)throw new Error("That username is already taken. Try another one.");
      if(!response.ok)throw new Error(data.error||"Could not save your username. Please try again.");
      try{localStorage.setItem(USER_KEY,data.username||name);}catch(_){}
      setGreeting(data.username||name);
      overlay.classList.add("nexus-welcome-exit");
      window.setTimeout(()=>overlay.remove(),650);
    };
    input.focus();
    if(saved){input.value=saved;button.disabled=true;note.textContent="Checking your saved username…";try{await claim(saved);return;}catch(error){button.disabled=false;note.textContent=error.message;input.value="";}}
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      const name=input.value.trim().replace(/\s+/g," ");
      if(name.length<2){input.setCustomValidity("Please enter at least 2 characters.");input.reportValidity();return;}
      input.setCustomValidity("");button.disabled=true;note.textContent="Checking username availability…";
      try{await claim(name);}catch(error){note.textContent=error.message;button.disabled=false;input.focus();}
    });
  }

  // Cursor-tracked liquid-glass ripple for game tiles. Delegation supports dynamically loaded games.
  document.addEventListener("pointermove",event=>{
    if(event.pointerType==="touch")return;
    const target=event.target;
    if(!target||typeof target.closest!=="function")return;
    const tile=target.closest(".zone-item");
    if(!tile)return;
    const rect=tile.getBoundingClientRect();
    tile.style.setProperty("--nexus-pointer-x",(event.clientX-rect.left)+"px");
    tile.style.setProperty("--nexus-pointer-y",(event.clientY-rect.top)+"px");
  },{passive:true});
  // Strip advertising containers from the top-level N Ξ X U S page. Game content inside
  // cross-origin iframes is left untouched; these selectors target page-level ad units.
  (function removePageAds(){
    const selectors=[
      "[data-reviq-sticky-ad]",
      "[data-ad]",
      "#aniBox",
      "avp-player-ui[data-ad-owner='video']",
      "avp-video-ad",
      "#av-container",
      "[id^='aniview_slot_']",
      "[id^='google_ads_iframe_']",
      "iframe[title='3rd party ad content']"
    ];    const style=document.createElement("style");
    style.id="nexus-no-ads";
    style.textContent=selectors.join(",")+"{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important;width:0!important;height:0!important;max-height:0!important;overflow:hidden!important}";
    (document.head||document.documentElement).appendChild(style);
    const clean=root=>{
      if(!root||root.nodeType!==1)return;
      if(root.matches&&selectors.some(sel=>{try{return root.matches(sel)}catch(_){return false}})){root.remove();return;}
      if(root.querySelectorAll)selectors.forEach(sel=>{try{root.querySelectorAll(sel).forEach(node=>node.remove())}catch(_){}});
    };
    clean(document.body);
    const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(clean)));
    observer.observe(document.documentElement,{childList:true,subtree:true});
  })();

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();