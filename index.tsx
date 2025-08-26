/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI } from "@google/genai";

// --- GLOBAL DECLARES & LIBS ---
declare var Html5Qrcode: any;
declare var jspdf: any;
declare var Chart: any;

// --- TYPES ---
interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  cost: number;
  price: number;
  description: string;
  lowStockThreshold?: number;
}

interface SaleRecord {
  id: string;
  itemId: string;
  itemName: string;
  quantitySold: number;
  pricePerItem: number;
  costPerItem: number;
  totalSale: number;
  totalCost: number;
  profit: number;
  date: string; // ISO 8601 format
}

type BusinessCategory = 'retail' | 'food_service' | 'ecommerce' | 'other';

interface AutomatedReportSettings {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  lastGenerated: string | null;
}

interface AppSettings {
  businessName: string;
  businessCategory: BusinessCategory;
  tin: string;
  phone: string;
  theme: 'light' | 'dark';
  notificationPermission: 'default' | 'granted' | 'denied';
  automatedReports: AutomatedReportSettings;
}

interface GeneratedReport {
  id: string;
  generatedAt: string; // ISO string
  period: string; // e.g., "Daily", "Weekly"
  dateRange: string; // e.g., "2023-10-26" or "2023-10-20 - 2023-10-26"
  sales: SaleRecord[];
}

interface AppState {
  inventory: InventoryItem[];
  sales: SaleRecord[];
  settings: AppSettings;
  generatedReports: GeneratedReport[];
}

// --- CONSTANTS ---
const AI = new GoogleGenAI({apiKey: process.env.API_KEY});
const LOCAL_STORAGE_KEY = 'afazari-inventory-app-state';

const LANGUAGES: Record<string, string> = {
  'en': 'English', 'es': 'Spanish', 'fr': 'French', 'de': 'German', 'it': 'Italian', 'pt': 'Portuguese', 'ru': 'Russian', 'zh': 'Chinese', 'ja': 'Japanese', 'ko': 'Korean', 'ar': 'Arabic', 'hi': 'Hindi', 'bn': 'Bengali', 'nl': 'Dutch', 'sv': 'Swedish', 'tr': 'Turkish', 'vi': 'Vietnamese', 'pl': 'Polish', 'id': 'Indonesian', 'ms': 'Malay', 'th': 'Thai', 'he': 'Hebrew', 'rw': 'Kinyarwanda',
};

// --- I18N (Internationalization) ---
const TRANSLATIONS: Record<string, Record<string, string>> = {
  en: {
    'app-title': 'Afazari Inventory',
    // ... all other keys
    'nav-inventory': 'Inventory', 'nav-dashboard': 'Dashboard', 'nav-reports': 'Reports', 'nav-settings': 'Settings', 'lang-select-label': 'Language:', 'add-new-item': '+ Add New Item', 'modal-title-add': 'Add New Item', 'modal-title-edit': 'Edit Item', 'label-item-name': 'Product Name', 'label-item-sku': 'SKU', 'label-item-quantity': 'Quantity', 'label-item-cost': 'Cost (per unit)', 'label-item-price': 'Price (per unit)', 'label-item-description': 'Description', 'generate-with-ai': 'Generate with AI', 'generating': 'Generating...', 'cancel': 'Cancel', 'save-item': 'Save Item', 'delete': 'Delete', 'edit': 'Edit', 'sell': 'Sell', 'tbl-header-name': 'Name', 'tbl-header-sku': 'SKU', 'tbl-header-quantity': 'Quantity', 'tbl-header-cost': 'Cost', 'tbl-header-price': 'Price', 'tbl-header-actions': 'Actions', 'no-items': 'No inventory items found. Click "+ Add New Item" to get started.', 'confirm-delete': 'Are you sure you want to delete this item?', 'qr-modal-title': 'Scan QR Code', 'label-item-low-stock': 'Low Stock Threshold',
    'dashboard-title': 'Dashboard', 'total-inventory-value': 'Total Inventory Value', 'total-items': 'Total Unique Items', 'low-stock-items': 'Low Stock Items', 'inventory-qty-chart': 'Inventory Quantity by Item', 'inventory-value-chart': 'Inventory Value by Item',
    'reports-title': 'Reports', 'generate-report': 'Generate Report', 'export-csv': 'Export CSV', 'export-pdf': 'Export PDF', 'date-range': 'Date Range', 'all-time': 'All Time', 'today': 'Today', 'this-week': 'This Week', 'this-month': 'This Month', 'no-sales': 'No sales data found for the selected period.', 'sales-report-for': 'Sales Report for', 'report-tbl-date': 'Date', 'report-tbl-item': 'Item', 'report-tbl-qty': 'Qty', 'report-tbl-sale': 'Total Sale', 'report-tbl-profit': 'Profit',
    'settings-title': 'Settings', 'business-info': 'Business Information', 'label-business-name': 'Business Name', 'label-tin': 'TIN', 'label-phone': 'Phone Number', 'save-settings': 'Save Settings', 'data-management': 'Data Management', 'export-data': 'Export Data', 'import-data': 'Import Data', 'import-warning': 'Warning: Importing data will overwrite all current data.', 'notifications': 'Notifications', 'enable-notifications': 'Enable Notifications', 'notifications-enabled': 'Notifications are enabled.', 'notifications-denied': 'Notifications have been denied. You may need to change this in your browser settings.',
    'label-business-category': 'Business Category', 'category-retail': 'Retail', 'category-food_service': 'Food Service', 'category-ecommerce': 'E-commerce', 'category-other': 'Other',
    'sale-modal-title': 'Record Sale', 'label-sale-quantity': 'Quantity Sold', 'confirm-sale': 'Confirm Sale',
    'theme-label-light': 'Light', 'theme-label-dark': 'Dark',
    'automated-reports': 'Automated Reports', 'enable-auto-reports': 'Enable Automated Reports', 'report-frequency': 'Report Frequency', 'daily': 'Daily', 'weekly': 'Weekly', 'monthly': 'Monthly', 'yearly': 'Yearly', 'generated-reports': 'Generated Reports', 'no-generated-reports': 'No reports have been automatically generated yet.', 'report-for': 'report for', 'download-csv': 'Download CSV', 'download-pdf': 'Download PDF', 'notification-title': 'Report Ready', 'notification-body': 'Your {frequency} sales report for {dateRange} is ready.',
  }
};
let currentLanguage = 'en';

