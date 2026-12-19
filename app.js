const STORAGE_KEYS = {
  orders: "tejan-lab-orders",
  pickups: "tejan-lab-pickups",
  doctor: "tejan-lab-doctor",
};

const readStored = (key) => {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    console.error(`تعذر قراءة البيانات المحفوظة (${key})`, error);
    return [];
  }
};

const readDoctor = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.doctor) || "null");
  } catch (error) {
    console.error("تعذر قراءة بيانات الطبيب المحفوظة", error);
    return null;
  }
};

let orders = readStored(STORAGE_KEYS.orders);
let pickups = readStored(STORAGE_KEYS.pickups);
let doctor = readDoctor();
let toastTimer;

const numberArabic = (number) => new Intl.NumberFormat("ar-EG").format(number);
const today = new Date();
document.getElementById("today-date").textContent = new Intl.DateTimeFormat("ar-EG", {
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(today);
document.getElementById("footer-year").textContent = numberArabic(today.getFullYear());

function showToast(message) {
  const toast = document.getElementById("toast");
  document.getElementById("toast-message").textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 4200);
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`تعذر حفظ البيانات (${key})`, error);
    showToast("تعذر حفظ البيانات على هذا الجهاز. حاول مرة أخرى.");
    return false;
  }
  return true;
}

function setPage(page) {
  const section = document.getElementById(`page-${page}`);
  if (!section) return;
  document.querySelectorAll(".page-section").forEach((item) => item.classList.remove("active"));
  section.classList.add("active");
  document.querySelectorAll(".nav-link").forEach((item) => {
    item.classList.toggle("active", item.dataset.page === page);
  });
  const nav = document.querySelector(`.nav-link[data-page="${page}"] span:not(.nav-plus)`);
  document.getElementById("page-title").textContent = nav?.textContent ||
    (page === "order" ? "طلب أوردر جديد" : page === "pickup" ? "طلب مندوب" : "الرئيسية");
  document.getElementById("sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach((item) => {
  item.addEventListener("click", () => setPage(item.dataset.page));
});

document.getElementById("mobile-menu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});
document.getElementById("toast-close").addEventListener("click", () => {
  document.getElementById("toast").classList.remove("visible");
});

function updateDashboard() {
  document.getElementById("stat-orders").textContent = numberArabic(orders.length);
  document.getElementById("stat-progress").textContent = numberArabic(orders.length);
  document.getElementById("stat-pickups").textContent = numberArabic(pickups.length);
  document.getElementById("orders-count").textContent = `عرض ${numberArabic(orders.length)} طلبات`;
  const body = document.getElementById("orders-table");
  const entries = [
    ...orders.map((order) => ({ ...order, kind: "order" })),
    ...pickups.map((pickup) => ({ ...pickup, kind: "pickup" })),
  ].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);

  if (!entries.length) {
    body.innerHTML = '<tr class="empty-row"><td colspan="6"><span class="empty-icon">✦</span><strong>لسه مفيش أوردرات</strong><span>ابدأ أول أوردر ليك وهيظهر هنا للمتابعة.</span><button class="text-button" data-page="order">إنشاء أوردر جديد <span>←</span></button></td></tr>';
    body.querySelector("[data-page]").addEventListener("click", () => setPage("order"));
    return;
  }

  body.replaceChildren(...entries.map((entry) => {
    const row = document.createElement("tr");
    const cells = [
      { className: "order-id", text: entry.id },
      { text: entry.kind === "order" ? entry.patient : entry.clinic },
      { text: entry.kind === "order" ? entry.caseType : `مندوب — ${entry.pickupType}` },
      { text: entry.date },
    ];
    cells.forEach(({ className, text }) => {
      const cell = document.createElement("td");
      if (className) {
        const label = document.createElement("span");
        label.className = className;
        label.textContent = text;
        cell.append(label);
      } else {
        cell.textContent = text;
      }
      row.append(cell);
    });
    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = `status-pill${entry.kind === "pickup" ? " pickup-status" : ""}`;
    status.textContent = entry.kind === "order" ? "قيد المراجعة" : "بانتظار التأكيد";
    statusCell.append(status);
    row.append(statusCell);
    const actionCell = document.createElement("td");
    const action = document.createElement("button");
    action.className = "row-menu";
    action.type = "button";
    action.setAttribute("aria-label", "تفاصيل الطلب");
    action.textContent = "···";
    actionCell.append(action);
    row.append(actionCell);
    return row;
  }));
}

function makeReference(prefix, count) {
  return `${prefix}-${String(count).padStart(3, "0")}`;
}

document.getElementById("register-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  if (!save(STORAGE_KEYS.doctor, data)) return;
  doctor = data;
  document.getElementById("profile-name").textContent = data.doctorName;
  document.getElementById("order-doctor").value = data.doctorName;
  event.currentTarget.reset();
  showToast("تم تسجيل بياناتك بنجاح. أهلاً بيك في تيجان!");
  setPage("dashboard");
});

document.getElementById("order-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  const entry = {
    ...data,
    id: makeReference("SN", orders.length + 1),
    createdAt: Date.now(),
    date: new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(today),
  };
  if (!save(STORAGE_KEYS.orders, [...orders, entry])) return;
  orders = [...orders, entry];
  event.currentTarget.reset();
  updateDashboard();
  showToast(`تم إرسال الأوردر ${entry.id} للمعمل بنجاح.`);
  setPage("dashboard");
});

document.getElementById("pickup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  const entry = {
    ...data,
    id: makeReference("PK", pickups.length + 1),
    createdAt: Date.now(),
    date: new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short" }).format(today),
  };
  if (!save(STORAGE_KEYS.pickups, [...pickups, entry])) return;
  pickups = [...pickups, entry];
  event.currentTarget.reset();
  updateDashboard();
  showToast(`تم استلام طلب المندوب ${entry.id}. هنتواصل معاك لتأكيد الموعد.`);
  setPage("dashboard");
});

if (doctor?.doctorName) {
  document.getElementById("profile-name").textContent = doctor.doctorName;
  document.getElementById("order-doctor").value = doctor.doctorName;
}
updateDashboard();
