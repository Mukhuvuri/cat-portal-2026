// ===== CAT PORTAL - app.js PART 1 =====
// Setup + Login + Register + Admin + Profile + Content + Announcements + Q&A

let users = JSON.parse(localStorage.getItem("catUsers") || "[]");
let contents = JSON.parse(localStorage.getItem("catContents") || "[]");
let quizzes = JSON.parse(localStorage.getItem("catQuizzes") || "[]");
let tasks = JSON.parse(localStorage.getItem("catTasks") || "[]");
let announces = JSON.parse(localStorage.getItem("catAnnounces") || "[]");
let quizResults = JSON.parse(localStorage.getItem("catQuizResults") || "[]");
let patSubmissions = JSON.parse(localStorage.getItem("catPATSubmissions") || "[]");
let patPhases = JSON.parse(localStorage.getItem("catPATPhases") || "[]");
let notifications = JSON.parse(localStorage.getItem("catNotifications") || "[]");
let questions = JSON.parse(localStorage.getItem("catQuestions") || "[]");
let manualMarks = JSON.parse(localStorage.getItem("catManualMarks") || "[]");
let loginAttempts = JSON.parse(localStorage.getItem("catLoginAttempts") || "{}");
let adminCreds = JSON.parse(localStorage.getItem("catAdminCreds") || '{"username":"Admin","password":"Admin123"}');
let adminAttempts = 3;
let currentUser = JSON.parse(localStorage.getItem("catCurrentUser") || "null");
let currentQuizQuestions = [], currentQuizIdx = -1, currentQNum = 1;
let editingQuizIdx = -1, editingTaskIdx = -1, editingContentIdx = -1;
let pendingDelete = "";
let pendingTaskFileData = "", pendingTaskFileName = "";
let pendingContentFileData = "", pendingContentFileName = "";
let pendingPATFileData = "", pendingPATFileName = "";
const PASS = 40;