function t(key: string): string {
  return TRANSLATIONS[currentLanguage]?.[key] || TRANSLATIONS['en']?.[key] || key;
}

// --- STATE MANAGEMENT ---
let appState: AppState;
let html5QrCode: any;
let inventoryChart: any;
let valueChart: any;

function getDefaultState(): AppState {
  return {
    inventory: [],
    sales: [],
    generatedReports: [],
    settings: {
      businessName: 'Afazari',
      businessCategory: 'retail',
      tin: '',
      phone: '',
      theme: 'light',
      notificationPermission: 'default',
      automatedReports: {
        enabled: false,
        frequency: 'weekly',
        lastGenerated: null,
      }
    },
  };
}

function loadState() {
  const storedState = localStorage.getItem(LOCAL_STORAGE_KEY);
  appState = storedState ? JSON.parse(storedState) : getDefaultState();
}

function saveState() {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appState));
}

// --- DOM ELEMENTS ---
const getElement = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// --- DYNAMIC TRANSLATION ---
async function translateWithAI(targetLang: string) {
  const langName = LANGUAGES[targetLang];
  if (!langName) return;

  const cacheKey = `translations-${targetLang}`;
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) {
    TRANSLATIONS[targetLang] = JSON.parse(cached);
    return;
  }

  try {
    const prompt = `Translate the following JSON object of UI strings from English to ${langName}. Return ONLY the raw JSON object, with all keys and values translated where appropriate. Do not include any extra text, explanations, or markdown formatting.\n\n${JSON.stringify(TRANSLATIONS.en)}`;
    const result = await AI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });
    const translatedJson = JSON.parse(result.text.trim());
    TRANSLATIONS[targetLang] = translatedJson;
    sessionStorage.setItem(cacheKey, JSON.stringify(translatedJson));
  } catch (error) {
    console.error(`Failed to translate to ${langName}:`, error);
    // Fallback to English if translation fails
    currentLanguage = 'en';
    getElement<HTMLSelectElement>('lang-select').value = 'en';
  }
}

// --- RENDER & UI FUNCTIONS ---
function renderAll() {
    translateUI();
    const currentView = document.querySelector('#main-nav .active')?.getAttribute('data-view') || 'inventory';
    showView(currentView);
}

function translateUI() {
    document.querySelectorAll('[id]').forEach(el => {
        const key = el.id.replace(/-([a-z])/g, g => g[1].toUpperCase()).replace(/Btn$/, '').replace(/view$/, 'title'); // Complex mapping might be needed
        const translationKey = Object.keys(TRANSLATIONS.en).find(k => k.replace(/-/g, '') === key);
        if(TRANSLATIONS[currentLanguage]?.[el.id] || TRANSLATIONS.en?.[el.id]) {
            el.textContent = t(el.id);
        }
    });

    // Manual translations for complex elements/attributes
    document.title = t('app-title') + ' - ' + appState.settings.businessName;
    getElement('app-title').textContent = appState.settings.businessName;
    getElement('nav-inventory').textContent = t('nav-inventory');
    getElement('nav-dashboard').textContent = t('nav-dashboard');
    getElement('nav-reports').textContent = t('nav-reports');
    getElement('nav-settings').textContent = t('nav-settings');
    getElement('lang-select-label').textContent = t('lang-select-label');
    getElement('theme-label-light').textContent = t('theme-label-light');
    getElement('theme-label-dark').textContent = t('theme-label-dark');
}

