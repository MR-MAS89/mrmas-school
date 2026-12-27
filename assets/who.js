// يظهر اسم صاحب الحساب فور فتح الصفحة من آخر زيارة، ثم يتحقق منه assets/top.js – MR.MAS
// يُستدعى بعد الترويسة مباشرة. للعرض فقط، ولا يمنح أي صلاحية
(function () {
  try {
    var w = JSON.parse(localStorage.getItem("mrmas.who") || "null"), a = document.getElementById("acct"); if (!w || !w.t || !a) return;
    a.href = w.staff ? "/admin/" : "/account.html"; a.querySelector("span").textContent = w.t;
  } catch (e) {}
})();
