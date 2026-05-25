const menuItems = [
  { key: "overview", label: "Tổng quan", icon: "bx-home-alt", path: "pages/overview/overview.html" },
  { key: "products", label: "Sản phẩm", icon: "bx-package", path: "pages/products/products.html" },
  { key: "orders", label: "Đơn hàng", icon: "bx-receipt", path: "pages/orders/orders.html" },
  { key: "customers", label: "Khách hàng", icon: "bx-user", path: "pages/customers/customers.html" },
  { key: "suppliers", label: "Nhà cung cấp", icon: "bx-store", path: "pages/suppliers/suppliers.html" },
  { key: "reports", label: "Báo cáo", icon: "bx-bar-chart-alt-2", path: "pages/reports/reports.html" },
  { key: "settings", label: "Cài đặt", icon: "bx-cog", path: "pages/settings/settings.html" }
];

function hydrateSidebar() {
  const menuMarkup = menuItems.map((item) => `
    <a class="menu-item" data-menu="${item.key}" href="#/${item.key}">
      <i class='bx ${item.icon} menu-item__icon'></i>
      <span class="menu-item__text">${item.label}</span>
    </a>
  `).join("");

  $("#sidebar-menu-root").html(menuMarkup);
}

function bindTopbar() {
  $("#sidebar-toggle").on("click", () => {
    $("body").toggleClass("sidebar-open");
  });
}

function setActiveMenu(pageKey) {
  $("[data-menu]").each((_, node) => {
    const $node = $(node);
    $node.toggleClass("is-active", $node.data("menu") === pageKey);
  });
}

function syncFrameHeight() {
  const $frame = $("#page-frame");
  if ($frame.length === 0) {
    return;
  }

  const resize = () => {
    try {
      const frame = $frame.get(0);
      const doc = frame.contentDocument;
      if (!doc) {
        return;
      }

      const bodyHeight = doc.body ? doc.body.scrollHeight : 0;
      const htmlHeight = doc.documentElement ? doc.documentElement.scrollHeight : 0;
      $frame.height(Math.max(bodyHeight, htmlHeight, 640));
    } catch (error) {
      $frame.height(640);
    }
  };

  $frame.on("load", resize);
  $(window).on("resize", resize);
}

function loadPage(pageKey) {
  const page = menuItems.find((item) => item.key === pageKey) || menuItems[0];
  $("#page-frame").attr("src", page.path);
  setActiveMenu(page.key);
  $("body").removeClass("sidebar-open");
}

function currentPageFromHash() {
  const hash = window.location.hash.replace("#/", "");
  return menuItems.some((item) => item.key === hash) ? hash : "overview";
}

function init() {
  hydrateSidebar();
  bindTopbar();
  syncFrameHeight();
  loadPage(currentPageFromHash());
  $(window).on("hashchange", () => loadPage(currentPageFromHash()));
}

$(init);
