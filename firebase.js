// Firebase - NEW PROJECT cat-portal-2026
const firebaseConfig = {
  apiKey: "AIzaSyDHzCtyxLR6D_yVk6VfqCHWvMuPea_8X_k",
  authDomain: "cat-portal-2026.firebaseapp.com",
  projectId: "cat-portal-2026",
  storageBucket: "cat-portal-2026.firebasestorage.app",
  messagingSenderId: "627812890993",
  appId: "1:627812890993:web:007e36424ca7d3a134ded0"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const cloudDoc = db.collection("cat-portal").doc("main");

// ALL keys we want to sync to cloud
const CLOUD_KEYS = ["catAnnounces","catUsers","catContent","catNotifications","catCurrentUser","catPending","catLearners"];

let isSyncingFromCloud = false;

// 1. SAVE everything to cloud
async function saveCloud(){
  try{
    const data = {};
    CLOUD_KEYS.forEach(k => {
      const v = localStorage.getItem(k);
      if(v) data[k] = v;
    });
    // also save announces array if it exists as variable
    if(typeof announces !== 'undefined') data["catAnnounces"] = JSON.stringify(announces);
    if(typeof contents !== 'undefined') data["catContent"] = JSON.stringify(contents);
    await cloudDoc.set(data, {merge:true});
    console.log("☁️ Saved to cloud");
  }catch(e){ console.log("Cloud save error:", e.message); }
}

// 2. LOAD from cloud on start
async function loadCloud(){
  try{
    const doc = await cloudDoc.get();
    if(!doc.exists) { console.log("No cloud data yet"); return; }
    const data = doc.data();
    isSyncingFromCloud = true;
    Object.keys(data).forEach(k => {
      localStorage.setItem(k, data[k]);
    });
    // update in-memory arrays if they exist
    if(data["catAnnounces"]) { try{ announces = JSON.parse(data["catAnnounces"]); }catch(e){} }
    if(data["catContent"]) { try{ contents = JSON.parse(data["catContent"]); }catch(e){} }
    isSyncingFromCloud = false;
    console.log("☁️ Loaded from cloud");
    if(typeof renderAnnounces === 'function') renderAnnounces();
    if(typeof renderContent === 'function') renderContent();
  }catch(e){ console.log("Cloud load error:", e.message); }
}

// 3. LIVE SYNC - when another device changes, update this device
cloudDoc.onSnapshot((doc)=>{
  if(!doc.exists || isSyncingFromCloud) return;
  const data = doc.data();
  Object.keys(data).forEach(k => {
    localStorage.setItem(k, data[k]);
  });
  if(data["catAnnounces"]) { try{ announces = JSON.parse(data["catAnnounces"]); }catch(e){} }
  if(typeof renderAnnounces === 'function') renderAnnounces();
  console.log("☁️ Live update from cloud");
});

// Load cloud when page opens
loadCloud();