function show(id) {
  document.querySelectorAll(".wrap>div").forEach(d => d.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
  window.scrollTo(0, 0);
  if (id === "assessments") renderSavedQuizzesInAssessments();
  if (id === "teacherTasks") renderTeacherTasks();
  if (id === "teacherQuizzes") renderTeacherQuizzes();
}
function showMsg(text) {
  let m = document.getElementById("deleteMsg");
  if (!m) return;
  m.innerText = text; m.classList.remove("hidden");
  setTimeout(() => m.classList.add("hidden"), 4000);
}
function backToDash() {
  if (!currentUser) return show('home');
  if (currentUser.role === "learner") show('learnerDash');
  else if (currentUser.role === "admin") show('adminDash');
  else show('teacher');
}
function toSentenceCase(s) { return s.toLowerCase().replace(/(^|\s)\S/g, t => t.toUpperCase()); }
function displayName(u) {
  if (!u) return "";
  if (u.role === "teacher") return "Mr " + u.surname + " " + u.name;
  if (u.role === "admin") return "Admin";
  return (u.name + " " + u.surname);
}
function formatCell(el) {
  let v = el.value.replace(/\D/g, "");
  if (v.startsWith("27")) v = "0" + v.slice(2);
  if (v.startsWith("0") && v.length >= 3) { el.value = "+27 (" + v.slice(1, 3) + ") " + v.slice(3, 5) + " " + v.slice(5); }
}
function autoEmail(el) { if (el.value.endsWith("@")) el.value = el.value + "gmail.com"; }
function togglePass(inputId, checkbox) { let input = document.getElementById(inputId); input.type = checkbox.checked ? "text" : "password"; }
function resetAdminPassword() { showMsg("⛔ Reset is now inside Admin Settings only."); }
function changeAdminPassword() {
  let oldP = document.getElementById("oldAdminPass").value;
  let newU = document.getElementById("newAdminUser").value.trim();
  let newP = document.getElementById("newAdminPass").value;
  if (oldP !== adminCreds.password) { showMsg("⛔ Current password is wrong."); return; }
  if (!newU || !newP || newP.length < 8) { showMsg("Username + New Password (min 8 chars) required."); return; }
  adminCreds = { username: newU, password: newP };
  localStorage.setItem("catAdminCreds", JSON.stringify(adminCreds));
  document.getElementById("oldAdminPass").value = ""; document.getElementById("newAdminUser").value = ""; document.getElementById("newAdminPass").value = "";
  showMsg("✅ Admin login changed! New Username: " + newU);
}
function resetAdminPasswordInside() {
  adminCreds = { username: "Admin", password: "Admin123" };
  localStorage.setItem("catAdminCreds", JSON.stringify(adminCreds));
  showMsg("✅ Admin Reset to Default: Admin / Admin123");
}
function updateHeader() {
  let t = document.getElementById("headerTitle"), s = document.getElementById("headerSubtitle");
  if (!currentUser) { t.innerText = "💻 CAT Portal"; s.innerText = "Computer Applications Technology"; }
  else if (currentUser.role === "teacher") { t.innerText = "💻 CAT Portal - CAT Teacher"; s.innerText = displayName(currentUser) + " • " + (currentUser.teachingGrades ? "CAT - " + currentUser.teachingGrades.join(", ") : currentUser.grade); }
  else if (currentUser.role === "learner") { t.innerText = "💻 CAT Portal - Learner"; s.innerText = displayName(currentUser) + " • " + currentUser.grade; }
  else { t.innerText = "💻 CAT Portal - Admin"; s.innerText = "Admin • Manage Users & Approvals"; }
}
function onRegRole() {
  let isT = document.getElementById("regRole").value === "teacher";
  document.getElementById("regTeacherNote").classList.toggle("hidden", !isT);
  document.getElementById("teacherGradesBox").classList.toggle("hidden", !isT);
  document.getElementById("regGrade").style.display = isT ? "none" : "block";
  document.getElementById("parentBox").classList.toggle("hidden", isT);
}
function isAvailable(item) {
  if (!item.availableDate) return true;
  let avail = new Date(item.availableDate + "T" + (item.availableTime || "08:00"));
  return new Date() >= avail;
}
function getFolderForType(type) {
  if (type === "Notes") return "Notes/";
  if (type === "Study Guide") return "Notes/";
  if (type === "Exam Guideline") return "Notes/";
  if (type === "PAT") return "PAT/";
  return "Notes/";
}
function cleanPath(p) {
  if (!p) return "";
  p = p.trim();
  if (p.startsWith("http")) return p;
  if (p.startsWith("Assignment/") || p.startsWith("Homework/") || p.startsWith("Notes/") || p.startsWith("PAT/")) return p;
  p = p.replaceAll("\\", "/");
  let parts = p.split("/");
  let file = parts[parts.length - 1];
  let folder = parts[parts.length - 2] || "";
  if (["Assignment", "Homework", "Notes", "PAT"].includes(folder)) return folder + "/" + file;
  return file;
}
function addNotification(type, title, grade, message) {
  notifications.push({ type, title, grade, message, date: new Date().toLocaleString(), readBy: [] });
  localStorage.setItem("catNotifications", JSON.stringify(notifications));
  updateNotifBadge();
}
function updateNotifBadge() {
  if (!currentUser || currentUser.role !== "learner") return;
  let unread = notifications.filter(n => (n.grade === "All Grades" || n.grade === currentUser.grade || n.grade === "All") && !n.readBy.includes(currentUser.username)).length;
  let badge = document.getElementById("notifCountL");
  if (!badge) return;
  if (unread > 0) { badge.innerText = unread; badge.classList.remove("hidden"); } else { badge.classList.add("hidden"); }
}
function showNotifications() {
  if (!currentUser || currentUser.role !== "learner") return;
  let my = notifications.filter(n => n.grade === "All Grades" || n.grade === currentUser.grade || n.grade === "All").reverse();
  let h = "";
  if (!my.length) h = "<p>No notifications yet.</p>";
  my.forEach(n => {
    let idx = notifications.indexOf(n);
    let isUnread = !n.readBy.includes(currentUser.username);
    let icon = n.type === "Homework" ? "✏️" : n.type === "Assignment" ? "📝" : n.type === "Quiz" ? "📝" : n.type === "Announcement" ? "📢" : n.type === "Question" ? "❓" : n.type === "Answer" ? "✅" : "📁";
    let goTo = n.type === "Announcement" ? "show('learnerAnnounce');renderAnnounce()" : n.type === "Quiz" ? "show('learnerAssess');renderLearnerAssess()" : n.type === "Content" ? "show('learnerContent');renderLearnerContent()" : (n.type === "Answer" || n.type === "Question") ? "show('learnerQA');renderLearnerQA()" : "show('learnerAssess');renderLearnerAssess()";
    h += '<div class="item" style="' + (isUnread ? 'border:2px solid #dc2626;background:#fef2f2' : '') + '" onclick="markOneRead(' + idx + ');closeNotifications();' + goTo + '"><b>' + icon + ' NEW ' + n.type + ': ' + n.title + '</b><br>' + n.message + '<br><small>' + n.date + ' • ' + n.grade + ' ' + (isUnread ? '• 🔴 NEW' : '• ✅ Seen') + '</small></div>';
  });
  document.getElementById("notifList").innerHTML = h;
  document.getElementById("notifModal").classList.remove("hidden");
}
function showNotificationsTeacher() { showMsg("🔔 Learners are notified when you post a Task / Quiz / Content / Announcement / Answer."); }
function closeNotifications() { document.getElementById("notifModal").classList.add("hidden"); }
function markOneRead(idx) {
  if (!notifications[idx].readBy.includes(currentUser.username)) {
    notifications[idx].readBy.push(currentUser.username);
    localStorage.setItem("catNotifications", JSON.stringify(notifications));
    updateNotifBadge();
  }
}
function markAllRead() {
  notifications.forEach(n => { if (!n.readBy.includes(currentUser.username)) n.readBy.push(currentUser.username); });
  localStorage.setItem("catNotifications", JSON.stringify(notifications));
  updateNotifBadge(); showNotifications();
}
function doDelete(type, idx) {
  let key = type + "-" + idx;
  if (pendingDelete !== key) {
    pendingDelete = key;
    let btn = document.querySelector('[data-del="' + key + '"]');
    if (btn) { btn.innerText = "⚠️ SURE? TAP AGAIN TO DELETE!"; btn.style.background = "#7f1d1d"; }
    showMsg("⚠️ Tap DELETE again to confirm.");
    setTimeout(() => { if (pendingDelete === key) { pendingDelete = ""; renderSavedQuizzesInAssessments(); renderTeacherTasks(); } }, 5000);
    return;
  }
  pendingDelete = "";
  if (type === "content") { let c = contents[idx]; contents.splice(idx, 1); localStorage.setItem("catContents", JSON.stringify(contents)); showMsg("🗑️ Deleted: " + c.title); show('myContent'); renderContentCounts(); }
  if (type === "quiz") { let q = quizzes[idx]; quizzes.splice(idx, 1); localStorage.setItem("catQuizzes", JSON.stringify(quizzes)); notifications = notifications.filter(n => !(n.title === q.title && n.grade === q.grade)); quizResults = quizResults.filter(r => r.quizTitle !== q.title); localStorage.setItem("catNotifications", JSON.stringify(notifications)); localStorage.setItem("catQuizResults", JSON.stringify(quizResults)); showMsg("🗑️ Deleted Quiz: " + q.title); renderSavedQuizzesInAssessments(); renderTeacherQuizzes(); }
  if (type === "task") { let t = tasks[idx]; tasks.splice(idx, 1); localStorage.setItem("catTasks", JSON.stringify(tasks)); notifications = notifications.filter(n => !(n.title === t.title && n.grade === t.grade)); localStorage.setItem("catNotifications", JSON.stringify(notifications)); showMsg("🗑️ Deleted: " + t.title); renderTeacherTasks(); }
  if (type === "user") { users.splice(idx, 1); localStorage.setItem("catUsers", JSON.stringify(users)); showMsg("🗑️ Deleted user."); renderPending(); renderAllLearners(); }
  if (type === "question") { questions.splice(idx, 1); localStorage.setItem("catQuestions", JSON.stringify(questions)); showMsg("🗑️ Deleted Question."); renderTeacherQA(); }
}
function deleteContent(idx) { doDelete("content", idx); }
function deleteQuiz(idx) { doDelete("quiz", idx); }
function deleteQuizFromAssessments(idx) { doDelete("quiz", idx); }
function deleteTask(idx) { doDelete("task", idx); }
function deleteUserByIndex(idx) { doDelete("user", idx); }
function approveUserByIndex(i) { users[i].approved = true; localStorage.setItem("catUsers", JSON.stringify(users)); showMsg("Approved " + displayName(users[i])); renderPending(); }

// ===== REAL UPLOAD =====
function onTaskFileSelected(input) {
  let f = input.files[0]; if (!f) return;
  pendingTaskFileName = f.name;
  let sizeMB = (f.size / 1024 / 1024).toFixed(1);
  if (f.size > 4 * 1024 * 1024) { document.getElementById("taskFileSelected").innerText = "⚠️ File is " + sizeMB + " MB - Too big. Use Drive Link instead."; pendingTaskFileData = ""; return; }
  let reader = new FileReader();
  reader.onload = function (e) { pendingTaskFileData = e.target.result; document.getElementById("taskFileSelected").innerText = "✅ Selected: " + f.name + " (" + sizeMB + " MB) - Ready to Save"; };
  reader.readAsDataURL(f);
}
function onContentFileSelected(input) {
  let f = input.files[0]; if (!f) return;
  pendingContentFileName = f.name;
  let sizeMB = (f.size / 1024 / 1024).toFixed(1);
  if (f.size > 4 * 1024 * 1024) { document.getElementById("contentFileName").innerText = "⚠️ File is " + sizeMB + " MB - Too big. Use Folder Path / Drive Link."; pendingContentFileData = ""; return; }
  let reader = new FileReader();
  reader.onload = function (e) { pendingContentFileData = e.target.result; document.getElementById("contentFileName").innerText = "✅ Selected: " + f.name + " (" + sizeMB + " MB) - Ready to Save"; };
  reader.readAsDataURL(f);
}
function onPATFileSelected(input) {
  let f = input.files[0]; if (!f) return;
  pendingPATFileName = f.name;
  if (f.size > 4 * 1024 * 1024) { showMsg("⚠️ PAT file too big - use Drive Link."); pendingPATFileData = ""; return; }
  let r = new FileReader();
  r.onload = e => { pendingPATFileData = e.target.result; showMsg("✅ PAT File Selected: " + f.name); };
  r.readAsDataURL(f);
}

// ===== EDIT =====
function editQuiz(idx) {
  let q = quizzes[idx];
  let doneCount = quizResults.filter(r => r.quizTitle === q.title).length;
  if (doneCount > 0) showMsg("⚠️ " + doneCount + " learner(s) already did this quiz. Their old marks stay.");
  editingQuizIdx = idx;
  document.getElementById("quizTitle").value = q.title;
  document.getElementById("quizGrade").value = q.grade;
  document.getElementById("quizDue").value = q.due || "";
  document.getElementById("quizAvailableDate").value = q.availableDate || "";
  document.getElementById("quizAvailableTime").value = q.availableTime || "08:00";
  currentQuizQuestions = JSON.parse(JSON.stringify(q.questions));
  clearQuizForm(); renderQuizWizard();
  show('createQuiz');
  document.getElementById("saveQuizBtn").innerText = "💾 Finish & Update Quiz";
  showMsg("✏️ Editing: " + q.title);
}
function editTask(idx) {
  let t = tasks[idx]; editingTaskIdx = idx;
  document.getElementById("taskType").value = t.type;
  document.getElementById("taskTitle").value = t.title;
  document.getElementById("taskGrade").value = t.grade;
  document.getElementById("taskDue").value = t.due || "";
  document.getElementById("taskAvailableDate").value = t.availableDate || "";
  document.getElementById("taskAvailableTime").value = t.availableTime || "08:00";
  if (t.fileData) { document.getElementById("taskMethod").value = "upload"; onTaskMethodChange(); document.getElementById("taskFileSelected").innerText = "📄 Already uploaded: " + (t.fileName || "file") + " - Choose new file to replace."; pendingTaskFileData = t.fileData; pendingTaskFileName = t.fileName; }
  else if (t.method) { document.getElementById("taskMethod").value = t.method; onTaskMethodChange(); }
  document.getElementById("taskTyped").value = t.typed || "";
  let dl = document.getElementById("taskDriveLink"); if (dl) dl.value = t.driveLink || "";
  let fn = document.getElementById("taskFileNameInput"); if (fn) fn.value = t.fileName || t.driveLink || "";
  document.getElementById("taskLink").value = t.link || "";
  show('createTask'); document.getElementById("saveTaskBtn").innerText = "💾 Update Task";
  showMsg("✏️ Editing Task: " + t.title);
}
function editContent(idx) {
  let c = contents[idx]; editingContentIdx = idx;
  document.getElementById("contentType").value = c.type; onContentTypeChange();
  document.getElementById("contentGrade").value = c.grade;
  document.getElementById("contentTitle").value = c.title;
  document.getElementById("contentLink").value = c.link || "";
  if (c.fileData) { pendingContentFileData = c.fileData; pendingContentFileName = c.fileName; document.getElementById("contentFileName").innerText = "📄 Already uploaded: " + c.fileName + " - Choose new file to replace."; }
  show('addContent'); document.getElementById("saveContentBtn").innerText = "💾 Update Content";
  showMsg("✏️ Editing Content: " + c.title);
}

// ===== REGISTER / LOGIN =====
function doRegister() {
  let role = document.getElementById("regRole").value;
  let surname = toSentenceCase(document.getElementById("regSurname").value.trim());
  let nameRaw = document.getElementById("regName").value.trim();
  let cell = document.getElementById("regCell").value.trim();
  let email = document.getElementById("regEmail").value.trim();
  let pass = document.getElementById("regPassword").value.trim();
  if (!cell || cell.length < 10) { showMsg("⛔ cell-phon is COMPULSORY."); return; }
  if (!email || !email.includes("@") || !email.includes(".")) { showMsg("⛔ email is COMPULSORY - e.g. name@gmail.com"); return; }
  if (!surname || !nameRaw || !pass) { showMsg("Fill Surname, Name, Password"); return; }
  let parentSurname = "", parentName = "", parentRelation = "", parentCell = "", parentEmail = "";
  if (role === "learner") {
    parentSurname = toSentenceCase(document.getElementById("regParentSurname").value.trim());
    parentName = toSentenceCase(document.getElementById("regParentName").value.trim());
    parentRelation = document.getElementById("regParentRelation").value;
    parentCell = document.getElementById("regParentCell").value.trim();
    parentEmail = document.getElementById("regParentEmail").value.trim();
    if (!parentSurname || !parentName) { showMsg("⛔ Parent Surname + Name COMPULSORY for Learner."); return; }
    if (!parentCell || parentCell.length < 10) { showMsg("⛔ Parent cell-phon COMPULSORY for Learner."); return; }
  }
  let name = role === "teacher" ? nameRaw.toUpperCase() : toSentenceCase(nameRaw);
  let grade = document.getElementById("regGrade").value, teachingGrades = [];
  if (role === "teacher") {
    if (document.getElementById("teach10").checked) teachingGrades.push("Grade 10");
    if (document.getElementById("teach11").checked) teachingGrades.push("Grade 11");
    if (document.getElementById("teach12").checked) teachingGrades.push("Grade 12");
    if (!teachingGrades.length) { showMsg("Teacher: Tick at least ONE Grade you teach"); return; }
    grade = teachingGrades.join(", ");
  }
  let username = role === "teacher" ? "Mr " + surname + " " + name : (name.toLowerCase() + "." + surname.toLowerCase());
  if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) { showMsg("Username already exists"); return; }
  let imgFile = document.getElementById("regImage").files[0];
  let finish = (img) => {
    users.push({ surname, name, grade, teachingGrades, cell, email, username, password: pass, role, approved: false, locked: false, image: img || "", parentSurname, parentName, parentRelation, parentCell, parentEmail, fullName: name + " " + surname });
    localStorage.setItem("catUsers", JSON.stringify(users));
    document.getElementById("regUsername").value = username;
    showMsg("Registered as " + username + " - Wait for Approval."); show('home');
  };
  if (imgFile) { let r = new FileReader(); r.onload = e => finish(e.target.result); r.readAsDataURL(imgFile); } else finish("");
}
function doLogin() {
  let u = document.getElementById("logUsername").value.trim(), p = document.getElementById("logPassword").value;
  let user = users.find(x => x.username.toLowerCase() === u.toLowerCase());
  if (!user) { showMsg("User not found"); return; }
  if (!user.approved) { showMsg("⏳ Waiting for Approval."); return; }
  if (user.locked) { showMsg("⛔ Account LOCKED - See Mr Mathebula."); return; }
  let key = user.username.toLowerCase();
  if (p === user.password) {
    loginAttempts[key] = 3; localStorage.setItem("catLoginAttempts", JSON.stringify(loginAttempts));
    currentUser = user; localStorage.setItem("catCurrentUser", JSON.stringify(currentUser)); afterLogin();
  } else {
    if (!loginAttempts[key]) loginAttempts[key] = 3;
    loginAttempts[key]--; localStorage.setItem("catLoginAttempts", JSON.stringify(loginAttempts));
    if (loginAttempts[key] <= 0) { user.locked = true; localStorage.setItem("catUsers", JSON.stringify(users)); showMsg("⛔ Account LOCKED - 3 wrong passwords."); }
    else { showMsg("❌ Wrong password. Attempts left: " + loginAttempts[key] + " / 3"); document.getElementById("loginAttemptsHint").innerText = "Attempts left: " + loginAttempts[key] + " / 3"; }
  }
}
function doAdminLogin() {
  let u = document.getElementById("adminUser").value.trim(); let p = document.getElementById("adminPass").value;
  if (u === adminCreds.username && p === adminCreds.password) {
    adminAttempts = 3; document.getElementById("adminAttemptsHint").innerText = "Attempts left: 3 / 3";
    currentUser = { username: adminCreds.username, surname: "Admin", name: "Admin", role: "admin", grade: "All", cell: "+27 (62) 168 5641", email: "admin@gmail.com" };
    localStorage.setItem("catCurrentUser", JSON.stringify(currentUser));
    document.getElementById("adminWelcome").innerText = "Welcome Admin";
    document.getElementById("adminUser").value = ""; document.getElementById("adminPass").value = "";
    updateHeader(); show('adminDash');
  } else {
    adminAttempts--; document.getElementById("adminAttemptsHint").innerText = "Attempts left: " + adminAttempts + " / 3"; document.getElementById("adminPass").value = "";
    if (adminAttempts <= 0) { showMsg("⛔ Admin LOCKED - 3 wrong tries. Wait 30 seconds."); setTimeout(() => { adminAttempts = 3; document.getElementById("adminAttemptsHint").innerText = "Attempts left: 3 / 3"; }, 30000); }
    else { showMsg("❌ Wrong Admin login. Attempts left: " + adminAttempts); }
  }
}
function afterLogin() {
  updateHeader(); showMiniProfile(); updateNotifBadge();
  if (currentUser.role === "learner") { document.getElementById("learnerWelcome").innerText = "Welcome " + displayName(currentUser) + " • " + currentUser.grade; show('learnerDash'); }
  else if (currentUser.role === "admin") { show('adminDash'); }
  else { document.getElementById("teacherWelcome").innerText = "Welcome " + displayName(currentUser); show('teacher'); }
}
function logout() { currentUser = null; localStorage.removeItem("catCurrentUser"); updateHeader(); show('home'); }
function saveAdminSettings() { showMsg("✅ Admin Settings Saved"); show('adminDash'); }
function renderPending() {
  let p = users.filter(u => !u.approved); let h = "";
  if (!p.length) h = "<p>No pending.</p>";
  p.forEach(u => {
    let idx = users.indexOf(u);
    h += '<div class="item"><b>' + displayName(u) + '</b> - ' + u.role + ' - ' + u.grade + '<br>' + (u.cell || "") + ' • ' + u.email + '<br>';
    if (u.role === "learner") h += '👨‍👩‍👧 Parent: ' + (u.parentName || "") + ' ' + (u.parentSurname || "") + ' (' + (u.parentRelation || "") + ') - ' + (u.parentCell || "") + '<br>';
    h += '<button class="green" onclick="approveUserByIndex(' + idx + ')">✅ Approve</button><button type="button" data-del="user-' + idx + '" onclick="doDelete(\'user\',' + idx + ')" class="red">❌ Reject = Delete - Tap Twice</button></div>';
  });
  document.getElementById("pendingList").innerHTML = h;
}

