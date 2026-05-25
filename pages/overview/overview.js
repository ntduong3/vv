(() => {
  const PRODUCTS_STORAGE_KEY = "bizmanage.products";
  const DEFAULT_DATA_PATH = "../../assets/data/products.json";
  const fallbackProducts = [
    { id: 1, name: "Bu lông inox M10", category: "Vật tư cơ khí", price: 12000, status: "active", note: "Bulong tiêu chuẩn inox" },
    { id: 2, name: "Đai ốc inox M10", category: "Vật tư cơ khí", price: 3500, status: "active", note: "Tương thích bu lông M10" },
    { id: 3, name: "Sơn chống rỉ 1L", category: "Hóa chất", price: 65000, status: "active", note: "Màu ghi xám" },
    { id: 4, name: "Thùng carton 30x20x10", category: "Bao bì", price: 5000, status: "inactive", note: "Loại 3 lớp" },
    { id: 5, name: "Tắc kê nhựa 8mm", category: "Vật tư xây dựng", price: 200, status: "active", note: "Bao 100 cái" }
  ];
  const state = {
    products: []
  };

  const currency = new Intl.NumberFormat("vi-VN");

  function normalizeProduct(item, index = 0) {
    return {
      id: Number(item.id) || index + 1,
      name: String(item.name || "").trim(),
      category: String(item.category || "").trim(),
      price: Number(item.price || 0),
      status: item.status === "inactive" ? "inactive" : "active",
      note: String(item.note || "").trim()
    };
  }

  function parseProductsPayload(payload) {
    const products = Array.isArray(payload) ? payload : payload && Array.isArray(payload.products) ? payload.products : [];
    return products
      .map((item, index) => normalizeProduct(item, index))
      .filter((item) => item.name && item.category);
  }

  function formatMoney(value) {
    return `${currency.format(Number(value) || 0)} đ`;
  }

  function statusMarkup(status) {
    if (status === "inactive") {
      return '<span class="status-pill status-pill--warning">Ngừng kinh doanh</span>';
    }

    return '<span class="status-pill status-pill--success">Đang kinh doanh</span>';
  }

  function renderSummary(items) {
    const totalProducts = items.length;
    const activeProducts = items.filter((item) => item.status === "active").length;
    const inactiveProducts = totalProducts - activeProducts;
    const totalValue = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    const activeRate = totalProducts === 0 ? 0 : (activeProducts / totalProducts) * 100;
    const inactiveRate = totalProducts === 0 ? 0 : (inactiveProducts / totalProducts) * 100;

    $("#overview-subtitle").text(`Tổng số ${totalProducts} sản phẩm`);
    $("#overview-total-products").text(totalProducts);
    $("#overview-active-products").contents().first()[0].textContent = `${activeProducts} `;
    $("#overview-inactive-products").contents().first()[0].textContent = `${inactiveProducts} `;
    $("#overview-active-rate").text(`${activeRate.toFixed(1)}%`);
    $("#overview-inactive-rate").text(`${inactiveRate.toFixed(1)}%`);
    $("#overview-total-value").text(formatMoney(totalValue));
  }

  function renderRows(items) {
    const rowsMarkup = items.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${item.name}</td>
        <td>${item.category}</td>
        <td>${formatMoney(item.price)}</td>
        <td>${statusMarkup(item.status)}</td>
        <td>${item.note || "-"}</td>
        <td><button class="table-action" type="button" aria-label="Tác vụ"><i class='bx bx-dots-vertical-rounded'></i></button></td>
      </tr>
    `).join("");

    $("#overview-table-body").html(rowsMarkup);
  }

  function applyFilters() {
    const search = String($("#overview-search").val()).trim().toLowerCase();
    const status = $("#overview-status").val();
    const sort = $("#overview-sort").val();

    let filtered = state.products.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search) ||
        item.category.toLowerCase().includes(search) ||
        item.note.toLowerCase().includes(search);
      const matchesStatus = status === "all" || item.status === status;
      return matchesSearch && matchesStatus;
    });

    if (sort === "name") {
      filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name, "vi"));
    }

    if (sort === "price") {
      filtered = [...filtered].sort((a, b) => a.price - b.price);
    }

    renderSummary(state.products);
    renderRows(filtered);
  }

  async function loadProducts() {
    const stored = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (stored) {
      try {
        const parsedStored = parseProductsPayload(JSON.parse(stored));
        if (parsedStored.length > 0) {
          return parsedStored;
        }
      } catch (error) {
        // Ignore invalid local data and continue with JSON file.
      }
    }

    try {
      const response = await fetch(DEFAULT_DATA_PATH, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`seed-fetch-failed:${response.status}`);
      }

      const parsedFile = parseProductsPayload(await response.json());
      return parsedFile.length > 0 ? parsedFile : fallbackProducts.map((item) => ({ ...item }));
    } catch (error) {
      return fallbackProducts.map((item) => ({ ...item }));
    }
  }

  async function refreshProducts() {
    state.products = await loadProducts();
    applyFilters();
  }

  $(() => {
    $("#overview-search").on("input", applyFilters);
    $("#overview-status").on("change", applyFilters);
    $("#overview-sort").on("change", applyFilters);
    $(window).on("storage", refreshProducts);
    refreshProducts();
  });
})();
