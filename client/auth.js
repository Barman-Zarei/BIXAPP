function authView() {
  let mode = "login", need2fa = false; const box = h("div", { class: "auth" });
  const cfg = S.cfg || { jamil: false, password_register: true };
  const draw = (msg) => {
    const u = h("input", { dir: "ltr", autocomplete: "username", autocapitalize: "none" }), p = h("input", { type: "password", dir: "ltr", autocomplete: mode === "login" ? "current-password" : "new-password" }), d = h("input", { autocomplete: "name" }), code = h("input", { dir: "ltr", inputmode: "numeric", maxlength: 6, autocomplete: "one-time-code" }), er = h("div", { class: "err", role: "alert" }, msg || "");
    const go = async () => { er.textContent = ""; try { const r = await api(mode === "login" ? "login" : "register", { method: "POST", noauth: true, body: { username: u.value.trim(), password: p.value, display_name: d.value, code: code.value } }); S.token = r.token; localStorage.setItem("bix_token", r.token); S.me = null; S.cursor = null; render(); } catch (x) { if (x.data && x.data.need_2fa) { need2fa = true; draw(x.message); } else er.textContent = x.message; } };
    p.addEventListener("keydown", (e) => e.key === "Enter" && go());
    const parts = [h("div", { class: "logo" }, "BIX", h("b", {}, "APP")), h("p", { class: "sub wrap" }, "پیام‌رسان، شبکه اجتماعی، مینی‌اپ، جستجو و هوش مصنوعی در یک برنامه")];
    if (cfg.jamil) parts.push(h("a", { class: "btn block", id: "jamil-login", href: "/api/auth/jamil/start" }, "ورود / ثبت‌نام با جمیل"), h("p", { class: "sub wrap", style: "text-align:center" }, "حساب شما با جمیل ساخته می‌شود و نیازی به رمز عبور جدا نیست."));
    if (cfg.jamil) { parts.push(h("details", {}, h("summary", { class: "sub" }, "ورود با رمز عبور (حساب‌های قدیمی)"), h("div", {}, field("نام کاربری", u), field("رمز عبور", p), need2fa ? field("کد دو مرحله‌ای", code) : null, er, h("button", { class: "btn block ghost", onclick: go }, "ورود")))); }
    else parts.push(h("div", { class: "seg" }, h("button", { "aria-pressed": String(mode === "login"), onclick: () => { mode = "login"; draw(); } }, "ورود"), h("button", { "aria-pressed": String(mode === "register"), onclick: () => { mode = "register"; draw(); } }, "ثبت‌نام")),
      mode === "register" ? field("نام نمایشی", d) : null, field("نام کاربری (حروف انگلیسی، عدد، _)", u), field("رمز عبور (حداقل ۸ نویسه)", p), need2fa ? field("کد دو مرحله‌ای", code) : null, er, h("button", { class: "btn block", onclick: go }, mode === "login" ? "ورود" : "ساخت حساب"));
    box.replaceChildren(...parts.filter(Boolean));
  };
  draw(S.authMsg); S.authMsg = ""; return h("div", { class: "scroll" }, box);
}