// ===== LEARNER INFO - TEACHER SEES INFO, NEVER PASSWORD =====
function renderAllLearners() {
  let q = (document.getElementById("searchLearner")?.value || "").toLowerCase();
  let list = users.filter(u => u.role === "learner" && (u.surname + u.name + u.grade).toLowerCase().includes(q));
  let h = "";
  list.forEach(u => {
    let idx = users.indexOf(u);
    let res = quizResults.filter(r => r.learnerUsername.toLowerCase() === u.username.toLowerCase());
    let avg = res.length ? Math.round(res.reduce((a, b) => a + b.pct, 0) / res.length) : 0;
    h += '<div class="item"><b>' + displayName(u) + '</b> - ' + u.grade + ' ' + (u.locked ? "⛔ LOCKED" : "") + '<br>📱 cell: ' + (u.cell || "-") + ' • 📧 email: ' + (u.email || "-") + '<br>👨‍👩‍👧 Parent: ' + (u.parentName || "") + ' ' + (u.parentSurname || "") + ' (' + (u.parentRelation || "") + ') - ' + (u.parentCell || "-") + ' • ' + (u.parentEmail || "-") + '<br>Quizzes: ' + res.length + ' • Avg: ' + avg + '% • ' + (avg >= PASS ? "✅ PASS" : "❌ FAIL") + '<br><button onclick="viewLearnerInfo(\'' + u.username + '\')" class="blue">👁️ View Full Info</button><button onclick="unlockAccount(\'' + u.username + '\')" class="green">🔓 Unlock</button>' + (currentUser && currentUser.role === "admin" ? '<button onclick="adminResetLearnerPass(\'' + u.username + '\')" style="background:#f59e0b">🔑 Admin Reset Password</button>' : '') + '<button type="button" data-del="user-' + idx + '" onclick="doDelete(\'user\',' + idx + ')" class="red">🗑️ Delete Profile - Tap Twice</button><div class="hint" style="color:#991b1b">🔒 Password is hidden - Teacher cannot see learner passwords.</div></div>';
  });
  document.getElementById("allLearnersList").innerHTML = h || "<p>No learners.</p>";
}
function viewLearnerInfo(username) {
  let u = users.find(x => x.username === username); if (!u) return;
  let res = quizResults.filter(r => r.learnerUsername.toLowerCase() === username.toLowerCase());
  let avg = res.length ? Math.round(res.reduce((a, b) => a + b.pct, 0) / res.length) : 0;
  let quizHtml = res.length ? res.map(r => r.quizTitle + ': ' + r.mark + '/' + r.total + ' = ' + r.pct + '% - ' + (r.pass ? "✅ PASS" : "❌ FAIL")).join("<br>") : "No quizzes done yet.";
  document.getElementById("modalRole").innerText = "Learner - View Only";
  document.getElementById("modalSurname").innerText = u.surname || "";
  document.getElementById("modalName").innerText = u.name || "";
  document.getElementById("modalGrade").innerText = u.grade || "";
  document.getElementById("modalCell").innerText = u.cell || "-";
  document.getElementById("modalEmail").innerText = u.email || "-";
  document.getElementById("modalParentBox").classList.remove("hidden");
  document.getElementById("modalParentName").innerText = (u.parentName || "") + " " + (u.parentSurname || "");
  document.getElementById("modalParentRelation").innerText = u.parentRelation || "";
  document.getElementById("modalParentCell").innerText = u.parentCell || "-";
  document.getElementById("modalParentEmail").innerText = u.parentEmail || "-";
  let img = document.getElementById("modalImage"), ph = document.getElementById("modalImagePh");
  if (u.image) { img.src = u.image; img.classList.remove("hidden"); ph.classList.add("hidden"); } else { img.classList.add("hidden"); ph.classList.remove("hidden"); }
  document.getElementById("modalStats").innerHTML = '📝 Quizzes: ' + res.length + ' • Avg: ' + avg + '%<br><br>' + quizHtml + '<br><br><b style="color:#991b1b">🔒 Password: •••••••• (Hidden - Teacher cannot see it)</b>';
  document.getElementById("profileEditBtn").style.display = "none";
  document.getElementById("profileModal").classList.remove("hidden");
}
function adminResetLearnerPass(username) {
  let u = users.find(x => x.username === username); if (!u) return;
  u.password = "CAT12345"; u.locked = false;
  localStorage.setItem("catUsers", JSON.stringify(users));
  showMsg("✅ Password for " + displayName(u) + " reset to: CAT12345 - Tell learner to login and change it. Only Admin sees this.");
}
function unlockAccount(un) {
  let u = users.find(x => x.username === un);
  if (u) { u.locked = false; loginAttempts[un.toLowerCase()] = 3; localStorage.setItem("catUsers", JSON.stringify(users)); localStorage.setItem("catLoginAttempts", JSON.stringify(loginAttempts)); showMsg("Unlocked " + un); renderAllLearners(); }
}

// ===== PROFILE =====
function showMiniProfile() {
  if (!currentUser) return;
  let isL = currentUser.role === "learner";
  let img = document.getElementById(isL ? "pImageL" : "pImageT"), ph = document.getElementById(isL ? "pImagePhL" : "pImagePhT"), nm = document.getElementById(isL ? "dashNameL" : "dashNameT");
  if (img && ph) { if (currentUser.image) { img.src = currentUser.image; img.classList.remove("hidden"); ph.classList.add("hidden"); } else { img.classList.add("hidden"); ph.classList.remove("hidden"); } }
  if (nm) nm.innerText = displayName(currentUser);
}
function openProfileModal() {
  if (!currentUser) return;
  document.getElementById("profileEditBtn").style.display = "";
  document.getElementById("modalRole").innerText = currentUser.role === "learner" ? "Learner" : (currentUser.role === "admin" ? "Admin" : "Teacher");
  document.getElementById("modalSurname").innerText = currentUser.surname || "";
  document.getElementById("modalName").innerText = currentUser.name || "";
  document.getElementById("modalGrade").innerText = currentUser.role === "learner" ? currentUser.grade : "CAT - " + (currentUser.teachingGrades ? currentUser.teachingGrades.join(", ") : currentUser.grade);
  document.getElementById("modalCell").innerText = currentUser.cell || "";
  document.getElementById("modalEmail").innerText = currentUser.email || "";
  let isLearner = currentUser.role === "learner";
  document.getElementById("modalParentBox").classList.toggle("hidden", !isLearner);
  if (isLearner) {
    document.getElementById("modalParentName").innerText = (currentUser.parentName || "") + " " + (currentUser.parentSurname || "");
    document.getElementById("modalParentRelation").innerText = currentUser.parentRelation || "";
    document.getElementById("modalParentCell").innerText = currentUser.parentCell || "";
    document.getElementById("modalParentEmail").innerText = currentUser.parentEmail || "-";
  }
  let img = document.getElementById("modalImage"), ph = document.getElementById("modalImagePh");
  if (currentUser.image) { img.src = currentUser.image; img.classList.remove("hidden"); ph.classList.add("hidden"); } else { img.classList.add("hidden"); ph.classList.remove("hidden"); }
  if (currentUser.role === "learner") {
    let my = quizResults.filter(r => r.learnerUsername.toLowerCase() === currentUser.username.toLowerCase());
    let avg = my.length ? Math.round(my.reduce((a, b) => a + b.pct, 0) / my.length) : 0;
    document.getElementById("modalStats").innerText = "📝 Quizzes: " + my.length + " • Avg: " + avg + "%";
  } else {
    document.getElementById("modalStats").innerText = "👥 Learners: " + users.filter(u => u.role === "learner").length + " • 📁 Content: " + contents.length + " • 📝 Quizzes: " + quizzes.length;
  }
  document.getElementById("profileModal").classList.remove("hidden");
}
function closeProfileModal() { document.getElementById("profileModal").classList.add("hidden"); document.getElementById("profileEditBtn").style.display = ""; }
function handleProfileImage(inp) {
  let f = inp.files[0]; if (!f) return;
  let r = new FileReader();
  r.onload = e => {
    currentUser.image = e.target.result;
    let idx = users.findIndex(u => u.username === currentUser.username);
    if (idx >= 0) users[idx] = currentUser;
    localStorage.setItem("catUsers", JSON.stringify(users)); localStorage.setItem("catCurrentUser", JSON.stringify(currentUser));
    let ep = document.getElementById("editImgPreview"); ep.src = e.target.result; ep.classList.remove("hidden"); document.getElementById("editImgPh").classList.add("hidden"); showMiniProfile();
  };
  r.readAsDataURL(f);
}
function openEditProfileFromBtn() {
  if (!currentUser) return;
  document.getElementById("editSurname").value = currentUser.surname || "";
  document.getElementById("editName").value = currentUser.name || "";
  let isT = currentUser.role === "teacher";
  document.getElementById("editTeacherGrades").classList.toggle("hidden", !isT);
  document.getElementById("editGrade").value = isT ? "CAT - " + (currentUser.teachingGrades ? currentUser.teachingGrades.join(", ") : currentUser.grade) : (currentUser.grade || "");
  if (isT) { let tg = currentUser.teachingGrades || []; document.getElementById("editTeach10").checked = tg.includes("Grade 10"); document.getElementById("editTeach11").checked = tg.includes("Grade 11"); document.getElementById("editTeach12").checked = tg.includes("Grade 12"); }
  document.getElementById("editCell").value = currentUser.cell || "";
  document.getElementById("editEmail").value = currentUser.email || "";
  let isL = currentUser.role === "learner";
  document.getElementById("editParentBox").classList.toggle("hidden", !isL);
  if (isL) {
    document.getElementById("editParentSurname").value = currentUser.parentSurname || "";
    document.getElementById("editParentName").value = currentUser.parentName || "";
    document.getElementById("editParentRelation").value = currentUser.parentRelation || "Mother";
    document.getElementById("editParentCell").value = currentUser.parentCell || "";
    document.getElementById("editParentEmail").value = currentUser.parentEmail || "";
  }
  if (currentUser.image) { document.getElementById("editImgPreview").src = currentUser.image; document.getElementById("editImgPreview").classList.remove("hidden"); document.getElementById("editImgPh").classList.add("hidden"); }
  show('editProfile');
}
function saveProfile() {
  let sn = toSentenceCase(document.getElementById("editSurname").value.trim());
  let nm = document.getElementById("editName").value.trim();
  let cell = document.getElementById("editCell").value.trim();
  let em = document.getElementById("editEmail").value.trim();
  let np = document.getElementById("editPassword").value.trim();
  if (!sn || !nm) { showMsg("Fill Surname and Name"); return; }
  if (!cell || cell.length < 10) { showMsg("⛔ cell-phon is COMPULSORY."); return; }
  if (!em || !em.includes("@")) { showMsg("⛔ email is COMPULSORY."); return; }
  currentUser.surname = sn;
  currentUser.name = currentUser.role === "teacher" ? nm.toUpperCase() : toSentenceCase(nm);
  currentUser.cell = cell; currentUser.email = em;
  if (currentUser.role === "teacher") {
    let tg = [];
    if (document.getElementById("editTeach10").checked) tg.push("Grade 10");
    if (document.getElementById("editTeach11").checked) tg.push("Grade 11");
    if (document.getElementById("editTeach12").checked) tg.push("Grade 12");
    if (!tg.length) { showMsg("Tick at least ONE Grade you teach"); return; }
    currentUser.teachingGrades = tg; currentUser.grade = tg.join(", ");
  }
  if (currentUser.role === "learner") {
    let ps = toSentenceCase(document.getElementById("editParentSurname").value.trim());
    let pn = toSentenceCase(document.getElementById("editParentName").value.trim());
    let pc = document.getElementById("editParentCell").value.trim();
    if (!ps || !pn) { showMsg("⛔ Parent Surname + Name compulsory."); return; }
    if (!pc || pc.length < 10) { showMsg("⛔ Parent cell-phon compulsory."); return; }
    currentUser.parentSurname = ps; currentUser.parentName = pn;
    currentUser.parentRelation = document.getElementById("editParentRelation").value;
    currentUser.parentCell = pc; currentUser.parentEmail = document.getElementById("editParentEmail").value.trim();
  }
  if (np) currentUser.password = np;
  let idx = users.findIndex(u => u.username === currentUser.username);
  if (idx >= 0) users[idx] = currentUser;
  localStorage.setItem("catUsers", JSON.stringify(users)); localStorage.setItem("catCurrentUser", JSON.stringify(currentUser));
  showMsg("✅ Profile Saved"); showMiniProfile(); updateHeader(); backToDash();
}

