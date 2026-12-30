// Thin wrapper around Firebase Auth + Firestore used by the site and the admin page.
const V = '13.5.1';
const base = `https://www.gstatic.com/firebasejs/${V}/`;

export async function initFirebase(config, adminEmails) {
  if (!config) return null;
  const [{ initializeApp }, A, F] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-auth.js'),
    import(base + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(config);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  const admins = (adminEmails || []).map((e) => e.toLowerCase());
  let current = null;

  const isAdmin = (u = current) => !!(u && u.email && u.emailVerified && admins.includes(u.email.toLowerCase()));
  const name = (u = current) => (u ? (u.displayName || (u.email || '').split('@')[0] || 'User').slice(0, 60) : '');
  const ts = (v) => (v && v.toDate ? v.toDate().toISOString() : v || null);

  return {
    get user() { return current; },
    isAdmin, name,
    onUser(cb) {
      return A.onAuthStateChanged(auth, (u) => {
        current = u; cb(u);
        if (u && u.email) {
          // keep a small member record so the admin can see who has an account
          F.setDoc(F.doc(db, 'users', u.uid), {
            name: name(u), email: u.email,
            provider: ((u.providerData && u.providerData[0] && u.providerData[0].providerId) || 'password').slice(0, 30),
            joined: String((u.metadata && u.metadata.creationTime) || '').slice(0, 40),
            lastLogin: F.serverTimestamp(),
          }, { merge: true }).catch(() => {});
        }
      });
    },
    signInGoogle() { return A.signInWithPopup(auth, new A.GoogleAuthProvider()); },
    signInEmail(email, pw) { return A.signInWithEmailAndPassword(auth, email, pw); },
    async signUpEmail(displayName, email, pw) {
      const c = await A.createUserWithEmailAndPassword(auth, email, pw);
      if (displayName) await A.updateProfile(c.user, { displayName });
      try { await A.sendEmailVerification(c.user); } catch (e) {}
      current = c.user; return c;
    },
    resetPassword(email) { return A.sendPasswordResetEmail(auth, email); },
    signOut() { return A.signOut(auth); },

    // public site content
    async getContent() { const s = await F.getDoc(F.doc(db, 'site', 'content')); return s.exists() ? s.data() : null; },
    saveContent(data) { return F.setDoc(F.doc(db, 'site', 'content'), { ...data, updatedAt: F.serverTimestamp() }); },
    // members-only posts
    async getMembers() { const s = await F.getDoc(F.doc(db, 'site', 'members')); return s.exists() ? s.data() : { posts: [] }; },
    saveMembers(data) { return F.setDoc(F.doc(db, 'site', 'members'), { ...data, updatedAt: F.serverTimestamp() }); },
    // pictures in members-only posts (compressed JPEG data URLs, one per document)
    async addMemberImage(data) { const r = await F.addDoc(F.collection(db, 'memberImages'), { data, at: F.serverTimestamp() }); return r.id; },
    async getMemberImage(id) { const s = await F.getDoc(F.doc(db, 'memberImages', id)); return s.exists() ? s.data().data : null; },
    deleteMemberImage(id) { return F.deleteDoc(F.doc(db, 'memberImages', id)); },
    // public pictures (game screenshots, devlog) — anyone can see, only admin adds
    async addSiteImage(data) { const r = await F.addDoc(F.collection(db, 'siteImages'), { data, at: F.serverTimestamp() }); return r.id; },
    async getSiteImage(id) { const s = await F.getDoc(F.doc(db, 'siteImages', id)); return s.exists() ? s.data().data : null; },
    deleteSiteImage(id) { return F.deleteDoc(F.doc(db, 'siteImages', id)); },

    // comments
    async listComments(game) {
      const q = F.query(F.collection(db, 'comments'), F.where('game', '==', game), F.limit(300));
      const s = await F.getDocs(q);
      return s.docs.map((d) => ({ id: d.id, ...d.data(), at: ts(d.data().at) }))
        .sort((a, b) => String(b.at).localeCompare(String(a.at)))
        .map((c) => ({ ...c, mine: !!current && (c.uid === current.uid || isAdmin()) }));
    },
    async addComment(game, text) {
      const c = { game, text: String(text).trim().slice(0, 1000), uid: current.uid, name: name(), at: F.serverTimestamp() };
      const r = await F.addDoc(F.collection(db, 'comments'), c);
      return { id: r.id, ...c, at: new Date().toISOString(), mine: true };
    },
    deleteComment(id) { return F.deleteDoc(F.doc(db, 'comments', id)); },

    // newsletter
    async getSub() { const s = await F.getDoc(F.doc(db, 'subscribers', current.uid)); return s.exists(); },
    setSub(on) {
      const ref = F.doc(db, 'subscribers', current.uid);
      return on ? F.setDoc(ref, { name: name(), email: current.email || '', since: F.serverTimestamp() }) : F.deleteDoc(ref);
    },
    async listUsers() { const s = await F.getDocs(F.collection(db, 'users')); return s.docs.map((d) => ({ id: d.id, ...d.data(), lastLogin: ts(d.data().lastLogin) })); },
    async listSubs() { const s = await F.getDocs(F.collection(db, 'subscribers')); return s.docs.map((d) => ({ id: d.id, ...d.data(), since: ts(d.data().since) })); },

    // feedback / donation / partnership messages
    sendMessage(kind, m) {
      return F.addDoc(F.collection(db, 'messages'), {
        kind, lang: m.lang, name: String(m.name || '').slice(0, 120), email: String(m.email || '').slice(0, 200),
        answers: m.answers, uid: current ? current.uid : null, at: F.serverTimestamp(),
      });
    },
    async listMessages() {
      const s = await F.getDocs(F.collection(db, 'messages'));
      return s.docs.map((d) => ({ id: d.id, ...d.data(), at: ts(d.data().at) })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    },
    deleteMessage(id) { return F.deleteDoc(F.doc(db, 'messages', id)); },

    // job applications (+ attached images stored as separate small documents)
    async submitApplication(app, files) {
      const ref = await F.addDoc(F.collection(db, 'applications'), {
        job: app.job, jobId: app.jobId, lang: app.lang, formNo: app.formNo, name: app.name, email: app.email,
        answers: app.answers, files: files.length, uid: current ? current.uid : null, at: F.serverTimestamp(),
      });
      for (const f of files) {
        await F.addDoc(F.collection(db, 'applicationFiles'), { app: ref.id, name: f.name, data: f.url, at: F.serverTimestamp() });
      }
      return ref.id;
    },
    async listApplications() {
      const s = await F.getDocs(F.collection(db, 'applications'));
      return s.docs.map((d) => ({ id: d.id, ...d.data(), at: ts(d.data().at) })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    },
    setAppStatus(id, status, role) { const d = { status, statusAt: F.serverTimestamp() }; if (role != null) d.statusRole = role; return F.updateDoc(F.doc(db, 'applications', id), d); },
    async listMyApplications() {
      if (!current) return [];
      const s = await F.getDocs(F.query(F.collection(db, 'applications'), F.where('uid', '==', current.uid), F.limit(30)));
      return s.docs.map((d) => { const x = d.data(); return { id: d.id, job: x.job, formNo: x.formNo, lang: x.lang, status: x.status || null, statusRole: x.statusRole || '', at: ts(x.at), statusAt: ts(x.statusAt) }; })
        .sort((a, b) => String(b.at).localeCompare(String(a.at)));
    },
    async listAppFiles(appId) {
      const s = await F.getDocs(F.query(F.collection(db, 'applicationFiles'), F.where('app', '==', appId), F.limit(20)));
      return s.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    async deleteApplication(id) {
      const s = await F.getDocs(F.query(F.collection(db, 'applicationFiles'), F.where('app', '==', id), F.limit(20)));
      for (const d of s.docs) await F.deleteDoc(d.ref);
      await F.deleteDoc(F.doc(db, 'applications', id));
    },
  };
}