function showView(viewId: string) {
    document.querySelectorAll('.view').forEach(v => (v as HTMLElement).style.display = 'none');
    document.querySelectorAll('#main-nav .nav-link').forEach(l => l.classList.remove('active'));
    
    getElement(`${viewId}-view`).style.display = 'block';
    getElement(`nav-${viewId}`).classList.add('active');

    switch (viewId) {
        case 'inventory': renderInventoryView(); break;
        case 'dashboard': renderDashboardView(); break;
        case 'reports': renderReportsView(); break;
        case 'settings': renderSettingsView(); break;
    }
}

function renderInventoryView() {
    const view = getElement('inventory-view');
    const tableHTML = `
        <header class="main-header">
            <h2 id="view-title-inventory">${t('nav-inventory')}</h2>
            <button id="add-item-btn" class="primary-btn">${t('add-new-item')}</button>
        </header>
        <div class="content-wrapper">
            ${appState.inventory.length === 0 ? `<p>${t('no-items')}</p>` : `
            <table id="inventory-table">
              <thead>
                <tr>
                  <th>${t('tbl-header-name')}</th>
                  <th>${t('tbl-header-sku')}</th>
                  <th>${t('tbl-header-quantity')}</th>
                  <th>${t('tbl-header-cost')}</th>
                  <th>${t('tbl-header-price')}</th>
                  <th>${t('tbl-header-actions')}</th>
                </tr>
              </thead>
              <tbody>
                ${appState.inventory.map(item => `
                  <tr data-id="${item.id}" class="${(item.lowStockThreshold != null && item.quantity <= item.lowStockThreshold) ? 'low-stock' : ''}">
                    <td>${item.name}</td>
                    <td>${item.sku}</td>
                    <td>${item.quantity}</td>
                    <td>$${item.cost.toFixed(2)}</td>
                    <td>$${item.price.toFixed(2)}</td>
                    <td>
                      <div class="action-buttons">
                        <button class="action-btn sell-btn" data-id="${item.id}">${t('sell')}</button>
                        <button class="action-btn edit-btn" data-id="${item.id}">${t('edit')}</button>
                        <button class="action-btn delete-btn" data-id="${item.id}">${t('delete')}</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            `}
        </div>`;
    view.innerHTML = tableHTML;
    // Re-add event listeners for this view
    getElement('add-item-btn')?.addEventListener('click', () => showItemModal());
    view.querySelector('#inventory-table')?.addEventListener('click', handleInventoryTableClick);
}

function renderDashboardView() {
    const view = getElement('dashboard-view');
    const totalValue = appState.inventory.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const lowStockCount = appState.inventory.filter(item => item.lowStockThreshold != null && item.quantity <= item.lowStockThreshold).length;

    view.innerHTML = `
        <header class="main-header"><h2>${t('dashboard-title')}</h2></header>
        <div class="dashboard-grid">
            <div class="dashboard-card"><h3>${t('total-inventory-value')}</h3><div class="value">$${totalValue.toFixed(2)}</div></div>
            <div class="dashboard-card"><h3>${t('total-items')}</h3><div class="value">${appState.inventory.length}</div></div>
            <div class="dashboard-card"><h3>${t('low-stock-items')}</h3><div class="value">${lowStockCount}</div></div>
            <div class="dashboard-card chart-container"><h3>${t('inventory-qty-chart')}</h3><canvas id="inventoryChart"></canvas></div>
            <div class="dashboard-card chart-container"><h3>${t('inventory-value-chart')}</h3><canvas id="valueChart"></canvas></div>
        </div>`;
    
    renderCharts();
}

function renderCharts() {
    if (inventoryChart) inventoryChart.destroy();
    if (valueChart) valueChart.destroy();

    const ctxInventory = getElement<HTMLCanvasElement>('inventoryChart')?.getContext('2d');
    const ctxValue = getElement<HTMLCanvasElement>('valueChart')?.getContext('2d');
    
    if (!ctxInventory || !ctxValue) return;

    // Get theme colors from CSS variables for dynamic chart styling
    const style = getComputedStyle(document.body);
    const primaryColor = style.getPropertyValue('--primary').trim();
    const textColor = style.getPropertyValue('--text-secondary').trim();
    const gridColor = style.getPropertyValue('--border-color').trim();

    const labels = appState.inventory.map(i => i.name);
    const quantities = appState.inventory.map(i => i.quantity);
    const values = appState.inventory.map(i => i.price * i.quantity);

    const commonOptions = {
      responsive: true,
      plugins: {
        legend: {
          labels: { color: textColor }
        }
      }
    };

    inventoryChart = new Chart(ctxInventory, {
        type: 'bar',
        data: { labels, datasets: [{ label: t('tbl-header-quantity'), data: quantities, backgroundColor: primaryColor + '80', borderColor: primaryColor, borderWidth: 1 }] },
        options: { ...commonOptions, scales: {
          y: { ticks: { color: textColor }, grid: { color: gridColor } },
          x: { ticks: { color: textColor }, grid: { color: gridColor } }
        } }
    });

    // Generate a palette for the pie chart based on the primary color
    const pieColors = appState.settings.theme === 'dark'
        ? ['#FFD300', '#B0B0B0', '#F5F5F5', '#4A4A4A', '#FFEB3B', '#757575']
        : ['#4285F4', '#DB4437', '#F4B400', '#0F9D58', '#AB47BC', '#00ACC1', '#FF7043'];

    valueChart = new Chart(ctxValue, {
        type: 'pie',
        data: { labels, datasets: [{ label: t('total-inventory-value'), data: values, backgroundColor: pieColors }] },
        options: commonOptions
    });
}

function renderReportsView() {
    const view = getElement('reports-view');
    view.innerHTML = `
      <header class="main-header"><h2>${t('reports-title')}</h2></header>
      <div class="content-wrapper">
        <div class="filter-bar">
          <label for="date-range-select">${t('date-range')}:</label>
          <select id="date-range-select">
            <option value="all">${t('all-time')}</option>
            <option value="today">${t('today')}</option>
            <option value="week">${t('this-week')}</option>
            <option value="month">${t('this-month')}</option>
          </select>
          <button id="export-csv-btn" class="secondary-btn">${t('export-csv')}</button>
          <button id="export-pdf-btn" class="secondary-btn">${t('export-pdf')}</button>
        </div>
        <div id="report-content"></div>
        <div id="generated-reports-container"></div>
      </div>`;
      
    getElement('date-range-select').addEventListener('change', renderReportContent);
    getElement('export-csv-btn').addEventListener('click', () => handleExportCsv());
    getElement('export-pdf-btn').addEventListener('click', () => handleExportPdf());
    renderReportContent();
    renderGeneratedReportsList();
}

function getFilteredSales(): SaleRecord[] {
    const range = getElement<HTMLSelectElement>('date-range-select')?.value || 'all';
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return appState.sales.filter(sale => {
        const saleDate = new Date(sale.date);
        switch (range) {
            case 'today':
                return saleDate >= startOfToday;
            case 'week':
                const startOfWeek = new Date(startOfToday);
                startOfWeek.setDate(startOfWeek.getDate() - now.getDay());
                return saleDate >= startOfWeek;
            case 'month':
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                return saleDate >= startOfMonth;
            case 'all':
            default:
                return true;
        }
    });
}

function renderReportContent() {
    const content = getElement('report-content');
    const filteredSales = getFilteredSales();
    if (filteredSales.length === 0) {
        content.innerHTML = `<p>${t('no-sales')}</p>`;
        return;
    }
    content.innerHTML = `
        <table id="report-table">
          <thead>
            <tr>
              <th>${t('report-tbl-date')}</th>
              <th>${t('report-tbl-item')}</th>
              <th>${t('report-tbl-qty')}</th>
              <th>${t('report-tbl-sale')}</th>
              <th>${t('report-tbl-profit')}</th>
            </tr>
          </thead>
          <tbody>
            ${filteredSales.map(s => `
              <tr>
                <td>${new Date(s.date).toLocaleString()}</td>
                <td>${s.itemName}</td>
                <td>${s.quantitySold}</td>
                <td>$${s.totalSale.toFixed(2)}</td>
                <td>$${s.profit.toFixed(2)}</td>
              </tr>`).join('')}
          </tbody>
        </table>`;
}

function renderGeneratedReportsList() {
    const container = getElement('generated-reports-container');
    if (appState.generatedReports.length === 0) {
        container.innerHTML = `
            <section class="settings-section">
                <h3>${t('generated-reports')}</h3>
                <p>${t('no-generated-reports')}</p>
            </section>`;
        return;
    }

    container.innerHTML = `
        <section class="settings-section">
            <h3>${t('generated-reports')}</h3>
            <ul class="generated-reports-list">
                ${appState.generatedReports.map(report => `
                    <li class="report-item" data-id="${report.id}">
                        <div class="report-info">
                            <strong>${report.period} ${t('report-for')} ${report.dateRange}</strong>
                            <small>Generated: ${new Date(report.generatedAt).toLocaleString()}</small>
                        </div>
                        <div class="report-actions">
                            <button class="secondary-btn download-csv-btn" data-id="${report.id}">${t('download-csv')}</button>
                            <button class="secondary-btn download-pdf-btn" data-id="${report.id}">${t('download-pdf')}</button>
                        </div>
                    </li>
                `).join('')}
            </ul>
        </section>
    `;

    container.querySelector('.generated-reports-list')?.addEventListener('click', handleGeneratedReportClick);
}

function renderSettingsView() {
    const view = getElement('settings-view');
    const { settings } = appState;
    
    let notificationContent = '';
    if (settings.notificationPermission === 'granted') {
        notificationContent = `<p>${t('notifications-enabled')}</p>`;
    } else if (settings.notificationPermission === 'denied') {
        notificationContent = `<p>${t('notifications-denied')}</p>`;
    } else {
        notificationContent = `<button type="button" id="enable-notifications-btn" class="secondary-btn">${t('enable-notifications')}</button>`;
    }

    view.innerHTML = `
      <header class="main-header"><h2>${t('settings-title')}</h2></header>
      <div class="content-wrapper">
        <form id="settings-form">
            <section class="settings-section">
                <h3>${t('business-info')}</h3>
                <div class="form-group"><label for="business-name">${t('label-business-name')}</label><input type="text" id="business-name" value="${settings.businessName}"></div>
                <div class="form-group">
                    <label for="business-category">${t('label-business-category')}</label>
                    <select id="business-category">
                        <option value="retail" ${settings.businessCategory === 'retail' ? 'selected' : ''}>${t('category-retail')}</option>
                        <option value="food_service" ${settings.businessCategory === 'food_service' ? 'selected' : ''}>${t('category-food_service')}</option>
                        <option value="ecommerce" ${settings.businessCategory === 'ecommerce' ? 'selected' : ''}>${t('category-ecommerce')}</option>
                        <option value="other" ${settings.businessCategory === 'other' ? 'selected' : ''}>${t('category-other')}</option>
                    </select>
                </div>
                <div class="form-group"><label for="tin">${t('label-tin')}</label><input type="text" id="tin" value="${settings.tin}"></div>
                <div class="form-group"><label for="phone">${t('label-phone')}</label><input type="text" id="phone" value="${settings.phone}"></div>
            </section>
            <section class="settings-section">
                <h3>${t('automated-reports')}</h3>
                 <div class="form-group inline-group">
                    <label for="enable-auto-reports">${t('enable-auto-reports')}</label>
                    <input type="checkbox" id="enable-auto-reports" class="toggle-switch" ${settings.automatedReports.enabled ? 'checked' : ''}>
                </div>
                <div class="form-group">
                    <label for="report-frequency">${t('report-frequency')}</label>
                    <select id="report-frequency" ${!settings.automatedReports.enabled ? 'disabled' : ''}>
                        <option value="daily" ${settings.automatedReports.frequency === 'daily' ? 'selected' : ''}>${t('daily')}</option>
                        <option value="weekly" ${settings.automatedReports.frequency === 'weekly' ? 'selected' : ''}>${t('weekly')}</option>
                        <option value="monthly" ${settings.automatedReports.frequency === 'monthly' ? 'selected' : ''}>${t('monthly')}</option>
                        <option value="yearly" ${settings.automatedReports.frequency === 'yearly' ? 'selected' : ''}>${t('yearly')}</option>
                    </select>
                </div>
            </section>
            <button type="submit" class="primary-btn">${t('save-settings')}</button>
        </form>
        <section class="settings-section">
            <h3>${t('notifications')}</h3>
            ${notificationContent}
        </section>
        <section class="settings-section">
          <h3>${t('data-management')}</h3>
          <button id="export-data-btn" class="secondary-btn">${t('export-data')}</button>
          <input type="file" id="import-data-input" class="hidden" accept=".json">
          <button id="import-data-btn" class="secondary-btn">${t('import-data')}</button>
          <p><small>${t('import-warning')}</small></p>
        </section>
      </div>`;

    getElement('settings-form').addEventListener('submit', handleSettingsSave);
    getElement('enable-notifications-btn')?.addEventListener('click', handleEnableNotifications);
    getElement('export-data-btn').addEventListener('click', handleExportData);
    getElement('import-data-btn').addEventListener('click', () => getElement('import-data-input').click());
    getElement('import-data-input').addEventListener('change', handleImportData);
    
    getElement('enable-auto-reports').addEventListener('change', (e) => {
        const isChecked = (e.target as HTMLInputElement).checked;
        getElement<HTMLSelectElement>('report-frequency').disabled = !isChecked;
    });
}


// --- MODAL HANDLING ---
function showItemModal(itemId: string | null = null) {
  const modal = getElement('add-item-modal');
  const form = getElement<HTMLFormElement>('add-item-form');
  form.reset();
  
  const item = itemId ? appState.inventory.find(i => i.id === itemId) : null;
  
  getElement('modal-title').textContent = item ? t('modal-title-edit') : t('modal-title-add');
  (getElement<HTMLInputElement>('item-id')).value = item?.id || '';
  (getElement<HTMLInputElement>('item-name')).value = item?.name || '';
  (getElement<HTMLInputElement>('item-sku')).value = item?.sku || '';
  (getElement<HTMLInputElement>('item-quantity')).value = item?.quantity?.toString() || '';
  (getElement<HTMLInputElement>('item-cost')).value = item?.cost?.toString() || '';
  (getElement<HTMLInputElement>('item-price')).value = item?.price?.toString() || '';
  (getElement<HTMLInputElement>('item-low-stock')).value = item?.lowStockThreshold?.toString() || '';
  (getElement<HTMLTextAreaElement>('item-description')).value = item?.description || '';
  
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal(modalId: string) {
  getElement(modalId).setAttribute('aria-hidden', 'true');
}

function showSaleModal(itemId: string) {
    const item = appState.inventory.find(i => i.id === itemId);
    if (!item) return;

    const modal = getElement('record-sale-modal');
    (getElement<HTMLInputElement>('sale-item-id')).value = item.id;
    getElement('sale-item-name').textContent = item.name;
    const qtyInput = getElement<HTMLInputElement>('sale-quantity');
    qtyInput.value = '1';
    qtyInput.max = item.quantity.toString();
    modal.setAttribute('aria-hidden', 'false');
}

// --- EVENT HANDLERS ---
function handleInventoryTableClick(e: Event) {
    const target = e.target as HTMLElement;
    const button = target.closest('.action-btn');
    if (!button) return;

    const id = button.getAttribute('data-id');
    if (!id) return;

    if (button.classList.contains('delete-btn')) {
        if (confirm(t('confirm-delete'))) {
            appState.inventory = appState.inventory.filter(item => item.id !== id);
            saveState();
            renderInventoryView();
        }
    } else if (button.classList.contains('edit-btn')) {
        showItemModal(id);
    } else if (button.classList.contains('sell-btn')) {
        showSaleModal(id);
    }
}

function handleItemFormSubmit(e: Event) {
  e.preventDefault();
  const id = (getElement<HTMLInputElement>('item-id')).value;
  const lowStock = (getElement<HTMLInputElement>('item-low-stock')).value;
  const itemData = {
    id: id || `item-${Date.now()}`,
    name: (getElement<HTMLInputElement>('item-name')).value.trim(),
    sku: (getElement<HTMLInputElement>('item-sku')).value.trim(),
    quantity: parseInt((getElement<HTMLInputElement>('item-quantity')).value, 10),
    cost: parseFloat((getElement<HTMLInputElement>('item-cost')).value),
    price: parseFloat((getElement<HTMLInputElement>('item-price')).value),
    description: (getElement<HTMLTextAreaElement>('item-description')).value.trim(),
    lowStockThreshold: lowStock ? parseInt(lowStock, 10) : undefined
  };

  if (id) { // Editing
    appState.inventory = appState.inventory.map(i => i.id === id ? itemData : i);
  } else { // Adding new
    appState.inventory.push(itemData);
  }

  saveState();
  renderInventoryView();
  closeModal('add-item-modal');
}

function handleSaleFormSubmit(e: Event) {
    e.preventDefault();
    const itemId = getElement<HTMLInputElement>('sale-item-id').value;
    const quantitySold = parseInt(getElement<HTMLInputElement>('sale-quantity').value, 10);
    const item = appState.inventory.find(i => i.id === itemId);

    if (!item || isNaN(quantitySold) || quantitySold <= 0 || quantitySold > item.quantity) {
        alert('Invalid sale quantity.');
        return;
    }

    item.quantity -= quantitySold;

    const saleRecord: SaleRecord = {
        id: `sale-${Date.now()}`,
        itemId: item.id,
        itemName: item.name,
        quantitySold: quantitySold,
        pricePerItem: item.price,
        costPerItem: item.cost,
        totalSale: item.price * quantitySold,
        totalCost: item.cost * quantitySold,
        profit: (item.price - item.cost) * quantitySold,
        date: new Date().toISOString()
    };
    appState.sales.push(saleRecord);

    saveState();
    closeModal('record-sale-modal');
    showView('inventory');
}

async function handleLanguageChange(e: Event) {
    const newLang = (e.target as HTMLSelectElement).value;
    await translateWithAI(newLang);
    currentLanguage = newLang;
    renderAll();
}

function handleThemeToggle() {
    const isDarkMode = getElement<HTMLInputElement>('theme-toggle').checked;
    appState.settings.theme = isDarkMode ? 'dark' : 'light';
    document.body.classList.toggle('dark-mode', isDarkMode);
    saveState();
    // Re-render charts for new theme colors
    const currentView = document.querySelector('#main-nav .active')?.getAttribute('data-view');
    if (currentView === 'dashboard') {
        renderDashboardView();
    }
}

function handleSettingsSave(e: Event) {
    e.preventDefault();
    appState.settings.businessName = getElement<HTMLInputElement>('business-name').value;
    appState.settings.businessCategory = getElement<HTMLSelectElement>('business-category').value as BusinessCategory;
    appState.settings.tin = getElement<HTMLInputElement>('tin').value;
    appState.settings.phone = getElement<HTMLInputElement>('phone').value;
    appState.settings.automatedReports.enabled = getElement<HTMLInputElement>('enable-auto-reports').checked;
    appState.settings.automatedReports.frequency = getElement<HTMLSelectElement>('report-frequency').value as 'daily' | 'weekly' | 'monthly' | 'yearly';

    saveState();
    alert('Settings saved!');
    renderAll();
}

function handleExportData() {
    const dataStr = JSON.stringify(appState, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = 'afazari_backup.json';
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

function handleImportData(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const importedState = JSON.parse(event.target?.result as string);
            // Basic validation
            if (importedState.inventory && importedState.sales && importedState.settings) {
                appState = importedState;
                saveState();
                alert('Data imported successfully!');
                window.location.reload(); // Easiest way to apply all changes
            } else {
                throw new Error('Invalid file format');
            }
        } catch (error) {
            alert('Failed to import data. Please check the file format.');
            console.error(error);
        }
    };
    reader.readAsText(file);
}

function handleExportCsv(salesData?: SaleRecord[]) {
    const salesToExport = salesData || getFilteredSales();
    if (salesToExport.length === 0) {
        alert('No data to export.');
        return;
    }

    const headers = [t('report-tbl-date'), t('report-tbl-item'), t('report-tbl-qty'), t('report-tbl-sale'), t('report-tbl-profit')];
    const csvRows = salesToExport.map(s => {
        const row = [ new Date(s.date).toLocaleString(), s.itemName, s.quantitySold, s.totalSale.toFixed(2), s.profit.toFixed(2) ];
        return row.map(value => {
            const strValue = String(value);
            if (strValue.includes(',') || strValue.includes('"') || strValue.includes('\n')) {
                return `"${strValue.replace(/"/g, '""')}"`;
            }
            return strValue;
        }).join(',');
    });
    const csvContent = [headers.join(','), ...csvRows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `sales_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function handleExportPdf(salesData?: SaleRecord[]) {
    const salesToExport = salesData || getFilteredSales();
    if (salesToExport.length === 0) {
        alert('No data to export.');
        return;
    }
    const { jsPDF } = jspdf;
    const doc = new jsPDF();
    if (typeof (doc as any).autoTable !== 'function') {
        console.error('jsPDF autoTable plugin is not loaded.');
        alert('PDF export functionality is currently unavailable.');
        return;
    }
    doc.setFontSize(18);
    doc.text(t('sales-report-for') + ` ${appState.settings.businessName}`, 14, 22);
    const tableColumn = [t('report-tbl-date'), t('report-tbl-item'), t('report-tbl-qty'), t('report-tbl-sale'), t('report-tbl-profit')];
    const tableRows = salesToExport.map(s => [ new Date(s.date).toLocaleString(), s.itemName, s.quantitySold, `$${s.totalSale.toFixed(2)}`, `$${s.profit.toFixed(2)}` ]);
    (doc as any).autoTable({ head: [tableColumn], body: tableRows, startY: 35, });
    doc.save(`sales_report_${new Date().toISOString().split('T')[0]}.pdf`);
}

function handleGeneratedReportClick(e: Event) {
    const target = e.target as HTMLElement;
    const button = target.closest('button');
    if (!button) return;

    const reportId = button.dataset.id;
    const report = appState.generatedReports.find(r => r.id === reportId);
    if (!report) return;
    
    if (button.classList.contains('download-csv-btn')) {
        handleExportCsv(report.sales);
    } else if (button.classList.contains('download-pdf-btn')) {
        handleExportPdf(report.sales);
    }
}

async function handleEnableNotifications() {
    if (!('Notification' in window)) {
        alert('This browser does not support desktop notification');
        return;
    }
    const permission = await Notification.requestPermission();
    appState.settings.notificationPermission = permission;
    saveState();
    renderSettingsView();
}

// --- AUTOMATION ---
function checkAndGenerateReports() {
    const { enabled, frequency, lastGenerated } = appState.settings.automatedReports;
    if (!enabled) return;

    const now = new Date();
    const last = lastGenerated ? new Date(lastGenerated) : new Date(0);
    let shouldGenerate = false;
    let reportStartDate: Date | undefined;
    let reportEndDate: Date = new Date(now);
    reportEndDate.setHours(0, 0, 0, 0);

    const msInDay = 86400000;
    if (now.getTime() - last.getTime() < msInDay) return;

    if (frequency === 'daily') {
        if (now.getDate() !== last.getDate()) {
            shouldGenerate = true;
            reportStartDate = new Date(reportEndDate.getTime() - msInDay); // Yesterday
        }
    } else if (frequency === 'weekly') {
        const lastSunday = new Date(now);
        lastSunday.setDate(now.getDate() - now.getDay());
        lastSunday.setHours(0, 0, 0, 0);
        if (last < lastSunday) {
            shouldGenerate = true;
            reportEndDate = lastSunday;
            reportStartDate = new Date(reportEndDate.getTime() - 7 * msInDay);
        }
    } else if (frequency === 'monthly') {
        const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        if (last < firstOfThisMonth) {
            shouldGenerate = true;
            reportEndDate = firstOfThisMonth;
            const lastMonth = new Date(reportEndDate);
            lastMonth.setMonth(lastMonth.getMonth() - 1);
            reportStartDate = new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1);
        }
    } else if (frequency === 'yearly') {
        const firstOfThisYear = new Date(now.getFullYear(), 0, 1);
        if (last < firstOfThisYear) {
            shouldGenerate = true;
            reportEndDate = firstOfThisYear;
            reportStartDate = new Date(now.getFullYear() - 1, 0, 1);
        }
    }
    if (shouldGenerate && reportStartDate) {
        generateReport(frequency, reportStartDate, reportEndDate);
    }
}

function generateReport(frequency: string, startDate: Date, endDate: Date) {
    const salesForPeriod = appState.sales.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate >= startDate && saleDate < endDate;
    });
    if (salesForPeriod.length === 0) return;
    
    const dateRangeStr = `${startDate.toLocaleDateString()} - ${new Date(endDate.getTime() - 86400000).toLocaleDateString()}`;
    const newReport: GeneratedReport = {
        id: `report-${Date.now()}`,
        generatedAt: new Date().toISOString(),
        period: frequency.charAt(0).toUpperCase() + frequency.slice(1),
        dateRange: dateRangeStr,
        sales: salesForPeriod,
    };
    appState.generatedReports.unshift(newReport);
    appState.settings.automatedReports.lastGenerated = new Date().toISOString();
    saveState();

    if (appState.settings.notificationPermission === 'granted') {
        const title = t('notification-title');
        const body = t('notification-body').replace('{frequency}', newReport.period).replace('{dateRange}', newReport.dateRange);
        new Notification(title, { body });
    }
}

// --- INITIALIZATION ---
function init() {
  loadState();
  if ('Notification' in window) {
    appState.settings.notificationPermission = Notification.permission;
  }
  checkAndGenerateReports();

  // Apply theme
  getElement<HTMLInputElement>('theme-toggle').checked = appState.settings.theme === 'dark';
  document.body.classList.toggle('dark-mode', appState.settings.theme === 'dark');

  // Populate languages
  const langSelect = getElement<HTMLSelectElement>('lang-select');
  langSelect.innerHTML = Object.entries(LANGUAGES).map(([code, name]) =>
    `<option value="${code}">${name}</option>`
  ).join('');
  
  // Set language
  currentLanguage = Object.keys(LANGUAGES).includes(navigator.language.split('-')[0]) ? navigator.language.split('-')[0] : 'en';
  langSelect.value = currentLanguage;
  if(currentLanguage !== 'en') {
      translateWithAI(currentLanguage).then(renderAll);
  } else {
      renderAll();
  }

  // Event Listeners
  getElement('main-nav').addEventListener('click', (e) => {
      e.preventDefault();
      const link = (e.target as HTMLElement).closest('.nav-link');
      if (link) {
          showView(link.getAttribute('data-view')!);
      }
  });

  getElement('add-item-form').addEventListener('submit', handleItemFormSubmit);
  getElement('record-sale-form').addEventListener('submit', handleSaleFormSubmit);
  getElement('lang-select').addEventListener('change', handleLanguageChange);
  getElement('theme-toggle').addEventListener('change', handleThemeToggle);

  getElement('close-modal-btn').addEventListener('click', () => closeModal('add-item-modal'));
  getElement('cancel-btn').addEventListener('click', () => closeModal('add-item-modal'));
  getElement('add-item-modal').addEventListener('click', e => e.target === getElement('add-item-modal') && closeModal('add-item-modal'));

  getElement('close-sale-modal-btn').addEventListener('click', () => closeModal('record-sale-modal'));
  getElement('cancel-sale-btn').addEventListener('click', () => closeModal('record-sale-modal'));
  getElement('record-sale-modal').addEventListener('click', e => e.target === getElement('record-sale-modal') && closeModal('record-sale-modal'));
  
  // AI Description Generator (from previous implementation, adapted)
  getElement('generate-desc-btn').addEventListener('click', async e => {
      e.preventDefault();
      const btn = e.currentTarget as HTMLButtonElement;
      const itemName = getElement<HTMLInputElement>('item-name').value.trim();
      if (!itemName) { alert('Please enter item name first'); return; }
      
      btn.disabled = true;
      btn.querySelector('.spinner')!.classList.remove('hidden');
      
      try {
          const prompt = `Generate a concise, appealing product description for "${itemName}".`;
          const result = await AI.models.generateContent({model: 'gemini-2.5-flash', contents: prompt});
          (getElement<HTMLTextAreaElement>('item-description')).value = result.text.trim();
      } catch (err) {
          console.error(err);
      } finally {
          btn.disabled = false;
          btn.querySelector('.spinner')!.classList.add('hidden');
      }
  });
}

init();