// ===== CONTENT =====
function onContentTypeChange() {
  let t = document.getElementById("contentType").value, g = document.getElementById("contentGrade"), w = document.getElementById("grade12Warning");
  if (t === "Exam Guideline") { g.value = "Grade 12"; g.disabled = true; w.classList.remove("hidden"); w.innerText = "⚠️ Exam Guideline is for Grade 12 ONLY."; }
  else if (t === "PAT") { g.disabled = false; w.classList.remove("hidden"); w.style.color = "#5b21b6"; w.innerText = "💻 PAT is for ALL Grades."; }
  else { g.disabled = false; w.classList.add("hidden"); }
}
function saveContent() {
  let type = document.getElementById("contentType").value, grade = document.getElementById("contentGrade").value;
  if (type === "Exam Guideline") grade = "Grade 12";
  let title = document.getElementById("contentTitle").value.trim();
  let link = document.getElementById("contentLink").value.trim();
  if (!title) { showMsg("Title required"); return; }
  let newContent = null;
  if (pendingContentFileData) { newContent = { type, grade, title, link: "", fileName: pendingContentFileName, fileData: pendingContentFileData }; }
  else if (link) {
    if (!link.includes("/") && !link.startsWith("http")) { link = getFolderForType(type) + link; }
    newContent = { type, grade, title, link: cleanPath(link), fileName: "", fileData: "" };
  } else { showMsg("Choose a file to Upload OR type Folder Path / Drive Link"); return; }
  if (editingContentIdx >= 0) { contents[editingContentIdx] = newContent; editingContentIdx = -1; showMsg("✅ Content Updated: " + title); document.getElementById("saveContentBtn").innerText = "💾 Save Content"; }
  else { contents.push(newContent); showMsg("Saved " + type + " - " + (newContent.fileName || newContent.link)); }
  localStorage.setItem("catContents", JSON.stringify(contents));
  addNotification("Content", title, grade, "New " + type + ": " + title + " - " + grade);
  pendingContentFileData = ""; pendingContentFileName = "";
  document.getElementById("contentFile").value = ""; document.getElementById("contentFileName").innerText = "";
  show('myContent'); renderContentCounts();
}
function renderContentCounts() {
  document.getElementById("countNotes").innerText = contents.filter(c => c.type === "Notes").length + " item(s)";
  document.getElementById("countStudyGuide").innerText = contents.filter(c => c.type === "Study Guide").length + " item(s)";
  document.getElementById("countExamGuideline").innerText = contents.filter(c => c.type === "Exam Guideline").length + " item(s)";
  document.getElementById("countPAT").innerText = contents.filter(c => c.type === "PAT").length + " item(s)";
}
function showContentType(type) {
  if (type === "Exam Guideline" && currentUser && currentUser.role === "learner" && currentUser.grade !== "Grade 12") { showMsg("⛔ Exam Guideline is for Grade 12 ONLY."); return; }
  document.getElementById("contentTypeTitle").innerText = type;
  let list = contents.filter(c => c.type === type); let h = "";
  if (!list.length) h = "<p>No content yet.</p>";
  list.forEach(c => {
    let idx = contents.indexOf(c);
    h += '<div class="item"><b>' + c.title + '</b> - ' + c.grade + '<br>' + (c.fileName ? "📄 Document: " + c.fileName + "<br>" : "") + (c.link ? "🔗 " + c.link + "<br>" : "") + '<button class="blue" onclick="viewContent(' + idx + ')">👁️ View</button> <button class="green" onclick="downloadContent(' + idx + ')">⬇️ Download</button> <button onclick="editContent(' + idx + ')" style="background:#f59e0b">✏️ Edit</button> <button type="button" data-del="content-' + idx + '" onclick="doDelete(\'content\',' + idx + ')" class="red">🗑️ Delete - Tap Twice</button></div>';
  });
  document.getElementById("contentListItems").innerHTML = h; show('contentList');
}
function renderLearnerContent() {
  let list = contents.filter(c => c.grade === currentUser.grade);
  if (currentUser.grade !== "Grade 12") list = list.filter(c => c.type !== "Exam Guideline");
  let h = "";
  if (!list.length) h = "<p>No content for " + currentUser.grade + " yet.</p>";
  list.forEach(c => {
    let idx = contents.indexOf(c);
    h += '<div class="item"><b>' + c.type + ':</b> ' + c.title + '<br>' + (c.fileName ? "📄 " + c.fileName + "<br>" : "") + (c.link || "") + '<br><button class="blue" onclick="viewContent(' + idx + ')">👁️ View</button> <button class="green" onclick="downloadContent(' + idx + ')">⬇️ Download</button></div>';
  });
  document.getElementById("learnerContentItems").innerHTML = h;
}
function viewContent(idx) {
  let c = contents[idx];
  if (c.fileData) { let a = document.createElement("a"); a.href = c.fileData; a.download = c.fileName || c.title; document.body.appendChild(a); a.click(); document.body.removeChild(a); return; }
  if (c.link && c.link.startsWith("http")) { window.open(c.link, "_blank"); return; }
  if (c.link) { window.open(cleanPath(c.link), "_blank"); showMsg("Opening: " + cleanPath(c.link)); return; }
  showMsg("📄 " + c.title + " - " + (c.fileName || c.link || "No file"));
}
function downloadContent(idx) {
  let c = contents[idx];
  if (c.fileData) { let a = document.createElement("a"); a.href = c.fileData; a.download = c.fileName || c.title; document.body.appendChild(a); a.click(); document.body.removeChild(a); showMsg("⬇️ Downloading: " + (c.fileName || c.title)); return; }
  if (c.link && c.link.startsWith("http")) { window.open(c.link, "_blank"); return; }
  if (c.link) { let fixed = cleanPath(c.link); let a = document.createElement("a"); a.href = fixed; a.download = fixed.split("/").pop(); a.target = "_blank"; document.body.appendChild(a); a.click(); document.body.removeChild(a); showMsg("⬇️ Downloading: " + fixed); return; }
  showMsg("No document to download.");
}

