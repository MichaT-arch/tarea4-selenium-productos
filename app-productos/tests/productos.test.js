const { Builder, By, until } = require('selenium-webdriver');
const { expect } = require('chai');
const fs = require('fs');
const path = require('path');
const addContext = require('mochawesome/addContext');

const APP_URL = 'http://127.0.0.1:5500/index.html';
const SCREENSHOTS_DIR = path.join(__dirname, '../screenshots');

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

describe('Tarea 4 - Pruebas Automatizadas CRUD de Productos', function () {
  let driver;

  before(async function () {
    driver = await new Builder().forBrowser('chrome').build();
    await driver.manage().window().maximize();
  });

  after(async function () {
    if (driver) {
      await driver.quit();
    }
  });

  beforeEach(async function () {
    await driver.get(APP_URL);
    await driver.executeScript('localStorage.clear();');
    await driver.navigate().refresh();
  });

  afterEach(async function () {
    const safeName = this.currentTest.fullTitle()
      .replace(/[^a-z0-9]/gi, '_')
      .toLowerCase();
    const filePath = path.join(SCREENSHOTS_DIR, `${safeName}.png`);
    const screenshot = await driver.takeScreenshot();
    fs.writeFileSync(filePath, screenshot, 'base64');
    addContext(this, `../screenshots/${safeName}.png`);
  });

  async function iniciarSesion() {
    await driver.findElement(By.id('username')).sendKeys('admin');
    await driver.findElement(By.id('password')).sendKeys('1234');
    await driver.findElement(By.id('btn-login')).click();
    await driver.wait(until.elementIsVisible(driver.findElement(By.id('crud-section'))), 5000);
  }

  async function crearProducto(nombre, precio, stock) {
    const nameInput = await driver.findElement(By.id('product-name'));
    const priceInput = await driver.findElement(By.id('product-price'));
    const stockInput = await driver.findElement(By.id('product-stock'));

    await nameInput.clear();
    await priceInput.clear();
    await stockInput.clear();

    if (nombre !== '') await nameInput.sendKeys(nombre);
    if (precio !== '') await priceInput.sendKeys(String(precio));
    if (stock !== '') await stockInput.sendKeys(String(stock));

    await driver.findElement(By.id('btn-save')).click();
  }

  // =========================================================
  // HU-1: INICIO DE SESIÓN
  // =========================================================
  describe('HU-1: Inicio de sesión', function () {
    it('Camino feliz - Credenciales válidas acceden al panel CRUD', async function () {
      await iniciarSesion();
      const visible = await driver.findElement(By.id('crud-section')).isDisplayed();
      expect(visible).to.be.true;
    });

    it('Prueba negativa - Contraseña incorrecta muestra mensaje de error', async function () {
      await driver.findElement(By.id('username')).sendKeys('admin');
      await driver.findElement(By.id('password')).sendKeys('clave_mala');
      await driver.findElement(By.id('btn-login')).click();

      const errorText = await driver.findElement(By.id('login-error')).getText();
      expect(errorText).to.equal('Usuario o contraseña incorrectos.');
    });

    it('Prueba de límites - Usuario mayor a 30 caracteres es rechazado', async function () {
      await driver.findElement(By.id('username')).sendKeys('a'.repeat(31));
      await driver.findElement(By.id('password')).sendKeys('1234');
      await driver.findElement(By.id('btn-login')).click();

      const errorText = await driver.findElement(By.id('login-error')).getText();
      expect(errorText).to.equal('Máximo 30 caracteres permitidos.');
    });
  });

  // =========================================================
  // HU-2: CREAR PRODUCTO
  // =========================================================
  describe('HU-2: Crear producto', function () {
    beforeEach(async function () {
      await iniciarSesion();
    });

    it('Camino feliz - Crea un producto válido y lo muestra en la tabla', async function () {
      await crearProducto('Teclado Mecánico', 2500, 15);

      const successText = await driver.findElement(By.id('form-success')).getText();
      const tableText = await driver.findElement(By.id('products-tbody')).getText();

      expect(successText).to.equal('Producto creado correctamente.');
      expect(tableText).to.include('Teclado Mecánico');
    });

    it('Prueba negativa - Precio negativo muestra error y no guarda', async function () {
      await crearProducto('Mouse Gamer', -500, 10);

      const errorText = await driver.findElement(By.id('form-error')).getText();
      expect(errorText).to.equal('El precio debe ser mayor a 0 y máximo 100000.');
    });

    it('Prueba de límites - Nombre de 1 carácter (por debajo del mínimo) es rechazado', async function () {
      await crearProducto('A', 100, 5);

      const errorText = await driver.findElement(By.id('form-error')).getText();
      expect(errorText).to.equal('El nombre debe tener entre 2 y 50 caracteres.');
    });
  });

  // =========================================================
  // HU-3: CONSULTAR Y FILTRAR PRODUCTOS
  // =========================================================
  describe('HU-3: Consultar y filtrar productos', function () {
    beforeEach(async function () {
      await iniciarSesion();
      await crearProducto('Monitor 24 Pulgadas', 8500, 8);
      await crearProducto('Audífonos Bluetooth', 1800, 20);
    });

    it('Camino feliz - Filtra productos correctamente por nombre', async function () {
      await driver.findElement(By.id('search-input')).sendKeys('monitor');

      const tableText = await driver.findElement(By.id('products-tbody')).getText();
      expect(tableText).to.include('Monitor 24 Pulgadas');
      expect(tableText).to.not.include('Audífonos Bluetooth');
    });

    it('Prueba negativa - Búsqueda sin coincidencias muestra estado vacío', async function () {
      await driver.findElement(By.id('search-input')).sendKeys('ProductoInexistente999');

      const emptyVisible = await driver.findElement(By.id('empty-state')).isDisplayed();
      const emptyText = await driver.findElement(By.id('empty-state')).getText();
      expect(emptyVisible).to.be.true;
      expect(emptyText).to.equal('No hay productos para mostrar.');
    });

    it('Prueba de límites - Búsqueda con cadena extensa (100 caracteres) no rompe la vista', async function () {
      await driver.findElement(By.id('search-input')).sendKeys('x'.repeat(100));

      const emptyVisible = await driver.findElement(By.id('empty-state')).isDisplayed();
      expect(emptyVisible).to.be.true;
    });
  });

  // =========================================================
  // HU-4: ACTUALIZAR PRODUCTO
  // =========================================================
  describe('HU-4: Actualizar producto', function () {
    beforeEach(async function () {
      await iniciarSesion();
      await crearProducto('Laptop Base', 35000, 4);
    });

    it('Camino feliz - Edita un producto existente y actualiza la tabla', async function () {
      await driver.findElement(By.css('.btn-edit')).click();
      await crearProducto('Laptop Pro', 42000, 6);

      const successText = await driver.findElement(By.id('form-success')).getText();
      const tableText = await driver.findElement(By.id('products-tbody')).getText();

      expect(successText).to.equal('Producto actualizado correctamente.');
      expect(tableText).to.include('Laptop Pro');
    });

    it('Prueba negativa - Intentar guardar con nombre vacío muestra error', async function () {
      await driver.findElement(By.css('.btn-edit')).click();
      await crearProducto('', 42000, 6);

      const errorText = await driver.findElement(By.id('form-error')).getText();
      expect(errorText).to.equal('Completa todos los campos obligatorios.');
    });

    it('Prueba de límites - Actualiza al límite permitido (precio 100000 y stock 0)', async function () {
      await driver.findElement(By.css('.btn-edit')).click();
      await crearProducto('Laptop Edición Límite', 100000, 0);

      const successText = await driver.findElement(By.id('form-success')).getText();
      const tableText = await driver.findElement(By.id('products-tbody')).getText();

      expect(successText).to.equal('Producto actualizado correctamente.');
      expect(tableText).to.include('100000.00');
    });
  });

  // =========================================================
  // HU-5: ELIMINAR PRODUCTO
  // =========================================================
  describe('HU-5: Eliminar producto', function () {
    beforeEach(async function () {
      await iniciarSesion();
      await crearProducto('Webcam HD', 2200, 12);
    });

    it('Camino feliz - Confirmar eliminación borra el producto', async function () {
      await driver.findElement(By.css('.btn-delete')).click();
      await driver.wait(until.elementIsVisible(driver.findElement(By.id('delete-modal'))), 3000);
      await driver.findElement(By.id('btn-confirm-delete')).click();

      const tableText = await driver.findElement(By.id('products-tbody')).getText();
      expect(tableText).to.not.include('Webcam HD');
    });

    it('Prueba negativa - Cancelar eliminación mantiene el producto intacto', async function () {
      await driver.findElement(By.css('.btn-delete')).click();
      await driver.wait(until.elementIsVisible(driver.findElement(By.id('delete-modal'))), 3000);
      await driver.findElement(By.id('btn-cancel-delete')).click();

      const tableText = await driver.findElement(By.id('products-tbody')).getText();
      expect(tableText).to.include('Webcam HD');
    });

    it('Prueba de límites - Eliminar el último producto muestra el estado vacío', async function () {
      await driver.findElement(By.css('.btn-delete')).click();
      await driver.wait(until.elementIsVisible(driver.findElement(By.id('delete-modal'))), 3000);
      await driver.findElement(By.id('btn-confirm-delete')).click();

      const emptyVisible = await driver.findElement(By.id('empty-state')).isDisplayed();
      expect(emptyVisible).to.be.true;
    });
  });
});