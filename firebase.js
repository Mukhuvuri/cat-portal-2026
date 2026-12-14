// firebase.js - Shared Database for CAT Portal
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
async function cloudSave() {
  try {
    let data = {};
    ["catUsers","catContents","catQuizzes","catTasks","catAnnounces","catQuizResults","catPATSubmissions","catPATPhases","catNotifications","catQuestions","catManualMarks","catLoginAttempts","catAdminCreds"].forEach(k => {
      data[k] = localStorage.getItem(k) || "[]";
    });
    data.updatedAt = new Date().toISOString();
    await cloudDoc.set(data);
  } catch(e) { console.log("Cloud save failed", e); }
}
async function cloudLoad() {
  try {
    let snap = await cloudDoc.get();
    if (!snap.exists) { await cloudSave(); return; }
    let data = snap.data(); let changed = false;
    Object.keys(data).forEach(k => {
      if (k === "updatedAt") return;
      if (localStorage.getItem(k) !== data[k]) { localStorage.setItem(k, data[k]); changed = true; }
    });
    if (changed) location.reload();
  } catch(e) { console.log("Cloud load failed", e); }
}
setInterval(cloudLoad, 10000);
let _origSet = localStorage.setItem.bind(localStorage);
localStorage.setItem = function(k, v) {
  _origSet(k, v);
  if (k.startsWith("cat")) {
    clearTimeout(window._cloudTimer);
    window._cloudTimer = setTimeout(cloudSave, 1000);
  }
};