// ===== ANNOUNCEMENTS + Q&A =====
function postAnnounce() {
  let t = document.getElementById("annTitle").value.trim(), m = document.getElementById("annMsg").value.trim(), g = document.getElementById("annGrade").value;
  if (!t || !m) { showMsg("Fill title and message"); return; }
  announces.push({ title: t, msg: m, grade: g, date: new Date().toLocaleString() });
  localStorage.setItem("catAnnounces", JSON.stringify(announces));
  addNotification("Announcement", t, g, m);
  showMsg("Posted - Learners Notified 🔔"); show('teacher');
}
function renderAnnounce() {
  let list = announces.filter(a => a.grade === "All Grades" || a.grade === currentUser.grade);
  let h = "";
  list.forEach(a => { h += '<div class="item"><b>' + a.title + '</b> - ' + a.grade + '<br>' + a.msg + '<br><small>' + a.date + '</small></div>'; });
  document.getElementById("announceList").innerHTML = h || "<p>No announcements.</p>";
}
function sendQuestion() {
  let topic = document.getElementById("qTopic").value;
  let text = document.getElementById("qText").value.trim();
  if (!text) { showMsg("Type your question first."); return; }
  questions.push({ learner: displayName(currentUser), learnerUsername: currentUser.username, grade: currentUser.grade, topic, question: text, answer: "", answeredBy: "", date: new Date().toLocaleString(), likes: 0 });
  localStorage.setItem("catQuestions", JSON.stringify(questions));
  addNotification("Question", "New Question: " + topic, currentUser.grade, currentUser.name + " asked: " + text.substring(0, 60) + "...");
  document.getElementById("qText").value = "";
  showMsg("✅ Question Sent! Mr Mathebula will answer soon."); show('learnerQA'); renderLearnerQA();
}
function renderLearnerQA() {
  document.getElementById("qaGradeLabel").innerText = currentUser.grade;
  let myQ = questions.filter(q => q.grade === currentUser.grade).reverse(); let h = "";
  if (!myQ.length) h = "<p>No questions yet for " + currentUser.grade + ". Be the first to ask! ❓</p>";
  myQ.forEach(q => {
    let idx = questions.indexOf(q);
    let isMine = q.learnerUsername === currentUser.username;
    h += '<div class="item" style="' + (isMine ? 'border:2px solid #f59e0b;background:#fffbeb' : '') + '"><b>❓ ' + q.topic + '</b> - ' + q.learner + ' ' + (isMine ? '(You)' : '') + '<br><b>Q:</b> ' + q.question + '<br><small>' + q.date + ' • ' + q.grade + '</small><br>';
    if (q.answer) h += '<div style="background:#dcfce7;padding:10px;border-radius:8px;margin-top:8px"><b>✅ Mr Mathebula answered:</b><br>' + q.answer + '</div>';
    else h += '<div style="background:#fef9c3;padding:8px;border-radius:8px;margin-top:8px">⏳ Waiting for answer...</div>';
    h += '<button onclick="likeQuestion(' + idx + ')" style="background:#fff;padding:6px;font-size:12px;color:#0f172a;border:1px solid #cbd5e1">👍 I have same question (' + (q.likes || 0) + ')</button></div>';
  });
  document.getElementById("learnerQAList").innerHTML = h;
}
function likeQuestion(idx) { questions[idx].likes = (questions[idx].likes || 0) + 1; localStorage.setItem("catQuestions", JSON.stringify(questions)); renderLearnerQA(); }
function renderTeacherQA() {
  let filter = document.getElementById("qaFilterGrade").value;
  let list = questions.filter(q => filter === "All Grades" || q.grade === filter).reverse(); let h = "";
  if (!list.length) h = "<p>No questions yet.</p>";
  list.forEach(q => {
    let idx = questions.indexOf(q);
    h += '<div class="item" style="' + (q.answer ? 'border:1px solid #16a34a' : 'border:2px solid #dc2626') + '"><b>❓ ' + q.topic + '</b> - ' + q.learner + ' - ' + q.grade + ' ' + (q.likes ? '• 👍 ' + q.likes + ' learners have same question' : '') + '<br><b>Q:</b> ' + q.question + '<br><small>' + q.date + '</small><br>';
    if (q.answer) h += '<div style="background:#dcfce7;padding:10px;border-radius:8px;margin-top:8px"><b>✅ Your Answer:</b><br>' + q.answer + '</div><textarea id="ans_' + idx + '" rows="2">' + q.answer + '</textarea><button onclick="answerQuestion(' + idx + ')" class="green">✏️ Edit Answer</button>';
    else h += '<textarea id="ans_' + idx + '" rows="3" placeholder="Type your answer here..."></textarea><button onclick="answerQuestion(' + idx + ')" class="green">✅ Send Answer</button>';
    h += '<button type="button" data-del="question-' + idx + '" onclick="doDelete(\'question\',' + idx + ')" class="red">🗑️ Delete Question - Tap Twice</button></div>';
  });
  document.getElementById("teacherQAList").innerHTML = h;
}
function answerQuestion(idx) {
  let ans = document.getElementById("ans_" + idx).value.trim();
  if (!ans) { showMsg("Type your answer first."); return; }
  questions[idx].answer = ans; questions[idx].answeredBy = "Mr Mathebula";
  localStorage.setItem("catQuestions", JSON.stringify(questions));
  addNotification("Answer", "Answered: " + questions[idx].topic, questions[idx].grade, "Mr Mathebula answered: " + ans.substring(0, 60) + "...");
  showMsg("✅ Answer Sent! Learner notified 🔔"); renderTeacherQA();
}
// ===== CAT PORTAL - app.js PART 2 =====
// Quiz Wizard + Tasks + Marksheet + PAT + Start

function onQuizTypeChange() {
  let t = document.getElementById("quizQType").value;
  document.getElementById("mcqOptions").classList.toggle("hidden", t !== "MCQ");
  document.getElementById("tfOptions").classList.toggle("hidden", t !== "TrueFalse");
  document.getElementById("matchOptions").classList.toggle("hidden", t !== "Match");
  document.getElementById("oneWordOptions").classList.toggle("hidden", t !== "OneWord");
}
function onTaskMethodChange() {
  let m = document.getElementById("taskMethod").value;
  document.getElementById("typeHomeworkBox").classList.toggle("hidden", m !== "type");
  document.getElementById("uploadHomeworkBox").classList.toggle("hidden", m !== "upload");
  document.getElementById("linkHomeworkBox").classList.toggle("hidden", m !== "link");
}

// ===== QUIZ WIZARD - Next = Save + New Section =====
function addQuizQuestion() {
  let type = document.getElementById("quizQType").value;
  let qText = document.getElementById("quizQuestion").value.trim();
  if (!qText) { showMsg("Type question first."); return false; }
  let q = { type, question: qText };
  if (type === "MCQ") {
    let a = document.getElementById("optA").value.trim(), b = document.getElementById("optB").value.trim(), c = document.getElementById("optC").value.trim(), d = document.getElementById("optD").value.trim();
    if (!a || !b || !c || !d) { showMsg("Fill A,B,C,D"); return false; }
    q.options = [a, b, c, d]; q.correct = document.getElementById("mcqCorrect").value; q.marks = 1;
  }
  else if (type === "TrueFalse") { q.correct = document.getElementById("tfCorrect").value; q.marks = 1; }
  else if (type === "Match") {
    let a1 = document.getElementById("matchA1").value.trim(), b1 = document.getElementById("matchB1").value.trim();
    let a2 = document.getElementById("matchA2").value.trim(), b2 = document.getElementById("matchB2").value.trim();
    let a3 = document.getElementById("matchA3").value.trim(), b3 = document.getElementById("matchB3").value.trim();
    if (!a1 || !b1 || !a2 || !b2 || !a3 || !b3) { showMsg("Fill all matches"); return false; }
    q.pairs = [{ a: a1, b: b1 }, { a: a2, b: b2 }, { a: a3, b: b3 }]; q.marks = 3;
  }
  else if (type === "OneWord") {
    let ans = document.getElementById("oneWordCorrect").value.trim();
    if (!ans || ans.split(" ").length > 1) { showMsg("One Word only!"); return false; }
    q.correct = ans.toLowerCase(); q.marks = 1;
  }
  currentQuizQuestions.push(q); return true;
}
function clearQuizForm() {
  document.getElementById("quizQuestion").value = "";
  ["optA", "optB", "optC", "optD", "matchA1", "matchB1", "matchA2", "matchB2", "matchA3", "matchB3", "oneWordCorrect"].forEach(id => { let el = document.getElementById(id); if (el) el.value = ""; });
  document.getElementById("mcqCorrect").value = "A";
  document.getElementById("tfCorrect").value = "True";
}
function renderQuizWizard() {
  currentQNum = currentQuizQuestions.length + 1;
  document.getElementById("quizWizardTitle").innerText = "📝 Question " + currentQNum;
  document.getElementById("quizWizardProgress").innerText = currentQuizQuestions.length + " question(s) saved - Now on Q" + currentQNum;
  let dots = ""; for (let i = 0; i < currentQuizQuestions.length; i++) dots += "● ";
  dots += "○";
  document.getElementById("quizWizardDots").innerText = dots;
  document.getElementById("quizQPreview").innerText = currentQuizQuestions.length + " question(s) added";
  let h = "";
  if (currentQuizQuestions.length) {
    h = "<h3>Saved Questions in This Quiz:</h3>";
    currentQuizQuestions.forEach((qq, i) => {
      h += '<div class="item" style="border:1px solid #4f46e5">Q' + (i + 1) + ' [' + qq.type + ']: ' + qq.question + '<br><button type="button" onclick="deleteWizardQuestion(' + i + ')" class="red" style="padding:6px">🗑️ Delete Q' + (i + 1) + '</button> <button type="button" onclick="editWizardQuestion(' + i + ')" style="background:#f59e0b;padding:6px">✏️ Edit Q' + (i + 1) + '</button></div>';
    });
  }
  document.getElementById("quizAddedList").innerHTML = h;
}
function nextQuestion() {
  if (!addQuizQuestion()) return;
  clearQuizForm(); renderQuizWizard();
  showMsg("✅ Q" + (currentQuizQuestions.length) + " Saved! Now on Q" + (currentQuizQuestions.length + 1) + " - New Section");
  document.getElementById("quizQuestion").focus();
}
function prevQuestion() {
  if (currentQuizQuestions.length === 0) { showMsg("You are on Q1 - No previous question."); return; }
  let last = currentQuizQuestions.pop();
  document.getElementById("quizQuestion").value = last.question;
  document.getElementById("quizQType").value = last.type; onQuizTypeChange();
  if (last.type === "MCQ") {
    document.getElementById("optA").value = last.options[0]; document.getElementById("optB").value = last.options[1];
    document.getElementById("optC").value = last.options[2]; document.getElementById("optD").value = last.options[3];
    document.getElementById("mcqCorrect").value = last.correct;
  }
  if (last.type === "TrueFalse") document.getElementById("tfCorrect").value = last.correct;
  if (last.type === "Match") {
    document.getElementById("matchA1").value = last.pairs[0].a; document.getElementById("matchB1").value = last.pairs[0].b;
    document.getElementById("matchA2").value = last.pairs[1].a; document.getElementById("matchB2").value = last.pairs[1].b;
    document.getElementById("matchA3").value = last.pairs[2].a; document.getElementById("matchB3").value = last.pairs[2].b;
  }
  if (last.type === "OneWord") document.getElementById("oneWordCorrect").value = last.correct;
  renderQuizWizard(); showMsg("⬅ Back to Q" + (currentQuizQuestions.length + 1) + " - Edit it, then tap Next");
}
function deleteWizardQuestion(idx) { currentQuizQuestions.splice(idx, 1); renderQuizWizard(); showMsg("🗑️ Deleted Q" + (idx + 1)); }
function editWizardQuestion(idx) {
  let q = currentQuizQuestions[idx]; currentQuizQuestions.splice(idx, 1);
  document.getElementById("quizQuestion").value = q.question;
  document.getElementById("quizQType").value = q.type; onQuizTypeChange();
  if (q.type === "MCQ") {
    document.getElementById("optA").value = q.options[0]; document.getElementById("optB").value = q.options[1];
    document.getElementById("optC").value = q.options[2]; document.getElementById("optD").value = q.options[3];
    document.getElementById("mcqCorrect").value = q.correct;
  }
  if (q.type === "TrueFalse") document.getElementById("tfCorrect").value = q.correct;
  if (q.type === "Match") {
    document.getElementById("matchA1").value = q.pairs[0].a; document.getElementById("matchB1").value = q.pairs[0].b;
    document.getElementById("matchA2").value = q.pairs[1].a; document.getElementById("matchB2").value = q.pairs[1].b;
    document.getElementById("matchA3").value = q.pairs[2].a; document.getElementById("matchB3").value = q.pairs[2].b;
  }
  if (q.type === "OneWord") document.getElementById("oneWordCorrect").value = q.correct;
  renderQuizWizard(); showMsg("✏️ Editing Q" + (idx + 1) + " - Fix it, then tap Next");
  document.getElementById("quizQuestion").focus();
}
function saveQuiz() {
  let title = document.getElementById("quizTitle").value.trim();
  let grade = document.getElementById("quizGrade").value, due = document.getElementById("quizDue").value;
  let availableDate = document.getElementById("quizAvailableDate").value;
  let availableTime = document.getElementById("quizAvailableTime").value || "08:00";
  let pendingQ = document.getElementById("quizQuestion").value.trim();
  if (pendingQ) { if (!addQuizQuestion()) return; }
  if (!title || !currentQuizQuestions.length) { showMsg("Title + at least 1 question"); return; }
  if (editingQuizIdx >= 0) {
    quizzes[editingQuizIdx] = { title, grade, due, questions: currentQuizQuestions, availableDate, availableTime };
    showMsg("✅ Quiz Updated: " + title); editingQuizIdx = -1;
    document.getElementById("saveQuizBtn").innerText = "💾 Finish & Save Quiz";
  } else {
    quizzes.push({ title, grade, due, questions: currentQuizQuestions, availableDate, availableTime });
    if (!availableDate || new Date(availableDate + "T" + availableTime) <= new Date()) {
      addNotification("Quiz", title, grade, "New Quiz: " + title + " - ONE Attempt - Due: " + (due || ""));
      showMsg("Quiz Saved - Learners Notified 🔔");
    } else { showMsg("⏰ Quiz SCHEDULED for " + availableDate + " at " + availableTime); }
  }
  localStorage.setItem("catQuizzes", JSON.stringify(quizzes));
  currentQuizQuestions = []; clearQuizForm(); renderQuizWizard();
  show('assessments');
}

