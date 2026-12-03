const STORAGE_KEY = 'selenium_products';
const AUTH_KEY = 'selenium_logged_in';

const VALID_USER = 'admin';
const VALID_PASS = '1234';

let pendingDeleteId = null;

// Elementos Login
const loginSection = document.getElementById('login-section');
const crudSection = document.getElementById('crud-section');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginError = document.getElementById('login-error');
const btnLogout = document.getElementById('btn-logout');

// Elementos CRUD
const productForm = document.getElementById('product-form');
const formTitle = document.getElementById('form-title');
const productIdInput = document.getElementById('product-id');
const productNameInput = document.getElementById('product-name');
const productPriceInput = document.getElementById('product-price');
const productStockInput = document.getElementById('product-stock');
const formError = document.getElementById('form-error');
const formSuccess = document.getElementById('form-success');
const btnCancel = document.getElementById('btn-cancel');
const searchInput = document.getElementById('search-input');
const tbody = document.getElementById('products-tbody');
const emptyState = document.getElementById('empty-state');

// Modal eliminar
const deleteModal = document.getElementById('delete-modal');
const btnConfirmDelete = document.getElementById('btn-confirm-delete');
const btnCancelDelete = document.getElementById('btn-cancel-delete');

function getProducts() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function saveProducts(products) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function showMessage(element, text) {
  element.textContent = text;
  element.classList.remove('hidden');
}

function hideMessage(element) {
  element.textContent = '';
  element.classList.add('hidden');
}

function showView() {
  const isLoggedIn = localStorage.getItem(AUTH_KEY) === 'true';
  loginSection.classList.toggle('hidden', isLoggedIn);
  crudSection.classList.toggle('hidden', !isLoggedIn);
  if (isLoggedIn) renderProducts();
}

// LOGIN
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  hideMessage(loginError);

  const user = usernameInput.value.trim();
  const pass = passwordInput.value.trim();

  if (!user || !pass) {
    showMessage(loginError, 'Todos los campos son obligatorios.');
    return;
  }

  if (user.length > 30 || pass.length > 30) {
    showMessage(loginError, 'Máximo 30 caracteres permitidos.');
    return;
  }

  if (user === VALID_USER && pass === VALID_PASS) {
    localStorage.setItem(AUTH_KEY, 'true');
    loginForm.reset();
    showView();
  } else {
    showMessage(loginError, 'Usuario o contraseña incorrectos.');
  }
});

btnLogout.addEventListener('click', () => {
  localStorage.removeItem(AUTH_KEY);
  showView();
});

// VALIDACIÓN DE PRODUCTO
function validateProduct(name, priceStr, stockStr) {
  if (!name || priceStr === '' || stockStr === '') {
    return 'Completa todos los campos obligatorios.';
  }
  if (name.length < 2 || name.length > 50) {
    return 'El nombre debe tener entre 2 y 50 caracteres.';
  }
  const price = Number(priceStr);
  if (Number.isNaN(price) || price <= 0 || price > 100000) {
    return 'El precio debe ser mayor a 0 y máximo 100000.';
  }
  const stock = Number(stockStr);
  if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
    return 'El stock debe ser un entero entre 0 y 10000.';
  }
  return null;
}

// CREAR / ACTUALIZAR
productForm.addEventListener('submit', (e) => {
  e.preventDefault();
  hideMessage(formError);
  hideMessage(formSuccess);

  const id = productIdInput.value;
  const name = productNameInput.value.trim();
  const priceStr = productPriceInput.value.trim();
  const stockStr = productStockInput.value.trim();

  const error = validateProduct(name, priceStr, stockStr);
  if (error) {
    showMessage(formError, error);
    return;
  }

  const products = getProducts();

  if (id) {
    const index = products.findIndex((p) => p.id === id);
    if (index !== -1) {
      products[index] = { id, name, price: Number(priceStr), stock: Number(stockStr) };
    }
    showMessage(formSuccess, 'Producto actualizado correctamente.');
  } else {
    products.push({
      id: Date.now().toString(),
      name,
      price: Number(priceStr),
      stock: Number(stockStr),
    });
    showMessage(formSuccess, 'Producto creado correctamente.');
  }

  saveProducts(products);
  resetForm();
  renderProducts();
});

function resetForm() {
  productForm.reset();
  productIdInput.value = '';
  formTitle.textContent = 'Nuevo Producto';
  btnCancel.classList.add('hidden');
}

btnCancel.addEventListener('click', () => {
  hideMessage(formError);
  hideMessage(formSuccess);
  resetForm();
});

// LEER / FILTRAR
function renderProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const products = getProducts().filter((p) =>
    p.name.toLowerCase().includes(query)
  );

  tbody.innerHTML = '';

  if (products.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  products.forEach((product) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${product.name}</td>
      <td>RD$ ${product.price.toFixed(2)}</td>
      <td>${product.stock}</td>
      <td>
        <button class="btn secondary small btn-edit" data-id="${product.id}">Editar</button>
        <button class="btn danger small btn-delete" data-id="${product.id}">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

searchInput.addEventListener('input', renderProducts);

// ACCIONES DE TABLA (EDITAR / ABRIR MODAL ELIMINAR)
tbody.addEventListener('click', (e) => {
  const id = e.target.dataset.id;
  if (!id) return;

  if (e.target.classList.contains('btn-edit')) {
    const product = getProducts().find((p) => p.id === id);
    if (!product) return;
    hideMessage(formError);
    hideMessage(formSuccess);
    productIdInput.value = product.id;
    productNameInput.value = product.name;
    productPriceInput.value = product.price;
    productStockInput.value = product.stock;
    formTitle.textContent = 'Editar Producto';
    btnCancel.classList.remove('hidden');
  }

  if (e.target.classList.contains('btn-delete')) {
    pendingDeleteId = id;
    deleteModal.classList.remove('hidden');
  }
});

// ELIMINAR (CONFIRMAR / CANCELAR)
btnConfirmDelete.addEventListener('click', () => {
  if (!pendingDeleteId) return;
  const products = getProducts().filter((p) => p.id !== pendingDeleteId);
  saveProducts(products);
  pendingDeleteId = null;
  deleteModal.classList.add('hidden');
  renderProducts();
});

btnCancelDelete.addEventListener('click', () => {
  pendingDeleteId = null;
  deleteModal.classList.add('hidden');
});

showView();