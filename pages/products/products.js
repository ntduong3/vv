(() => {
  const PRODUCTS_STORAGE_KEY = "bizmanage.products";
  const PAGE_SIZE_STORAGE_KEY = "bizmanage.products.pageSize";
  const GITHUB_SYNC_STORAGE_KEY = "bizmanage.products.githubSync";
  const DEFAULT_DATA_PATH = "../../assets/data/products.json";

  const fallbackProducts = [
    { id: 1, name: "Bu lông inox M10", sku: "BL-IN-M10", category: "Vật tư cơ khí", price: 12000, status: "active", note: "Bulong tiêu chuẩn inox" },
    { id: 2, name: "Đai ốc inox M10", sku: "OC-IN-M10", category: "Vật tư cơ khí", price: 3500, status: "active", note: "Tương thích bu lông M10" },
    { id: 3, name: "Long đen phẳng M10", sku: "LD-P-M10", category: "Vật tư cơ khí", price: 1200, status: "active", note: "Long đen mạ kẽm" },
    { id: 4, name: "Vít đầu chìm M6x20", sku: "VT-DC-M6x20", category: "Vật tư cơ khí", price: 800, status: "active", note: "Dùng cho lắp ghép cơ khí" },
    { id: 5, name: "Tắc kê nhựa 8mm", sku: "TK-N8", category: "Vật tư xây dựng", price: 200, status: "active", note: "Bao 100 cái" },
    { id: 6, name: "Sơn chống rỉ 1L", sku: "SR-1L", category: "Hóa chất", price: 65000, status: "active", note: "Màu ghi xám" },
    { id: 7, name: "Thùng carton 30x20x10", sku: "TC-30x20x10", category: "Bao bì", price: 5000, status: "inactive", note: "Loại 3 lớp" }
  ];

  const state = {
    products: [],
    filteredProducts: [],
    currentPage: 1,
    pageSize: 10,
    editingId: null,
    fileHandle: null,
    linkedFileName: "",
    githubSync: {
      owner: "",
      repo: "",
      branch: "main",
      path: "assets/data/products.json",
      sha: ""
    },
    githubToken: ""
  };

  const currency = new Intl.NumberFormat("vi-VN");

  function syncParentFrameHeight() {
    if (!window.frameElement) {
      return;
    }

    const nextHeight = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      760
    );

    $(window.frameElement).height(nextHeight);
  }

  function cloneFallbackProducts() {
    return fallbackProducts.map((item) => ({ ...item }));
  }

  function normalizeProduct(item, index = 0) {
    return {
      id: Number(item.id) || index + 1,
      name: String(item.name || "").trim(),
      sku: String(item.sku || "").trim().toUpperCase(),
      category: String(item.category || "").trim(),
      price: Number(item.price || 0),
      status: item.status === "inactive" ? "inactive" : "active",
      note: String(item.note || "").trim()
    };
  }

  function normalizeProducts(products) {
    return products
      .map((item, index) => normalizeProduct(item, index))
      .filter((item) => item.name && item.sku && item.category);
  }

  function parseProductsPayload(payload) {
    const products = Array.isArray(payload) ? payload : payload && Array.isArray(payload.products) ? payload.products : null;
    if (!products) {
      throw new Error("invalid-products-payload");
    }

    const normalized = normalizeProducts(products);
    return normalized.length > 0 ? normalized : cloneFallbackProducts();
  }

  function getStoredProducts() {
    try {
      const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (!raw) {
        return null;
      }

      return parseProductsPayload(JSON.parse(raw));
    } catch (error) {
      return null;
    }
  }

  function persistProducts() {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(state.products));
  }

  function persistPageSize() {
    localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(state.pageSize));
  }

  function loadPageSize() {
    const stored = Number(localStorage.getItem(PAGE_SIZE_STORAGE_KEY));
    if ([10, 20, 50].includes(stored)) {
      state.pageSize = stored;
    }
    $("#products-page-size").val(String(state.pageSize));
  }

  function getStoredGithubSync() {
    try {
      const raw = localStorage.getItem(GITHUB_SYNC_STORAGE_KEY);
      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw);
      return {
        owner: String(parsed.owner || "").trim(),
        repo: String(parsed.repo || "").trim(),
        branch: String(parsed.branch || "main").trim() || "main",
        path: String(parsed.path || "assets/data/products.json").trim() || "assets/data/products.json",
        token: String(parsed.token || "").trim(),
        sha: String(parsed.sha || "").trim()
      };
    } catch (error) {
      return null;
    }
  }

  function persistGithubSync() {
    localStorage.setItem(GITHUB_SYNC_STORAGE_KEY, JSON.stringify({
      ...state.githubSync,
      token: state.githubToken
    }));
  }

  function clearGithubSync() {
    localStorage.removeItem(GITHUB_SYNC_STORAGE_KEY);
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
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

  function getNextId() {
    return state.products.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  }

  function getProductPayload() {
    return {
      updatedAt: new Date().toISOString(),
      products: state.products
    };
  }

  function isGithubSyncConfigured() {
    const { owner, repo, branch, path } = state.githubSync;
    return Boolean(owner && repo && branch && path);
  }

  function canWriteGithubSync() {
    return isGithubSyncConfigured() && Boolean(state.githubToken);
  }

  function setMessage(message) {
    $("#product-message").text(message);
  }

  function setLinkedState(message, linked) {
    const $fileState = $(".products-file-state");
    $fileState.toggleClass("products-file-state--linked", linked);
    $("#file-state-label").text(linked ? `Đã liên kết: ${state.linkedFileName}` : "Đang dùng dữ liệu cục bộ");
    setMessage(message);
  }

  function setGithubSyncState(message, connected) {
    if (connected && isGithubSyncConfigured()) {
      const { owner, repo, branch, path } = state.githubSync;
      $("#github-sync-label").text(`Đang đồng bộ: ${owner}/${repo}@${branch}`);
      $("#github-sync-message").text(`${message} (${path})`);
      return;
    }

    $("#github-sync-label").text("GitHub sync chưa cấu hình");
    $("#github-sync-message").text(message);
  }

  function fillGithubSyncForm() {
    $("#github-owner").val(state.githubSync.owner);
    $("#github-repo").val(state.githubSync.repo);
    $("#github-branch").val(state.githubSync.branch);
    $("#github-path").val(state.githubSync.path);
    $("#github-token").val(state.githubToken);
  }

  function base64EncodeUtf8(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary);
  }

  function base64DecodeUtf8(value) {
    const binary = atob(value);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  async function writeToLinkedFile() {
    if (!state.fileHandle) {
      return false;
    }

    const writable = await state.fileHandle.createWritable();
    await writable.write(JSON.stringify(getProductPayload(), null, 2));
    await writable.close();
    return true;
  }

  async function githubRequest(pathname, options = {}) {
    const headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };

    if (state.githubToken) {
      headers.Authorization = `Bearer ${state.githubToken}`;
    }

    if (options.body) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`https://api.github.com${pathname}`, {
      method: options.method || "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `github-request-failed:${response.status}`);
    }

    return response.status === 204 ? null : response.json();
  }

  async function fetchGithubFile() {
    const { owner, repo, branch, path } = state.githubSync;
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    return githubRequest(`/repos/${owner}/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`);
  }

  async function loadProductsFromGithub() {
    const payload = await fetchGithubFile();
    const decoded = base64DecodeUtf8(String(payload.content || "").replace(/\n/g, ""));
    const products = parseProductsPayload(JSON.parse(decoded));
    state.githubSync.sha = payload.sha || "";
    persistGithubSync();
    return products;
  }

  async function syncProductsToGithub() {
    if (!canWriteGithubSync()) {
      throw new Error("github-sync-not-configured");
    }

    const latest = await fetchGithubFile();
    const { owner, repo, branch, path } = state.githubSync;
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const payload = JSON.stringify(getProductPayload(), null, 2);

    const response = await githubRequest(`/repos/${owner}/${repo}/contents/${encodedPath}`, {
      method: "PUT",
      body: {
        message: `Update ${path} from product dashboard`,
        content: base64EncodeUtf8(payload),
        branch,
        sha: latest.sha
      }
    });

    state.githubSync.sha = response && response.content ? response.content.sha || "" : "";
    persistGithubSync();
    setGithubSyncState("Đã ghi dữ liệu lên GitHub.", true);
  }

  async function fetchSeedProducts() {
    const response = await fetch(DEFAULT_DATA_PATH, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`seed-fetch-failed:${response.status}`);
    }

    return parseProductsPayload(await response.json());
  }

  async function saveProducts(options = {}) {
    const shouldWriteFile = options.writeFile !== false;
    const shouldSyncGithub = options.syncGithub !== false;
    persistProducts();

    if (shouldWriteFile && state.fileHandle) {
      try {
        await writeToLinkedFile();
        setLinkedState(`Đã lưu vào ${state.linkedFileName || "file JSON"}.`, true);
      } catch (error) {
        setMessage("Lưu bộ nhớ cục bộ thành công nhưng không ghi được ra file JSON đã liên kết.");
      }
    }

    if (shouldSyncGithub && canWriteGithubSync()) {
      try {
        await syncProductsToGithub();
        setMessage("Đã lưu dữ liệu cục bộ và đồng bộ JSON lên GitHub.");
      } catch (error) {
        setGithubSyncState("Không thể ghi lên GitHub. Kiểm tra token, quyền repo và branch.", true);
      }
    }
  }

  function fillCategoryOptions() {
    const categories = [...new Set(state.products.map((item) => item.category.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
    const options = ['<option value="all">Tất cả</option>']
      .concat(categories.map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`))
      .join("");

    const currentValue = $("#product-category-filter").val() || "all";
    $("#product-category-filter").html(options);
    $("#product-category-filter").val(categories.includes(currentValue) ? currentValue : "all");
    $("#product-category").attr("list", "products-category-suggestions");

    if ($("#products-category-suggestions").length === 0) {
      $("<datalist>", { id: "products-category-suggestions" }).appendTo("body");
    }

    $("#products-category-suggestions").html(
      categories.map((item) => `<option value="${escapeHtml(item)}"></option>`).join("")
    );
  }

  function applyFilters() {
    const search = String($("#product-search").val()).trim().toLowerCase();
    const category = $("#product-category-filter").val();
    const status = $("#product-status-filter").val();

    state.filteredProducts = state.products.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search) ||
        item.sku.toLowerCase().includes(search) ||
        (item.note || "").toLowerCase().includes(search);
      const matchesCategory = category === "all" || item.category === category;
      const matchesStatus = status === "all" || item.status === status;
      return matchesSearch && matchesCategory && matchesStatus;
    });

    const totalPages = Math.max(1, Math.ceil(state.filteredProducts.length / state.pageSize));
    if (state.currentPage > totalPages) {
      state.currentPage = totalPages;
    }
  }

  function renderTable() {
    applyFilters();

    const total = state.filteredProducts.length;
    const startIndex = (state.currentPage - 1) * state.pageSize;
    const pageItems = state.filteredProducts.slice(startIndex, startIndex + state.pageSize);

    if (pageItems.length === 0) {
      $("#products-table-body").html(`
        <tr>
          <td colspan="6">
            <div class="products-empty">
              <i class='bx bx-package'></i>
              <div>Không tìm thấy sản phẩm phù hợp.</div>
            </div>
          </td>
        </tr>
      `);
    } else {
      $("#products-table-body").html(pageItems.map((item, index) => `
        <tr>
          <td>${startIndex + index + 1}</td>
          <td class="products-name">
            <strong>${escapeHtml(item.name)}</strong>
            <span>SKU: ${escapeHtml(item.sku)}</span>
          </td>
          <td>${escapeHtml(item.category)}</td>
          <td>${formatMoney(item.price)}</td>
          <td>${statusMarkup(item.status)}</td>
          <td>
            <div class="products-actions">
              <button class="products-icon-button js-edit-product" type="button" data-id="${item.id}" aria-label="Sửa">
                <i class='bx bx-pencil'></i>
              </button>
              <button class="products-icon-button products-icon-button--danger js-delete-product" type="button" data-id="${item.id}" aria-label="Xóa">
                <i class='bx bx-trash'></i>
              </button>
            </div>
          </td>
        </tr>
      `).join(""));
    }

    const from = total === 0 ? 0 : startIndex + 1;
    const to = Math.min(startIndex + state.pageSize, total);
    $("#products-table-summary").text(`Hiển thị ${from} đến ${to} trong tổng số ${total} sản phẩm`);

    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    $("#products-current-page").text(state.currentPage);
    $("#products-prev-page").prop("disabled", state.currentPage <= 1);
    $("#products-next-page").prop("disabled", state.currentPage >= totalPages);
    syncParentFrameHeight();
  }

  function openModal(product) {
    const editing = Boolean(product);
    state.editingId = editing ? product.id : null;

    $("#product-modal-title").text(editing ? "Cập nhật sản phẩm" : "Thêm sản phẩm");
    $("#product-id").val(editing ? product.id : "");
    $("#product-name").val(editing ? product.name : "");
    $("#product-sku").val(editing ? product.sku : "");
    $("#product-category").val(editing ? product.category : "");
    $("#product-price").val(editing ? product.price : "");
    $("#product-status").val(editing ? product.status : "active");
    $("#product-note").val(editing ? product.note || "" : "");
    $("#product-modal").addClass("is-open").attr("aria-hidden", "false");
    syncParentFrameHeight();
  }

  function closeModal() {
    state.editingId = null;
    $("#product-form").get(0).reset();
    $("#product-modal").removeClass("is-open").attr("aria-hidden", "true");
    syncParentFrameHeight();
  }

  function openGithubSyncModal() {
    fillGithubSyncForm();
    $("#github-sync-modal").addClass("is-open").attr("aria-hidden", "false");
    syncParentFrameHeight();
  }

  function closeGithubSyncModal() {
    $("#github-sync-modal").removeClass("is-open").attr("aria-hidden", "true");
    syncParentFrameHeight();
  }

  function normalizeProductForm() {
    return {
      id: state.editingId || getNextId(),
      name: String($("#product-name").val()).trim(),
      sku: String($("#product-sku").val()).trim().toUpperCase(),
      category: String($("#product-category").val()).trim(),
      price: Number($("#product-price").val()),
      status: $("#product-status").val(),
      note: String($("#product-note").val()).trim()
    };
  }

  function validateProduct(product) {
    if (!product.name || !product.sku || !product.category || Number.isNaN(product.price) || product.price < 0) {
      setMessage("Vui lòng nhập đầy đủ tên, SKU, danh mục và giá bán hợp lệ.");
      return false;
    }

    const skuConflict = state.products.some((item) => item.sku.toLowerCase() === product.sku.toLowerCase() && item.id !== product.id);
    if (skuConflict) {
      setMessage("SKU đã tồn tại. Vui lòng nhập SKU khác.");
      return false;
    }

    return true;
  }

  async function submitProductForm(event) {
    event.preventDefault();

    const product = normalizeProductForm();
    if (!validateProduct(product)) {
      return;
    }

    if (state.editingId) {
      state.products = state.products.map((item) => item.id === state.editingId ? product : item);
      setMessage(`Đã cập nhật sản phẩm ${product.name}.`);
    } else {
      state.products.unshift(product);
      setMessage(`Đã thêm sản phẩm ${product.name}.`);
    }

    fillCategoryOptions();
    state.currentPage = 1;
    await saveProducts();
    renderTable();
    closeModal();
  }

  async function deleteProduct(id) {
    const product = state.products.find((item) => item.id === id);
    if (!product) {
      return;
    }

    const confirmed = window.confirm(`Xóa sản phẩm "${product.name}"?`);
    if (!confirmed) {
      return;
    }

    state.products = state.products.filter((item) => item.id !== id);
    fillCategoryOptions();
    await saveProducts();
    renderTable();
    setMessage(`Đã xóa sản phẩm ${product.name}.`);
  }

  function resetFilters() {
    $("#product-search").val("");
    $("#product-category-filter").val("all");
    $("#product-status-filter").val("all");
    state.currentPage = 1;
    renderTable();
    setMessage("Đã làm mới bộ lọc.");
  }

  async function linkJsonFile() {
    if (typeof window.showOpenFilePicker !== "function") {
      setMessage("Trình duyệt hiện tại chưa hỗ trợ liên kết trực tiếp file JSON. Bạn vẫn có thể dùng Xuất JSON.");
      return;
    }

    try {
      const [handle] = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: "JSON",
            accept: { "application/json": [".json"] }
          }
        ]
      });

      const file = await handle.getFile();
      const parsed = JSON.parse(await file.text());

      state.fileHandle = handle;
      state.linkedFileName = file.name;
      state.products = parseProductsPayload(parsed);
      fillCategoryOptions();
      state.currentPage = 1;
      await saveProducts({ writeFile: false, syncGithub: false });
      renderTable();
      setLinkedState(`Đã nạp dữ liệu từ ${file.name} và sẵn sàng ghi ngược lại file này.`, true);
    } catch (error) {
      if (error && error.name === "AbortError") {
        return;
      }

      setMessage("Không đọc được file JSON. Hãy chọn file đúng định dạng products.json.");
    }
  }

  async function exportJson() {
    const payload = JSON.stringify(getProductPayload(), null, 2);

    if (state.fileHandle) {
      try {
        await writeToLinkedFile();
        setLinkedState(`Đã ghi dữ liệu vào ${state.linkedFileName}.`, true);
        return;
      } catch (error) {
        setMessage("Không thể ghi vào file đã liên kết. App sẽ chuyển sang tải file JSON.");
      }
    }

    if (typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: "products.json",
          types: [
            {
              description: "JSON",
              accept: { "application/json": [".json"] }
            }
          ]
        });

        const writable = await handle.createWritable();
        await writable.write(payload);
        await writable.close();
        state.fileHandle = handle;
        state.linkedFileName = "products.json";
        setLinkedState("Đã xuất JSON và liên kết file lưu hiện tại.", true);
        return;
      } catch (error) {
        if (error && error.name === "AbortError") {
          return;
        }
      }
    }

    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const $link = $("<a>", {
      href: url,
      download: "products.json"
    }).appendTo("body");

    $link.get(0).click();
    $link.remove();
    URL.revokeObjectURL(url);
    setMessage("Đã tải xuống file products.json.");
  }

  async function submitGithubSyncForm(event) {
    event.preventDefault();

    state.githubSync = {
      owner: String($("#github-owner").val()).trim(),
      repo: String($("#github-repo").val()).trim(),
      branch: String($("#github-branch").val()).trim() || "main",
      path: String($("#github-path").val()).trim() || "assets/data/products.json",
      sha: ""
    };
    state.githubToken = String($("#github-token").val()).trim();

    if (!isGithubSyncConfigured()) {
      setGithubSyncState("Thiếu thông tin cấu hình GitHub.", false);
      return;
    }

    persistGithubSync();

    try {
      const remoteProducts = await loadProductsFromGithub();
      state.products = remoteProducts;
      persistProducts();
      fillCategoryOptions();
      state.currentPage = 1;
      renderTable();
      closeGithubSyncModal();
      setGithubSyncState("Đã kết nối và nạp dữ liệu mới nhất từ GitHub.", true);
      setMessage("Dữ liệu hiện tại đang theo file JSON trên GitHub.");
    } catch (error) {
      closeGithubSyncModal();
      setGithubSyncState("Không đọc được file trên GitHub. Nếu file chưa tồn tại, hãy tạo `assets/data/products.json` rồi đồng bộ lại.", true);
      setMessage("Đã lưu cấu hình GitHub nhưng chưa nạp được dữ liệu từ repo.");
    }
  }

  function disconnectGithubSync() {
    state.githubSync = {
      owner: "",
      repo: "",
      branch: "main",
      path: "assets/data/products.json",
      sha: ""
    };
    state.githubToken = "";

    clearGithubSync();
    fillGithubSyncForm();
    setGithubSyncState("Kết nối GitHub đã bị ngắt.", false);
  }

  function bindEvents() {
    $("#product-search").on("input", () => {
      state.currentPage = 1;
      renderTable();
    });

    $("#product-category-filter, #product-status-filter").on("change", () => {
      state.currentPage = 1;
      renderTable();
    });

    $("#products-page-size").on("change", () => {
      state.pageSize = Number($("#products-page-size").val()) || 10;
      persistPageSize();
      state.currentPage = 1;
      renderTable();
    });

    $("#products-prev-page").on("click", () => {
      if (state.currentPage > 1) {
        state.currentPage -= 1;
        renderTable();
      }
    });

    $("#products-next-page").on("click", () => {
      const totalPages = Math.max(1, Math.ceil(state.filteredProducts.length / state.pageSize));
      if (state.currentPage < totalPages) {
        state.currentPage += 1;
        renderTable();
      }
    });

    $("#product-reset-filter").on("click", resetFilters);
    $("#open-create-modal").on("click", () => openModal(null));
    $("#close-product-modal, #cancel-product-modal, #product-modal .products-modal__backdrop").on("click", closeModal);
    $("#product-form").on("submit", submitProductForm);
    $("#link-json-button").on("click", linkJsonFile);
    $("#export-json-button").on("click", exportJson);
    $("#open-github-sync-modal").on("click", openGithubSyncModal);
    $("#close-github-sync-modal, #cancel-github-sync-modal, #github-sync-modal .products-modal__backdrop").on("click", closeGithubSyncModal);
    $("#github-sync-form").on("submit", submitGithubSyncForm);
    $("#disconnect-github-sync").on("click", disconnectGithubSync);

    $("#products-table-body").on("click", ".js-edit-product", function handleEdit() {
      const id = Number($(this).data("id"));
      const product = state.products.find((item) => item.id === id);
      if (product) {
        openModal(product);
      }
    });

    $("#products-table-body").on("click", ".js-delete-product", async function handleDelete() {
      const id = Number($(this).data("id"));
      await deleteProduct(id);
    });
  }

  async function loadInitialProducts() {
    const storedGithubSync = getStoredGithubSync();
    if (storedGithubSync) {
      state.githubSync = storedGithubSync;
      state.githubToken = String(storedGithubSync.token || "").trim();
      fillGithubSyncForm();
    }

    if (canWriteGithubSync()) {
      try {
        const githubProducts = await loadProductsFromGithub();
        setGithubSyncState("Đã nạp dữ liệu từ GitHub.", true);
        return githubProducts;
      } catch (error) {
        setGithubSyncState("Không nạp được dữ liệu từ GitHub, sẽ dùng bộ nhớ cục bộ hoặc dữ liệu mẫu.", true);
      }
    }

    const storedProducts = getStoredProducts();
    if (storedProducts) {
      return storedProducts;
    }

    try {
      return await fetchSeedProducts();
    } catch (error) {
      return cloneFallbackProducts();
    }
  }

  async function init() {
    loadPageSize();
    bindEvents();
    state.products = await loadInitialProducts();
    persistProducts();
    fillCategoryOptions();
    renderTable();
    fillGithubSyncForm();

    if (!isGithubSyncConfigured()) {
      setGithubSyncState("Kết nối repo để tự động ghi `assets/data/products.json` lên GitHub Pages sau mỗi thay đổi.", false);
    } else if (!state.githubToken) {
      setGithubSyncState("Đã có cấu hình repo nhưng chưa có token ghi tự động.", true);
    } else {
      setGithubSyncState("Tự động cập nhật JSON lên GitHub sau mỗi thao tác thêm, sửa, xóa.", true);
    }

    setLinkedState("Dữ liệu được lưu vào bộ nhớ trình duyệt. Liên kết file để ghi ra JSON.", false);
  }

  $(init);
})();