// ===== TASKS =====
function saveTask() {
  let type = document.getElementById("taskType").value;
  let title = document.getElementById("taskTitle").value.trim();
  let grade = document.getElementById("taskGrade").value, due = document.getElementById("taskDue").value;
  let availableDate = document.getElementById("taskAvailableDate").value;
  let availableTime = document.getElementById("taskAvailableTime").value || "08:00";
  let method = document.getElementById("taskMethod").value;
  let typed = document.getElementById("taskTyped") ? document.getElementById("taskTyped").value.trim() : "";
  let link = document.getElementById("taskLink").value.trim();
  let drive = document.getElementById("taskDriveLink") ? document.getElementById("taskDriveLink").value.trim() : "";
  let folderPath = document.getElementById("taskFileNameInput") ? document.getElementById("taskFileNameInput").value.trim() : "";
  let fileName = "", fileData = "", driveLink = drive;
  if (method === "upload") {
    if (pendingTaskFileData) { fileName = pendingTaskFileName; fileData = pendingTaskFileData; driveLink = ""; }
    else if (folderPath) { fileName = cleanPath(folderPath); driveLink = cleanPath(folderPath); }
    else if (editingTaskIdx >= 0 && tasks[editingTaskIdx].fileData) { fileName = tasks[editingTaskIdx].fileName; fileData = tasks[editingTaskIdx].fileData; }
    else { showMsg("📄 Choose a file to Upload OR type Folder Path"); return; }
  }
  if (method === "type" && !typed) { showMsg("Type the Homework first"); return; }
  if (method === "link" && !drive) { showMsg("Paste Drive link / Folder Path"); return; }
  if (!title) { showMsg("Title required"); return; }
  let newTask = { type, title, grade, due, method, typed, link, driveLink, fileName, fileData, availableDate, availableTime, createdAt: new Date().toLocaleString() };
  if (editingTaskIdx >= 0) {
    newTask.createdAt = tasks[editingTaskIdx].createdAt;
    tasks[editingTaskIdx] = newTask; editingTaskIdx = -1;
    document.getElementById("saveTaskBtn").innerText = "💾 Save"; showMsg("✅ Task Updated: " + title);
  } else {
    tasks.push(newTask);
    if (!availableDate || new Date(availableDate + "T" + availableTime) <= new Date()) {
      addNotification(type, title, grade, "New " + type + ": " + title + " - Due: " + (due || "No date") + " - " + (link || ""));
      showMsg("Saved " + type + " - Learners Notified 🔔");
    } else { showMsg("⏰ Task SCHEDULED for " + availableDate + " at " + availableTime); }
  }
  localStorage.setItem("catTasks", JSON.stringify(tasks));
  pendingTaskFileData = ""; pendingTaskFileName = "";
  document.getElementById("taskFile").value = ""; document.getElementById("taskFileSelected").innerText = "";
  show('assessments');
}
function renderSavedQuizzesInAssessments() {
  let list = document.getElementById("savedQuizzesInAssessments");
  let count = document.getElementById("savedQuizCount");
  if (!list) return;
  if (count) count.innerText = quizzes.length;
  let h = "";
  if (!quizzes.length) { h = "<p>No quizzes saved yet.<br>Tap <b>Create Quiz</b> above to make one.</p>"; }
  quizzes.forEach((q, idx) => {
    let status = !q.availableDate ? "🟢 Available NOW" : (isAvailable(q) ? "🟢 Available NOW" : "⏰ Scheduled for " + q.availableDate + " at " + q.availableTime);
    let doneCount = quizResults.filter(r => r.quizTitle === q.title).length;
    h += '<div class="item" style="border:1px solid #f59e0b;background:white"><b>📝 ' + q.title + '</b> - ' + q.grade + '<br>Questions: ' + q.questions.length + ' • ' + status + '<br>Due: ' + (q.due || "No date") + ' • Done by: ' + doneCount + ' learner(s)<br><button onclick="viewSavedQuiz(' + idx + ')" class="blue" style="margin-top:8px">👁️ View Questions</button><button onclick="editQuiz(' + idx + ')" style="background:#f59e0b">✏️ Edit Quiz</button><button type="button" data-del="quiz-' + idx + '" onclick="doDelete(\'quiz\',' + idx + ')" class="red">🗑️ Delete Quiz - Tap Twice</button></div>';
  });
  list.innerHTML = h;
}
function viewSavedQuiz(idx) {
  let q = quizzes[idx]; let msg = "📝 " + q.title + " - " + q.grade + " - ";
  q.questions.forEach((qq, i) => { msg += "Q" + (i + 1) + ": " + qq.question + " [" + qq.type + "] "; });
  showMsg(msg);
}
function renderTeacherTasks() {
  let h = "";
  if (!tasks.length) h = "<p>No tasks uploaded yet.</p>";
  tasks.forEach((t, idx) => {
    let status = !t.availableDate ? "🟢 Available NOW" : (isAvailable(t) ? "🟢 Available NOW" : "⏰ Scheduled for " + t.availableDate + " at " + t.availableTime);
    let content = "";
    if (t.method === "type" || t.typed) content = '<div style="background:white;padding:8px;border-radius:8px;white-space:pre-wrap;border:1px solid #cbd5e1">' + (t.typed || "") + '</div>';
    else if (t.fileData) content = "📄 Uploaded File: " + t.fileName;
    else if (t.fileName) content = "📄 File: " + t.fileName;
    else if (t.driveLink) content = "🔗 Link: " + t.driveLink;
    h += '<div class="item"><b>' + t.type + ': ' + t.title + '</b> - ' + t.grade + '<br>Due: ' + (t.due || "No date") + ' • ' + status + '<br>' + content + '<br><small>Created: ' + (t.createdAt || "") + '</small><br><button onclick="editTask(' + idx + ')" style="background:#f59e0b">✏️ Edit Task</button><button type="button" data-del="task-' + idx + '" onclick="doDelete(\'task\',' + idx + ')" class="red">🗑️ Delete This Task - Tap Twice</button></div>';
  });
  document.getElementById("teacherTasksList").innerHTML = h;
}
function renderTeacherQuizzes() {
  let h = "";
  if (!quizzes.length) h = "<p>No quizzes yet.</p>";
  quizzes.forEach((q, idx) => {
    let status = !q.availableDate ? "🟢 Available NOW" : (isAvailable(q) ? "🟢 Available NOW" : "⏰ Scheduled for " + q.availableDate + " at " + q.availableTime);
    h += '<div class="item"><b>📝 ' + q.title + '</b> - ' + q.grade + ' - Due: ' + (q.due || "") + '<br>Questions: ' + q.questions.length + ' • ' + status + '<br><button onclick="editQuiz(' + idx + ')" style="background:#f59e0b">✏️ Edit Quiz</button><button type="button" data-del="quiz-' + idx + '" onclick="doDelete(\'quiz\',' + idx + ')" class="red">🗑️ Delete This Quiz - Tap Twice</button></div>';
  });
  document.getElementById("teacherQuizzesList").innerHTML = h;
}

// ===== LEARNER ASSESSMENTS + TAKE QUIZ =====
function renderLearnerAssess() {
  let h = "<h3>Quizzes - ONE Attempt, NO Download, Auto Marked</h3>";
  let myQ = quizzes.filter(q => q.grade === currentUser.grade);
  if (!myQ.length) h += "<p>No quizzes yet.</p>";
  myQ.forEach(q => {
    let idx = quizzes.indexOf(q);
    let done = quizResults.find(r => r.learnerUsername.toLowerCase() === currentUser.username.toLowerCase() && r.quizTitle === q.title);
    if (!isAvailable(q)) {
      h += '<div class="item" style="opacity:0.6;border:2px dashed #64748b"><b>🔒 ' + q.title + '</b> - ' + q.grade + '<br>⏰ Available on: <b>' + q.availableDate + ' at ' + q.availableTime + '</b><br><small>Come back then.</small></div>'; return;
    }
    h += '<div class="item"><b>📝 ' + q.title + '</b> - ' + q.grade + ' - Due: ' + (q.due || "") + '<br>' + (done ? "✅ Done: " + done.pct + "% - " + (done.pass ? "PASS" : "FAIL") : "⏳ Not Done") + '<br>' + (done ? "" : '<button onclick="startQuiz(' + idx + ')" class="orange">▶️ Start Quiz - ONE Attempt</button><div class="hint">⛔ Quiz cannot be downloaded</div>') + '</div>';
  });
  h += "<h3>Homework / Assignment - Download Allowed</h3>";
  let myT = tasks.filter(t => t.grade === currentUser.grade);
  myT.forEach(t => {
    if (!isAvailable(t)) {
      h += '<div class="item" style="opacity:0.6;border:2px dashed #64748b"><b>🔒 ' + t.type + ': ' + t.title + '</b><br>⏰ Available on: <b>' + t.availableDate + ' at ' + t.availableTime + '</b></div>'; return;
    }
    let content = "";
    if (t.method === "type" || t.typed) { content = '<div style="background:white;padding:10px;border-radius:8px;white-space:pre-wrap;border:1px solid #cbd5e1">' + (t.typed || "") + '</div>'; }
    else if (t.fileData) { content = '📄 Uploaded File: ' + t.fileName + '<br><button class="green" onclick="downloadTask(\'' + t.title + '\')">⬇️ Download</button>'; }
    else if (t.fileName) { content = '📄 File: ' + t.fileName + '<br><button class="green" onclick="downloadTask(\'' + t.title + '\')">⬇️ Download / Open</button>'; }
    else if (t.driveLink) { content = '🔗 <button class="green" onclick="window.open(\'' + t.driveLink + '\',\'_blank\')">⬇️ Open Drive Link / Folder File</button>'; }
    h += '<div class="item"><b>' + t.type + ':</b> ' + t.title + ' - Due: ' + (t.due || "") + '<br>' + (t.link || "") + '<br>' + content + '</div>';
  });
  document.getElementById("learnerAssessItems").innerHTML = h;
}
function downloadTask(title) {
  let t = tasks.find(x => x.title === title);
  if (!t) { showMsg("No document"); return; }
  if (t.fileData) { let a = document.createElement("a"); a.href = t.fileData; a.download = t.fileName || t.title; document.body.appendChild(a); a.click(); document.body.removeChild(a); showMsg("⬇️ Downloading: " + (t.fileName || t.title)); return; }
  if (t.driveLink && t.driveLink.startsWith("http")) { window.open(t.driveLink, "_blank"); return; }
  if (t.driveLink) {
    let fixed = cleanPath(t.driveLink);
    let a = document.createElement("a"); a.href = fixed; a.download = fixed.split("/").pop(); a.target = "_blank"; document.body.appendChild(a); a.click(); document.body.removeChild(a); return;
  }
  if (t.fileName) { window.open(cleanPath(t.fileName), "_blank"); return; }
  showMsg(t.link || "No document");
}
function startQuiz(idx) {
  let q = quizzes[idx];
  if (!isAvailable(q)) { showMsg("🔒 Quiz NOT available yet. Available on: " + q.availableDate + " at " + q.availableTime); return; }
  if (quizResults.find(r => r.learnerUsername.toLowerCase() === currentUser.username.toLowerCase() && r.quizTitle === q.title)) { showMsg("You already did this quiz. ONE Attempt Only."); return; }
  currentQuizIdx = idx;
  document.getElementById("takeQuizTitle").innerText = q.title;
  let h = "";
  q.questions.forEach((qq, i) => {
    h += '<div class="item"><b>Q' + (i + 1) + ': ' + qq.question + '</b><br>';
    if (qq.type === "MCQ") {
      qq.options.forEach((opt, j) => { let L = ["A", "B", "C", "D"][j]; h += '<label style="display:block"><input type="radio" name="q' + i + '" value="' + L + '"> ' + L + '. ' + opt + '</label>'; });
    }
    else if (qq.type === "TrueFalse") { h += '<label><input type="radio" name="q' + i + '" value="True"> True</label> <label><input type="radio" name="q' + i + '" value="False"> False</label>'; }
    else if (qq.type === "Match") {
      let sh = [...qq.pairs.map(p => p.b)].sort(() => Math.random() - 0.5);
      h += '<div style="display:flex;gap:10px;margin:8px 0"><div style="flex:1;background:#dbeafe;padding:10px;border-radius:10px"><b>COLUMN A - Description</b><br>' + qq.pairs.map((p, j) => (j + 1) + ". " + p.a + "<br>").join("") + '</div><div style="flex:1;background:#dcfce7;padding:10px;border-radius:10px"><b>COLUMN B - Option</b><br>' + sh.map((b, j) => String.fromCharCode(65 + j) + ". " + b + "<br>").join("") + '</div></div><p style="font-size:13px">Match Description to Option:</p>';
      qq.pairs.forEach((p, j) => { h += p.a + ' → <select id="match_' + i + '_' + j + '"><option value="">Select Option</option>' + sh.map(b => '<option>' + b + '</option>').join("") + '</select><br>'; });
    }
    else if (qq.type === "OneWord") { h += '<input id="oneword_' + i + '" placeholder="Type ONE word">'; }
    h += '</div>';
  });
  document.getElementById("takeQuizQs").innerHTML = h; show('takeQuiz');
}
function submitQuiz() {
  let q = quizzes[currentQuizIdx]; let total = 0, mark = 0;
  q.questions.forEach((qq, i) => {
    if (qq.type === "MCQ" || qq.type === "TrueFalse") {
      total += 1; let el = document.querySelector('input[name="q' + i + '"]:checked');
      if (el && el.value === qq.correct) mark += 1;
    }
    else if (qq.type === "Match") {
      total += qq.pairs.length;
      qq.pairs.forEach((p, j) => { let v = document.getElementById('match_' + i + '_' + j).value; if (v && v.toLowerCase().trim() === p.b.toLowerCase().trim()) mark += 1; });
    }
    else if (qq.type === "OneWord") {
      total += 1; let v = (document.getElementById('oneword_' + i).value || "").toLowerCase().trim();
      if (v === qq.correct) mark += 1;
    }
  });
  let pct = Math.round((mark / total) * 100); let pass = pct >= PASS;
  quizResults.push({ learner: displayName(currentUser), learnerUsername: currentUser.username, grade: currentUser.grade, quizTitle: q.title, mark, total, pct, pass, date: new Date().toLocaleString() });
  localStorage.setItem("catQuizResults", JSON.stringify(quizResults));
  showMsg("Quiz Marked! " + mark + "/" + total + " = " + pct + "% " + (pass ? "✅ PASS" : "❌ FAIL"));
  show('learnerDash'); showMiniProfile();
}

// ===== MARKSHEET =====
function renderMarksheet() {
  let filter = document.getElementById("markGradeFilter").value;
  let learners = users.filter(u => u.role === "learner" && (filter === "All Grades" || u.grade === filter));
  let cols = [];
  quizzes.filter(q => filter === "All Grades" || q.grade === filter).forEach(q => { let total = q.questions.reduce((a, qq) => a + (qq.marks || 1), 0); cols.push({ type: "Quiz", title: q.title, total }); });
  tasks.filter(t => filter === "All Grades" || t.grade === filter).forEach(t => { cols.push({ type: "Task", title: t.title, total: 20 }); });
  let patTitles = [...new Set(patSubmissions.map(p => p.patTitle))];
  patTitles.forEach(pt => { cols.push({ type: "PAT", title: pt, total: 50 }); });
  let head = '<tr><th style="text-align:left">Surname</th><th style="text-align:left">Name</th><th>Grade</th>';
  cols.forEach(c => { head += '<th>' + c.type + '<br>' + c.title + '<br>/' + c.total + '</th>'; });
  head += '<th style="background:#16a34a">TOTAL<br>Obtained</th><th style="background:#16a34a">TOTAL<br>Possible</th><th style="background:#16a34a">AVERAGE</th><th style="background:#16a34a">STATUS</th></tr>';
  document.getElementById("markTableHead").innerHTML = head;
  let h = ""; let wrote = 0, notWrote = 0, pass = 0, fail = 0, allAvgs = [];
  learners.forEach(u => {
    let obtained = 0, possible = 0, hasAny = false; let cells = "";
    cols.forEach(c => {
      let mark = null, total = c.total;
      if (c.type === "Quiz") { let r = quizResults.find(x => x.learnerUsername.toLowerCase() === u.username.toLowerCase() && x.quizTitle === c.title); if (r) { mark = r.mark; total = r.total; } }
      else if (c.type === "Task") { let m = manualMarks.find(x => x.learnerUsername === u.username && x.taskTitle === c.title); if (m) { mark = m.mark; total = m.total; } }
      else if (c.type === "PAT") { let p = patSubmissions.find(x => x.learnerUsername.toLowerCase() === u.username.toLowerCase() && x.patTitle === c.title && x.mark !== null); if (p) { mark = Math.round((p.mark / 100) * 50); total = 50; } }
      if (mark !== null && mark !== "") {
        hasAny = true; obtained += Number(mark); possible += Number(total);
        let pct = Math.round((Number(mark) / Number(total)) * 100); let bg = pct >= 40 ? "#dcfce7" : "#fee2e2";
        if (c.type === "Task") { cells += '<td style="background:' + bg + '"><input type="number" min="0" max="' + total + '" value="' + mark + '" onchange="saveManualMark(\'' + u.username + '\',\'' + c.title + '\',this.value,' + total + ')"></td>'; }
        else cells += '<td style="background:' + bg + '">' + mark + '</td>';
      } else {
        if (c.type === "Task") { cells += '<td><input type="number" min="0" max="' + total + '" placeholder="-" value="" onchange="saveManualMark(\'' + u.username + '\',\'' + c.title + '\',this.value,' + total + ')"></td>'; }
        else cells += '<td style="color:#94a3b8">-</td>';
      }
    });
    let avg = possible > 0 ? Math.round((obtained / possible) * 100) : 0;
    let status = "", statusBg = "";
    if (!hasAny) { status = "⛔ NOT WROTE"; statusBg = "#e2e8f0"; notWrote++; }
    else if (avg >= 40) { status = "✅ PASS"; statusBg = "#dcfce7"; wrote++; pass++; allAvgs.push(avg); }
    else { status = "❌ FAIL"; statusBg = "#fee2e2"; wrote++; fail++; allAvgs.push(avg); }
    h += '<tr><td style="text-align:left;font-weight:bold">' + u.surname + '</td><td style="text-align:left">' + u.name + '</td><td>' + u.grade + '</td>' + cells + '<td><b>' + obtained + '</b></td><td>' + possible + '</td><td style="font-weight:bold">' + (possible > 0 ? avg + "%" : "-") + '</td><td style="background:' + statusBg + ';font-weight:bold;font-size:11px">' + status + '</td></tr>';
  });
  document.getElementById("marksheetList").innerHTML = h || '<tr><td colspan="10">No learners in ' + filter + ' yet.</td></tr>';
  let totalLearners = learners.length;
  let pctPass = wrote > 0 ? Math.round((pass / wrote) * 100) : 0;
  let classAvg = allAvgs.length ? Math.round(allAvgs.reduce((a, b) => a + b, 0) / allAvgs.length) : 0;
  document.getElementById("sumTotal").innerText = totalLearners;
  document.getElementById("sumWrote").innerText = wrote;
  document.getElementById("sumNotWrote").innerText = notWrote;
  document.getElementById("sumPass").innerText = pass;
  document.getElementById("sumFail").innerText = fail;
  document.getElementById("sumPctPass").innerText = pctPass + "%";
  document.getElementById("sumClassAvg").innerText = classAvg + "%";
  document.getElementById("sumHighest").innerText = allAvgs.length ? Math.max(...allAvgs) + "%" : "0%";
  document.getElementById("sumLowest").innerText = allAvgs.length ? Math.min(...allAvgs) + "%" : "0%";
}
function saveManualMark(learnerUsername, taskTitle, value, total) {
  if (value === "" || value === null) { manualMarks = manualMarks.filter(m => !(m.learnerUsername === learnerUsername && m.taskTitle === taskTitle)); }
  else { manualMarks = manualMarks.filter(m => !(m.learnerUsername === learnerUsername && m.taskTitle === taskTitle)); manualMarks.push({ learnerUsername, taskTitle, mark: Number(value), total: Number(total) }); }
  localStorage.setItem("catManualMarks", JSON.stringify(manualMarks)); renderMarksheet();
}
function getMarksheetData() {
  let filter = document.getElementById("markGradeFilter").value; let rows = [];
  let table = document.getElementById("markTable"); let trs = table.querySelectorAll("tr");
  trs.forEach(tr => { let cols = tr.querySelectorAll("th,td"); let line = []; cols.forEach(c => { let inp = c.querySelector("input"); line.push(inp ? inp.value : c.innerText.replaceAll("\n", " ").trim()); }); rows.push(line); });
  return { filter, rows };
}
function exportMarksheetCSV() {
  let { filter, rows } = getMarksheetData(); let csv = "";
  rows.forEach(r => { csv += r.map(c => '"' + c + '"').join(",") + "\n"; });
  let blob = new Blob([csv], { type: "text/csv" }); let a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "CAT-Marksheet-" + filter + ".csv"; a.click();
  showMsg("⬇️ Marksheet downloaded as CSV - Open in Excel");
}
function exportMarksheetExcel() {
  let { filter, rows } = getMarksheetData();
  let html = '<html><head><meta charset="utf-8"></head><body><h2>CAT Marksheet - ' + filter + '</h2><p>Total: ' + document.getElementById("sumTotal").innerText + ' | Wrote: ' + document.getElementById("sumWrote").innerText + ' | Not Wrote: ' + document.getElementById("sumNotWrote").innerText + ' | Passed: ' + document.getElementById("sumPass").innerText + ' | Failed: ' + document.getElementById("sumFail").innerText + ' | % Pass: ' + document.getElementById("sumPctPass").innerText + ' | Class Avg: ' + document.getElementById("sumClassAvg").innerText + '</p><table border="1">';
  rows.forEach(r => { html += "<tr>"; r.forEach(c => { html += '<td>' + c + '</td>'; }); html += "</tr>"; });
  html += "</table></body></html>";
  let blob = new Blob([html], { type: "application/vnd.ms-excel" }); let a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "CAT-Marksheet-" + filter + ".xls"; a.click();
  showMsg("⬇️ Marksheet downloaded as Excel (.xls)");
}
function exportMarksheetTXT() {
  let { filter, rows } = getMarksheetData();
  let txt = "CAT MARKSHEET - " + filter + "\n";
  txt += "Total: " + document.getElementById("sumTotal").innerText + " | Wrote: " + document.getElementById("sumWrote").innerText + " | Not Wrote: " + document.getElementById("sumNotWrote").innerText + " | Passed: " + document.getElementById("sumPass").innerText + " | Failed: " + document.getElementById("sumFail").innerText + " | % Pass: " + document.getElementById("sumPctPass").innerText + "\n\n";
  rows.forEach(r => { txt += r.join(" | ") + "\n"; });
  let blob = new Blob([txt], { type: "text/plain" }); let a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "CAT-Marksheet-" + filter + ".txt"; a.click();
  showMsg("⬇️ Marksheet downloaded as TXT");
}
function exportMarksheetPDF() {
  let { filter, rows } = getMarksheetData();
  let win = window.open("", "_blank");
  let html = '<html><head><title>CAT Marksheet - ' + filter + '</title><style>body{font-family:Arial} table{width:100%;border-collapse:collapse;font-size:12px} th,td{border:1px solid #000;padding:6px;text-align:center} th{background:#4f46e5;color:white} h2{text-align:center} .sum{display:flex;gap:10px;justify-content:center;margin:10px 0} .sum div{border:1px solid #000;padding:8px;border-radius:8px;text-align:center}</style></head><body>';
  html += '<h2>💻 CAT Portal - Marksheet - ' + filter + '</h2><p style="text-align:center">Teacher: Mr Mathebula A • Date: ' + new Date().toLocaleDateString() + '</p>';
  html += '<div class="sum"><div>Total<br><b>' + document.getElementById("sumTotal").innerText + '</b></div><div>Wrote<br><b>' + document.getElementById("sumWrote").innerText + '</b></div><div>Not Wrote<br><b>' + document.getElementById("sumNotWrote").innerText + '</b></div><div>Passed<br><b>' + document.getElementById("sumPass").innerText + '</b></div><div>Failed<br><b>' + document.getElementById("sumFail").innerText + '</b></div><div>% Pass<br><b>' + document.getElementById("sumPctPass").innerText + '</b></div><div>Class Avg<br><b>' + document.getElementById("sumClassAvg").innerText + '</b></div></div>';
  html += '<table><tr>';
  rows[0].forEach(c => { html += '<th>' + c + '</th>'; }); html += '</tr>';
  for (let i = 1; i < rows.length; i++) { html += '<tr>'; rows[i].forEach(c => { html += '<td>' + c + '</td>'; }); html += '</tr>'; }
  html += '</table><p style="text-align:center;font-size:12px;margin-top:20px">_________________________ &nbsp;&nbsp; Teacher Signature &nbsp;&nbsp;&nbsp;&nbsp; _________________________ &nbsp;&nbsp; Date</p></body></html>';
  win.document.write(html); win.document.close();
  setTimeout(() => { win.print(); }, 500);
  showMsg("📄 PDF Window Opened - Choose 'Save as PDF' in Print dialog");
}
function printMarksheet() { exportMarksheetPDF(); }

// ===== ATTENDANCE + PAT =====
function saveAttendance() { showMsg("Attendance Saved"); show('teacher'); }
function savePATPhases() {
  let grade = document.getElementById("patGrade").value;
  let phases = [
    { phase: "Phase 1", title: document.getElementById("patP1Title").value, due: document.getElementById("patP1Due").value, time: document.getElementById("patP1Time").value },
    { phase: "Phase 2", title: document.getElementById("patP2Title").value, due: document.getElementById("patP2Due").value, time: document.getElementById("patP2Time").value },
    { phase: "Phase 3", title: document.getElementById("patP3Title").value, due: document.getElementById("patP3Due").value, time: document.getElementById("patP3Time").value }
  ];
  patPhases = patPhases.filter(p => p.grade !== grade);
  phases.forEach(p => { p.grade = grade; patPhases.push(p); });
  localStorage.setItem("catPATPhases", JSON.stringify(patPhases));
  showMsg("PAT Phases Saved for " + grade); show('teacher');
}
function showPATDropboxForLearner() {
  let my = patPhases.filter(p => p.grade === currentUser.grade);
  let h = "";
  if (!my.length) h = "<p>No PAT phases set yet. See Mr Mathebula.</p>";
  my.forEach(p => {
    let due = new Date(p.due + "T" + (p.time || "23:59")); let now = new Date();
    let late = now > due; let days = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    let up = patSubmissions.find(s => s.learnerUsername.toLowerCase() === currentUser.username.toLowerCase() && s.patTitle === p.title);
    let key = p.phase.replace(" ", "");
    h += '<div class="item" style="border:2px solid #8b5cf6"><b>' + p.phase + ' - ' + p.title + '</b><br>📅 Due: ' + p.due + ' at ' + p.time + '<br><b style="color:' + (late ? "#dc2626" : "#16a34a") + '">' + (late ? "⛔ CLOSED" : "🟢 OPEN - " + days + " day(s) left") + '</b><br>' + (up ? "✅ Uploaded: " + (up.fileName || up.link) + " on " + up.date : "⏳ Not Uploaded") + '<br>' + (!late ? '<input id="file_' + key + '" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip" onchange="onPATFileSelected(this)"><input id="link_' + key + '" placeholder="Or paste Drive link / PAT/PAT-File.pdf"><button onclick="submitPATPhase(\'' + p.phase + '\',\'' + p.title + '\')" class="purple">📤 Upload ' + p.phase + '</button>' : '<div style="color:#dc2626">Dropbox closed. See Mr Mathebula.</div>') + '</div>';
  });
  document.getElementById("patDropboxList").innerHTML = h;
}
function submitPATPhase(phase, title) {
  let p = patPhases.find(x => x.grade === currentUser.grade && x.phase === phase);
  let due = new Date(p.due + "T" + (p.time || "23:59"));
  if (new Date() > due) { showMsg("⛔ " + phase + " Dropbox CLOSED."); return; }
  let key = phase.replace(" ", "");
  let link = document.getElementById("link_" + key).value.trim();
  let fn = pendingPATFileName || "";
  let fileData = pendingPATFileData || "";
  if (!fn && !link) { showMsg("Choose a file to Upload OR paste Drive link"); return; }
  patSubmissions = patSubmissions.filter(s => !(s.learnerUsername.toLowerCase() === currentUser.username.toLowerCase() && s.patTitle === title));
  patSubmissions.push({ learner: displayName(currentUser), learnerUsername: currentUser.username, grade: currentUser.grade, patTitle: title, phase, fileName: fn, link: fileData ? "" : link, fileData, date: new Date().toLocaleString(), submittedOnTime: new Date() <= due ? "On Time" : "Late", mark: null });
  localStorage.setItem("catPATSubmissions", JSON.stringify(patSubmissions));
  pendingPATFileData = ""; pendingPATFileName = "";
  showMsg("✅ " + phase + " Uploaded - On Time"); showPATDropboxForLearner();
}
function showPATSubmissionsForTeacher() {
  let h = "";
  if (!patSubmissions.length) h = "<p>No PAT uploads yet.</p>";
  patSubmissions.forEach((p, i) => {
    let dlBtn = p.fileData ? '<button class="green" onclick="downloadPAT(' + i + ')">⬇️ Download Learner PAT</button>' : (p.link ? '<button class="green" onclick="window.open(\'' + p.link + '\',\'_blank\')">⬇️ Open Link</button>' : "");
    h += '<div class="item"><b>' + p.learner + '</b> - ' + p.grade + ' - ' + p.phase + '<br>' + p.patTitle + '<br>File: ' + (p.fileName || p.link || "No file") + '<br>Date: ' + p.date + ' - ' + p.submittedOnTime + '<br>Mark: ' + (p.mark === null ? "⏳ Not Marked" : p.mark + "% - " + (p.mark >= PASS ? "✅ PASS" : "❌ FAIL")) + '<br>' + dlBtn + '<br><input id="patMark_' + i + '" type="number" min="0" max="100" placeholder="Mark /100" value="' + (p.mark !== null ? p.mark : "") + '"><button onclick="markPAT(' + i + ')" class="green">✅ Save Mark</button></div>';
  });
  document.getElementById("patTeacherList").innerHTML = h;
}
function downloadPAT(i) {
  let p = patSubmissions[i];
  if (p.fileData) { let a = document.createElement("a"); a.href = p.fileData; a.download = p.fileName || p.patTitle; document.body.appendChild(a); a.click(); document.body.removeChild(a); showMsg("⬇️ Downloading PAT: " + (p.fileName || p.patTitle)); return; }
  if (p.link) window.open(p.link, "_blank");
}
function markPAT(i) {
  let m = parseInt(document.getElementById("patMark_" + i).value);
  if (isNaN(m) || m < 0 || m > 100) { showMsg("Mark 0-100"); return; }
  patSubmissions[i].mark = m; localStorage.setItem("catPATSubmissions", JSON.stringify(patSubmissions));
  showMsg("PAT Marked: " + m + "% - " + (m >= PASS ? "✅ PASS" : "❌ FAIL")); showPATSubmissionsForTeacher();
}

// ===== START =====
document.getElementById("profileModal")?.addEventListener("click", function (e) { if (e.target.id === "profileModal") closeProfileModal(); });
document.getElementById("notifModal")?.addEventListener("click", function (e) { if (e.target.id === "notifModal") closeNotifications(); });
if (currentUser) { showMiniProfile(); afterLogin(); } else { updateHeader(); }